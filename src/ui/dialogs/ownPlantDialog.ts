import { MONTH_NAMES } from '../../domain/calendar';
import { FAMILIES, PLANTS, plantById } from '../../domain/catalog';
import { distanceCm } from '../../domain/guide';
import { guessBase } from '../../domain/ownPlants';
import type { MonthRange, OwnPlant, Plant, Spacing } from '../../domain/types';
import { button, h } from '../dom';
import { openDialog } from './dialog';

export type OwnPlantDetails = Omit<OwnPlant, 'id'>;
export type OwnPlantDialogResult =
  { readonly kind: 'save'; readonly details: OwnPlantDetails } | { readonly kind: 'remove' };

interface OwnPlantDialogOptions {
  /** Fehlt, wenn eine neue Pflanze entsteht. */
  readonly own?: OwnPlant;
  readonly suggestedName?: string;
  /** Wird sie noch gebraucht, lässt sie sich nicht löschen. */
  readonly isInUse: boolean;
  readonly findProblem: (details: OwnPlantDetails) => string | undefined;
}

const SPACINGS: readonly Spacing[] = [
  { perCell: 16 },
  { perCell: 9 },
  { perCell: 4 },
  { perCell: 2 },
  { perCell: 1 },
  { side: 2 },
  { side: 3 },
  { side: 4 },
  { side: 5 },
  { side: 6 },
];
const MAX_HEIGHT_CM = 500;
const MAX_DAYS = 400;

/** Legt eine eigene Sorte oder Pflanze an oder ändert sie. */
export function openOwnPlantDialog(
  options: OwnPlantDialogOptions,
): Promise<OwnPlantDialogResult | undefined> {
  const { own, suggestedName = '', isInUse, findProblem } = options;
  return openDialog<OwnPlantDialogResult>(own ? 'Eigene Pflanze ändern' : 'Eigene Pflanze', (close) => {
    const name = h('input', {
      attributes: {
        value: own?.name ?? suggestedName,
        maxlength: '60',
        placeholder: 'zum Beispiel Harzfeuer',
      },
    });
    name.required = true;
    const base = baseSelect(own?.basedOn ?? guessBase(suggestedName)?.id);
    const note = h('textarea', { attributes: { rows: '2', maxlength: '500' } });
    note.value = own?.note ?? '';
    const values = h('div', { class: 'form' });
    const more = h('details', { class: 'more-fields' }, h('summary', {}, 'Mehr einstellen'), values);
    more.open = own !== undefined;

    let fields: ValueFields | undefined;
    const showBase = (known?: OwnPlant): void => {
      more.hidden = base.value === '';
      if (base.value === '') return;
      fields = createValueFields(plantById(base.value), known);
      values.replaceChildren(...fields.elements);
    };
    showBase(own);
    let isBaseChosen = own !== undefined;
    base.addEventListener('change', () => {
      isBaseChosen = true;
      showBase();
    });
    name.addEventListener('input', () => {
      const guess = isBaseChosen ? undefined : guessBase(name.value);
      if (!guess || guess.id === base.value) return;
      base.value = guess.id;
      showBase();
    });

    const problem = h('p', { class: 'form-problem', attributes: { role: 'alert' } });
    const form = h(
      'form',
      { class: 'form', attributes: { method: 'dialog' } },
      h('label', { class: 'field' }, 'Wie heißt sie?', name),
      h(
        'label',
        { class: 'field' },
        'Welcher Pflanze ist sie am ähnlichsten?',
        base,
        h('span', { class: 'hint' }, 'Von ihr übernimmt Beetzeit alles, was du nicht selbst einträgst.'),
      ),
      more,
      h('label', { class: 'field' }, 'Notiz (wenn du magst)', note),
      isInUse &&
        h(
          'p',
          { class: 'quiet' },
          'Löschen geht erst, wenn sie in keinem Beet und in keinem Tagebucheintrag mehr vorkommt. Auch frühere Jahre zählen.',
        ),
      problem,
      h(
        'div',
        { class: 'dialog-actions' },
        own &&
          !isInUse &&
          button('Pflanze löschen', 'plain-button danger', () => {
            close({ kind: 'remove' });
          }),
        button('Abbrechen', 'plain-button', () => {
          close();
        }),
        h('button', { class: 'primary-button', attributes: { type: 'submit' } }, 'Speichern'),
      ),
    );
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!name.value.trim() || !fields) return;
      const details: OwnPlantDetails = {
        name: name.value.trim(),
        basedOn: base.value,
        ...fields.changes(),
        ...(note.value.trim() ? { note: note.value.trim() } : {}),
      };
      const found = findProblem(details);
      if (found) {
        problem.textContent = found;
        return;
      }
      close({ kind: 'save', details });
    });
    return [form];
  });
}

