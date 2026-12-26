import { formatDay } from '../../domain/calendar';
import { plantById } from '../../domain/catalog';
import type { Plan } from '../../domain/planner';
import type { HarvestSeasonId } from '../../domain/harvestSeasons';
import type { Plant, Planting } from '../../domain/types';
import { button, h } from '../dom';
import { openDialog } from './dialog';
import { dialogActions } from './formParts';
import { byPlant, listText, plantLine } from './planLines';
import { wishStep, type PlanWishes } from './planWishes';

interface PlanDialogOptions {
  readonly bedName: string;
  readonly year: number;
  /** Alles, was zur Wahl steht. */
  readonly plants: readonly Plant[];
  /** Auswahl vom letzten Mal. */
  readonly wishes: PlanWishes;
  /** Wird die Pflanze in diesem Beet und Jahr zu dieser Zeit reif? */
  readonly ripensIn: (plant: Plant, season: HarvestSeasonId) => boolean;
  readonly makePlan: (wishes: PlanWishes) => Plan;
  /** Merkt sich die Auswahl, auch wenn das Fenster danach ohne Ergebnis zugeht. */
  readonly onWish: (wishes: PlanWishes) => void;
}

/** Fragt nach Lieblingspflanzen und zeigt den Plan dazu. Ergebnis ist der Plan, der angelegt werden soll. */
export function openPlanDialog(options: PlanDialogOptions): Promise<Plan | undefined> {
  return openDialog(`${options.bedName} ${options.year} füllen`, (close) => {
    const step = h('div', { class: 'plan-step', attributes: { tabindex: '-1' } });
    const cancel = (): void => {
      close();
    };
    const showStep = (elements: readonly HTMLElement[]): void => {
      step.replaceChildren(...elements);
      step.focus({ preventScroll: true });
      step.closest('dialog')?.scrollTo(0, 0);
    };
    const showWishes = (wishes: PlanWishes): void => {
      const { plants, ripensIn } = options;
      showStep(wishStep({ plants, wishes, ripensIn, onCancel: cancel, onDone: showPlan }));
    };
    const showPlan = (wishes: PlanWishes): void => {
      options.onWish(wishes);
      const plan = options.makePlan(wishes);
      const goBack = (): void => {
        showWishes(wishes);
      };
      showStep(planStep(plan, goBack, close));
    };
    showWishes(options.wishes);
    return [step];
  });
}

function planStep(plan: Plan, onBack: () => void, onAccept: (plan: Plan) => void): HTMLElement[] {
  const { wanted, fillers, leftOut } = plan;
  const isEmpty = wanted.length + fillers.length === 0;
  const accept = button('So anlegen', 'primary-button', () => {
    onAccept(plan);
  });
  accept.disabled = isEmpty;
  return [
    ...(wanted.length > 0
      ? [
          h(
            'ul',
            { class: 'plan-list' },
            ...byPlant(wanted).map((plantings) => plantLine(plantings, harvestText(plantings))),
          ),
        ]
      : []),
    ...(isEmpty ? [h('p', {}, 'In diesem Jahr passt hier nichts mehr ins Beet.')] : []),
    ...(fillers.length > 0 ? [fillerSection(fillers)] : []),
    ...(leftOut.length > 0 ? [leftOutSection(leftOut)] : []),
    h('p', { class: 'quiet' }, 'Was schon im Beet steht, bleibt. Du kannst danach alles einzeln ändern.'),
    dialogActions(button('Anders wählen', 'plain-button', onBack), accept),
  ];
}

/** Mehrjähriges trägt oft erst im nächsten Jahr, dazu sagt der Plan lieber nichts. */
function harvestText([first]: readonly Planting[]): string {
  if (!first) return '';
  const { category, perennial, growth } = plantById(first.plantId);
  if (perennial) return '';
  return `, ${category === 'companion' ? 'Blüte' : 'Ernte'} etwa ab ${formatDay(first.from + growth.daysToHarvest)}`;
}

function fillerSection(fillers: readonly Planting[]): HTMLElement {
  const names = byPlant(fillers).map(([first]) => plantById(first?.plantId ?? '').name);
  return h('section', {}, h('h3', {}, 'Für die Lücken'), h('p', {}, listText(names)));
}

function leftOutSection(leftOut: Plan['leftOut']): HTMLElement {
  return h(
    'section',
    {},
    h('h3', {}, 'Passt hier nicht hinein'),
    ...leftOut.map(({ plant, reason }) =>
      h('p', { class: 'note note-bad' }, h('strong', {}, plant.name), `: ${reason}`),
    ),
  );
}
