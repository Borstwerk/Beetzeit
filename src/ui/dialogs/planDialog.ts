import { formatDay } from '../../domain/calendar';
import { plantById } from '../../domain/catalog';
import { isHungry } from '../../domain/hunger';
import type { Plan } from '../../domain/planner';
import type { HarvestSeasonId } from '../../domain/harvestSeasons';
import type { Plant, Planting } from '../../domain/types';
import { button, h, onlyShown } from '../dom';
import { openDialog } from './dialog';
import { dialogActions } from './formParts';
import { byPlant, listText, plantLine } from './planLines';
import { wishStep, type PlanWishes } from './planWishes';

interface PlanDialogOptions {
  readonly bedName: string;
  readonly year: number;
  /** Der neue Plan ersetzt den bisherigen, statt ihn zu ergänzen. */
  readonly isReplanning: boolean;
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

const REPLACES =
  'Dein bisheriger Plan verschwindet erst, wenn du am Ende auf „So anlegen“ tippst. Was schon in der Erde ist, bleibt stehen.';

/** Fragt nach Lieblingspflanzen und zeigt den Plan dazu. Ergebnis ist der Plan, der angelegt werden soll. */
export function openPlanDialog(options: PlanDialogOptions): Promise<Plan | undefined> {
  const { bedName, year, isReplanning } = options;
  return openDialog(`${bedName} ${year} ${isReplanning ? 'neu planen' : 'füllen'}`, (close) => {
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
      showStep(planStep(plan, isReplanning, goBack, close));
    };
    showWishes(options.wishes);
    return onlyShown(isReplanning && h('p', { class: 'note note-good' }, REPLACES), step);
  });
}

function planStep(
  plan: Plan,
  isReplanning: boolean,
  onBack: () => void,
  onAccept: (plan: Plan) => void,
): HTMLElement[] {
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
    ...feedingSection(wanted),
    ...(leftOut.length > 0 ? [leftOutSection(leftOut)] : []),
    h(
      'p',
      { class: 'quiet' },
      !isReplanning && 'Was schon im Beet steht, bleibt. ',
      'Du kannst danach alles einzeln ändern.',
    ),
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

/** Nur bei Pflanzen mit großem Hunger. Alles andere steht in der Anleitung zum Säen und Pflanzen. */
function feedingSection(wanted: readonly Planting[]): HTMLElement[] {
  const hungry = byPlant(wanted)
    .map(([first]) => plantById(first?.plantId ?? ''))
    .filter(isHungry);
  if (hungry.length === 0) return [];
  const verb = hungry.length === 1 ? 'hat' : 'haben';
  return [
    h(
      'section',
      {},
      h('h3', {}, 'Dünger'),
      h(
        'p',
        {},
        `${listText(hungry.map(({ name }) => name))} ${verb} großen Hunger. Wann und womit du düngst, steht bei deinen Aufgaben. ` +
          'Was du dafür brauchst, findest du auf der Einkaufsliste.',
      ),
    ),
  ];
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