/** Alle Pflanzen des Katalogs, nach Familien geordnet. */
function baseSelect(chosen: string | undefined): HTMLSelectElement {
  const byName = PLANTS.toSorted((a, b) => a.name.localeCompare(b.name, 'de'));
  const groups = Object.entries(FAMILIES)
    .map(([id, { name }]) => ({ name, plants: byName.filter(({ family }) => family === id) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const select = h(
    'select',
    {},
    h('option', { attributes: { value: '' } }, 'Bitte wählen'),
    ...groups.map(({ name, plants }) =>
      h(
        'optgroup',
        { attributes: { label: name } },
        ...plants.map((plant) => h('option', { attributes: { value: plant.id } }, plant.name)),
      ),
    ),
  );
  select.required = true;
  select.value = chosen ?? '';
  return select;
}

interface ValueFields {
  readonly elements: readonly HTMLElement[];
  /** Nur was von der Grundlage abweicht. */
  readonly changes: () => Partial<OwnPlantDetails>;
}

/** Felder für alles, was auf einer Samentüte steht, vorausgefüllt mit den Werten der Grundlage. */
function createValueFields(base: Plant, own?: OwnPlant): ValueFields {
  const { calendar, growth, perennial } = base;
  const usualStart = calendar.plantOut ?? calendar.sow ?? [1, 12];
  const height = numberInput(own?.heightCm ?? growth.heightCm, MAX_HEIGHT_CM);
  const days = numberInput(own?.daysToHarvest ?? growth.daysToHarvest, MAX_DAYS);
  const spacing = spacingSelect(base.spacing, own?.spacing);
  const start = monthFields(calendar.plantOut ? 'Pflanzen' : 'Säen', own?.start ?? usualStart);
  const harvest = calendar.harvest && monthFields('Ernten', own?.harvest ?? calendar.harvest);
  const color = h('input', {
    attributes: { type: 'color', value: own?.color ?? growth.accent ?? '#ffffff' },
  });
  return {
    elements: [
      h('p', { class: 'quiet' }, 'Das steht meistens auf der Samentüte oder auf dem Schild am Topf.'),
      h(
        'div',
        { class: 'field-row' },
        h('label', { class: 'field' }, 'So hoch wird sie (cm)', height),
        h('label', { class: 'field' }, 'Abstand', spacing.element),
      ),
      start.element,
      ...(harvest ? [harvest.element] : []),
      h(
        'div',
        { class: 'field-row' },
        !perennial &&
          h('label', { class: 'field' }, `Tage bis zur ${harvest ? 'ersten Ernte' : 'Blüte'}`, days),
        growth.accent !== undefined && h('label', { class: 'field' }, 'Farbe', color),
      ),
    ],
    changes: () => ({
      ...changed('heightCm', Number(height.value), growth.heightCm),
      ...changed('daysToHarvest', Number(days.value), growth.daysToHarvest),
      ...changed('spacing', spacing.value(), base.spacing),
      ...changed('start', start.value(), usualStart),
      ...(harvest ? changed('harvest', harvest.value(), calendar.harvest) : {}),
      ...(growth.accent === undefined ? {} : changed('color', color.value, growth.accent)),
    }),
  };
}

function changed<K extends keyof OwnPlantDetails>(
  key: K,
  value: NonNullable<OwnPlantDetails[K]>,
  usual: OwnPlantDetails[K],
): Partial<OwnPlantDetails> {
  return JSON.stringify(value) === JSON.stringify(usual) ? {} : { [key]: value };
}

function numberInput(value: number, max: number): HTMLInputElement {
  const input = h('input', {
    attributes: { type: 'number', min: '1', max: String(max), step: '1', value: String(value) },
  });
  input.required = true;
  return input;
}

function spacingSelect(usual: Spacing, own?: Spacing): { element: HTMLElement; value: () => Spacing } {
  const keyOf = (spacing: Spacing): string => JSON.stringify(spacing);
  const isListed = SPACINGS.some((spacing) => keyOf(spacing) === keyOf(usual));
  const choices = (isListed ? SPACINGS : [...SPACINGS, usual]).toSorted(
    (a, b) => distanceCm(a) - distanceCm(b),
  );
  const element = h(
    'select',
    {},
    ...choices.map((spacing) =>
      h('option', { attributes: { value: keyOf(spacing) } }, `etwa ${distanceCm(spacing)} cm`),
    ),
  );
  element.value = keyOf(own ?? usual);
  return {
    element,
    value: () => choices.find((spacing) => keyOf(spacing) === element.value) ?? usual,
  };
}

function monthFields(
  label: string,
  [from, to]: MonthRange,
): { element: HTMLElement; value: () => MonthRange } {
  const [first, last] = [monthSelect(from), monthSelect(to)];
  return {
    element: h(
      'div',
      { class: 'field-row' },
      h('label', { class: 'field' }, `${label} von`, first),
      h('label', { class: 'field' }, 'bis', last),
    ),
    value: () => [Number(first.value), Number(last.value)],
  };
}

function monthSelect(month: number): HTMLSelectElement {
  const select = h(
    'select',
    {},
    ...MONTH_NAMES.map((name, index) => h('option', { attributes: { value: String(index + 1) } }, name)),
  );
  select.value = String(month);
  return select;
}
