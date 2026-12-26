import { familyOf, plantById } from '../../domain/catalog';
import { BED_IDEAS, type BedIdea } from '../../domain/catalog/bedIdeas';
import type { Plan } from '../../domain/planner';
import type { Plant, PlantCategory, Planting } from '../../domain/types';
import { button, h, nextPaint, swatch } from '../dom';
import { openDialog } from './dialog';
import { checkbox, closeButton, dialogActions, submitButton } from './formParts';
import { byPlant, listText, plantLine } from './planLines';

export interface PlanWishes {
  readonly plantIds: readonly string[];
  readonly fillGaps: boolean;
}

interface PlanDialogOptions {
  readonly bedName: string;
  readonly year: number;
  /** Alles, was zur Wahl steht. */
  readonly plants: readonly Plant[];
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
      showStep(wishStep(options.plants, wishes, cancel, showPlan));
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
  plants: readonly Plant[],
  { plantIds, fillGaps }: PlanWishes,
  onCancel: () => void,
  onDone: (wishes: PlanWishes) => void,
): HTMLElement[] {
  const submit = submitButton('Plan vorschlagen');
  const status = h('p', { class: 'quiet', attributes: { role: 'status' } });
  const chips = plants.map((plant) => plantChip(plant, plantIds.includes(plant.id)));
  const chosen = (): Chip[] => chips.filter(({ input }) => input.checked);
  const showChoice = (): void => {
    submit.disabled = chosen().length === 0 && !gaps.checked;
    status.textContent =
      chosen()
        .map(({ plant }) => plant.name)
        .join(', ') || 'Noch nichts gewählt.';
  };
  for (const { input } of chips) input.addEventListener('change', showChoice);
  const ideas = ideaSection((idea) => {
    for (const { plant, input } of chips) input.checked = idea.plantIds.includes(plant.id);
    showChoice();
  });
  const groups = chipGroups(chips);
  const gaps = h('input', { attributes: { type: 'checkbox' } });
  gaps.checked = fillGaps;
  gaps.addEventListener('change', showChoice);
  showChoice();

  const form = h(
    'form',
    { class: 'form', attributes: { method: 'dialog' } },
    h('p', {}, 'Was isst du gern? Beetzeit sucht für alles den passenden Platz und die richtige Zeit.'),
    ideas,
    chipSearch(chips, groups),
    h('div', { class: 'chip-groups' }, ...groups),
    status,
    h('label', { class: 'check' }, gaps, 'Lücken mit Salat, Spinat und Pflanzen für den Boden füllen'),
    dialogActions(closeButton('Abbrechen', onCancel), submit),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit.disabled = true;
    submit.textContent = 'Beetzeit plant …';
    // Große Beete brauchen auf langsamen Rechnern einige Sekunden, und so lange steht die Seite still.
    void nextPaint().then(() => {
      if (form.isConnected)
        onDone({ plantIds: chosen().map(({ plant }) => plant.id), fillGaps: gaps.checked });
    });
  });
  return [form];
}

interface Chip {
  readonly plant: Plant;
  readonly input: HTMLInputElement;
  readonly element: HTMLElement;
}

function plantChip(plant: Plant, isChosen: boolean): Chip {
  const input = checkbox(isChosen);
  const element = h('label', { class: 'chip' }, input, swatch(familyOf(plant).color), plant.name);
  return { plant, input, element };
}

/** Blendet aus, was nicht zum Gesuchten passt. */
function chipSearch(chips: readonly Chip[], groups: readonly HTMLElement[]): HTMLElement {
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
  return search;
}

/** Fertige Zusammenstellungen. Ein Tipp ersetzt die Auswahl, ändern lässt sie sich danach trotzdem. */
function ideaSection(onChoose: (idea: BedIdea) => void): HTMLElement {
  const cards = BED_IDEAS.map((idea) => {
    const card = button('', 'idea', () => {
      onChoose(idea);
      // Zugeklappt ist auch auf dem Handy zu sehen, was jetzt gewählt ist.
      section.open = false;
    });
    card.append(h('strong', {}, idea.name), h('span', { class: 'quiet' }, idea.about));
    return card;
  });
  const section = h(
    'details',
    { class: 'more-fields' },
    h('summary', {}, 'Keine Idee? Such dir eine aus'),
    h('div', { class: 'ideas' }, ...cards),
  );
  return section;
}

/** Eigenes und Beliebtes zuerst, danach alles andere nach Art und Alphabet. */
function chipGroups(chips: readonly Chip[]): HTMLElement[] {
  const popular = POPULAR.flatMap((id) => chips.filter(({ plant }) => plant.id === id));
  const own = chips.filter(({ plant }) => plant.basedOn !== undefined);
  const others = chips
    .filter((chip) => !popular.includes(chip) && !own.includes(chip))
    .sort((a, b) => a.plant.name.localeCompare(b.plant.name, 'de'));
  const categories = Object.entries(CATEGORY_TITLE).map(
    ([category, title]) => [title, others.filter(({ plant }) => plant.category === category)] as const,
  );
  return [['Von dir angelegt', own] as const, ['Beliebt', popular] as const, ...categories]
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
    dialogActions(button('Anders wählen', 'plain-button', onBack), accept),
  ];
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
