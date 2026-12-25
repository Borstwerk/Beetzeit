import { formatDay } from '../../domain/calendar';
import { PLANTS, familyOf, plantById } from '../../domain/catalog';
import { plantCount } from '../../domain/garden';
import type { Plan } from '../../domain/planner';
import type { Plant, PlantCategory, Planting } from '../../domain/types';
import { button, h, swatch } from '../dom';
import { openDialog } from './dialog';

export interface PlanWishes {
  readonly plantIds: readonly string[];
  readonly fillGaps: boolean;
}

interface PlanDialogOptions {
  readonly bedName: string;
  readonly year: number;
  /** Auswahl vom letzten Mal. */
  readonly wishes: PlanWishes;
  readonly makePlan: (wishes: PlanWishes) => Plan;
  /** Merkt sich die Auswahl, auch wenn das Fenster danach ohne Ergebnis zugeht. */
  readonly onWish: (wishes: PlanWishes) => void;
}

const POPULAR = [
  'tomate',
  'gurke',
  'zucchini',
  'kopfsalat',
  'moehre',
  'radieschen',
  'buschbohne',
  'kartoffel',
  'zwiebel',
  'erdbeere',
  'basilikum',
  'petersilie',
];
const CATEGORY_TITLE: Readonly<Record<PlantCategory, string>> = {
  vegetable: 'Gemüse',
  fruit: 'Obst',
  herb: 'Kräuter',
  companion: 'Blumen und Pflanzen für den Boden',
};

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
      showStep(wishStep(wishes, cancel, showPlan));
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

function wishStep(
  { plantIds, fillGaps }: PlanWishes,
  onCancel: () => void,
  onDone: (wishes: PlanWishes) => void,
): HTMLElement[] {
  const chosen = new Set(plantIds);
  const submit = h('button', { class: 'primary-button', attributes: { type: 'submit' } }, 'Plan vorschlagen');
  const status = h('p', { class: 'quiet', attributes: { role: 'status' } });
  const showChoice = (): void => {
    submit.disabled = chosen.size === 0 && !gaps.checked;
    status.textContent = [...chosen].map((id) => plantById(id).name).join(', ') || 'Noch nichts gewählt.';
  };
  const chips = PLANTS.map((plant) => {
    const input = h('input', { attributes: { type: 'checkbox' } });
    input.checked = chosen.has(plant.id);
    input.addEventListener('change', () => {
      if (input.checked) chosen.add(plant.id);
      else chosen.delete(plant.id);
      showChoice();
    });
    const element = h('label', { class: 'chip' }, input, swatch(familyOf(plant).color), plant.name);
    return { plant, element };
  });
  const groups = chipGroups(chips);
  const search = h('input', {
    class: 'search',
    attributes: { type: 'search', placeholder: 'Pflanze suchen', 'aria-label': 'Pflanze suchen' },
  });
  search.addEventListener('input', () => {
    const wanted = search.value.trim().toLocaleLowerCase('de');
    for (const { plant, element } of chips) {
      element.hidden = !plant.name.toLocaleLowerCase('de').includes(wanted);
    }
    for (const group of groups) group.hidden = !group.querySelector('.chip:not([hidden])');
  });
  const gaps = h('input', { attributes: { type: 'checkbox' } });
  gaps.checked = fillGaps;
  gaps.addEventListener('change', showChoice);
  showChoice();

  const form = h(
    'form',
    { class: 'form', attributes: { method: 'dialog' } },
    h('p', {}, 'Was isst du gern? Beetzeit sucht für alles den passenden Platz und die richtige Zeit.'),
    search,
    h('div', { class: 'chip-groups' }, ...groups),
    status,
    h('label', { class: 'check' }, gaps, 'Lücken mit Salat, Spinat und Pflanzen für den Boden füllen'),
    h('div', { class: 'dialog-actions' }, button('Abbrechen', 'plain-button', onCancel), submit),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onDone({ plantIds: [...chosen], fillGaps: gaps.checked });
  });
  return [form];
}

interface Chip {
  readonly plant: Plant;
  readonly element: HTMLElement;
}

/** Beliebtes zuerst, danach alles andere nach Art und Alphabet. */
function chipGroups(chips: readonly Chip[]): HTMLElement[] {
  const popular = POPULAR.flatMap((id) => chips.filter(({ plant }) => plant.id === id));
  const others = chips
    .filter((chip) => !popular.includes(chip))
    .sort((a, b) => a.plant.name.localeCompare(b.plant.name, 'de'));
  const categories = Object.entries(CATEGORY_TITLE).map(
    ([category, title]) => [title, others.filter(({ plant }) => plant.category === category)] as const,
  );
  return [['Beliebt', popular] as const, ...categories]
    .filter(([, members]) => members.length > 0)
    .map(([title, members]) =>
      h(
        'fieldset',
        { class: 'chip-group' },
        h('legend', {}, title),
        ...members.map(({ element }) => element),
      ),
    );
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
      ? [h('ul', { class: 'plan-list' }, ...byPlant(wanted).map((plantings) => plantLine(plantings)))]
      : []),
    ...(isEmpty ? [h('p', {}, 'In diesem Jahr passt hier nichts mehr ins Beet.')] : []),
    ...(fillers.length > 0 ? [fillerSection(fillers)] : []),
    ...(leftOut.length > 0 ? [leftOutSection(leftOut)] : []),
    h('p', { class: 'quiet' }, 'Was schon im Beet steht, bleibt. Du kannst danach alles einzeln ändern.'),
    h('div', { class: 'dialog-actions' }, button('Anders wählen', 'plain-button', onBack), accept),
  ];
}

/** Pflanzungen je Pflanze, in der Reihenfolge des ersten Auftretens und nach Datum sortiert. */
function byPlant(plantings: readonly Planting[]): Planting[][] {
  const byDate = [...plantings].sort((a, b) => a.from - b.from);
  const ids = new Set(plantings.map(({ plantId }) => plantId));
  return [...ids].map((id) => byDate.filter(({ plantId }) => plantId === id));
}

function plantLine(plantings: readonly Planting[]): HTMLElement {
  const plant = plantById(plantings[0]?.plantId ?? '');
  const count = plantings.reduce((sum, { area }) => sum + plantCount(plant, area), 0);
  const days = [...new Set(plantings.map(({ from }) => formatDay(from)))];
  const when =
    days.length > 3
      ? `${days.length}-mal nacheinander ab ${days[0] ?? ''} ins Beet`
      : `am ${listText(days)} ins Beet`;
  return h(
    'li',
    {},
    swatch(familyOf(plant).color),
    h('span', {}, h('strong', {}, plant.name), h('span', { class: 'quiet' }, `${countOf(count)}, ${when}`)),
  );
}

function countOf(count: number): string {
  return count === 1 ? '1 Pflanze' : `${count} Pflanzen`;
}

function listText(items: readonly string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} und ${items.at(-1) ?? ''}` : items.join('');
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
