import { formatDay } from '../../domain/calendar';
import { plantById } from '../../domain/catalog';
import { isHungry } from '../../domain/hunger';
import type { Plan } from '../../domain/planner';
import type { Planting } from '../../domain/types';
import { button, h } from '../dom';
import { dialogActions } from './formParts';
import { byPlant, listText, plantLine } from './planLines';

interface PlanStepOptions {
  readonly plan: Plan;
  /** Steht über den Knöpfen und sagt, was mit dem Beet sonst geschieht. */
  readonly note: string;
  /** Aufschrift, mit der sich auch ein leerer Plan annehmen lässt. Ohne sie geht das nicht. */
  readonly acceptEmpty?: string;
  readonly onBack: () => void;
  readonly onAccept: () => void;
}

/** Zeigt, was der Plan vorsieht und was nicht hineinpasst. */
export function planStep({ plan, note, acceptEmpty, onBack, onAccept }: PlanStepOptions): HTMLElement[] {
  const { wanted, fillers, leftOut } = plan;
  const isEmpty = isEmptyPlan(plan);
  const accept = button((isEmpty && acceptEmpty) || 'So anlegen', 'primary-button', onAccept);
  accept.disabled = isEmpty && !acceptEmpty;
  return [
    ...(wanted.length > 0 ? [wantedList(wanted)] : []),
    ...(isEmpty ? [h('p', {}, 'In diesem Jahr passt hier nichts mehr ins Beet.')] : []),
    ...(fillers.length > 0 ? [fillerSection(fillers)] : []),
    ...feedingSection(wanted),
    ...(leftOut.length > 0 ? [leftOutSection(leftOut)] : []),
    h('p', { class: 'quiet' }, note),
    dialogActions(button('Anders wählen', 'plain-button', onBack), accept),
  ];
}

export function isEmptyPlan({ wanted, fillers }: Plan): boolean {
  return wanted.length + fillers.length === 0;
}

function wantedList(wanted: readonly Planting[]): HTMLElement {
  const lines = byPlant(wanted).map((plantings) => plantLine(plantings, harvestText(plantings)));
  return h('ul', { class: 'plan-list' }, ...lines);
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
