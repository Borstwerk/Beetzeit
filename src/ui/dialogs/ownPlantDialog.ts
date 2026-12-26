import { FAMILIES, PLANTS, plantById } from '../../domain/catalog';
import { guessBase } from '../../domain/ownPlants';
import type { OwnPlant } from '../../domain/types';
import { button, h } from '../dom';
import { openDialog } from './dialog';
import {
  closeButton,
  dialogActions,
  dialogForm,
  field,
  optionElement,
  problemLine,
  submitButton,
} from './formParts';
import { createValueFields, type OwnPlantDetails, type ValueFields } from './ownPlantFields';

type OwnPlantDialogResult =
  { readonly kind: 'save'; readonly details: OwnPlantDetails } | { readonly kind: 'remove' };

interface OwnPlantDialogOptions {
  /** Fehlt, wenn eine neue Pflanze entsteht. */
  readonly own?: OwnPlant;
  readonly suggestedName?: string;
  /** Wird sie noch gebraucht, lässt sie sich nicht löschen. */
  readonly isInUse: boolean;
  readonly findProblem: (details: OwnPlantDetails) => string | undefined;
}

/** Legt eine eigene Sorte oder Pflanze an oder ändert sie. */
export function openOwnPlantDialog(
  options: OwnPlantDialogOptions,
): Promise<OwnPlantDialogResult | undefined> {
  const { own, isInUse, findProblem } = options;
  return openDialog<OwnPlantDialogResult>(own ? 'Eigene Pflanze ändern' : 'Eigene Pflanze', (close) => {
    const fields = createPlantFields(options);
    const problem = problemLine();
    const save = (): void => {
      const details = fields.details();
      if (!details) return;
      const found = findProblem(details);
      if (found) problem.textContent = found;
      else close({ kind: 'save', details });
    };
    const remove = button('Pflanze löschen', 'plain-button danger', () => {
      close({ kind: 'remove' });
    });
    return [
      dialogForm(
        save,
        ...fields.elements,
        isInUse &&
          h(
            'p',
            { class: 'quiet' },
            'Löschen geht erst, wenn sie in keinem Beet und in keinem Tagebucheintrag mehr vorkommt. Auch frühere Jahre zählen.',
          ),
        problem,
        dialogActions(own && !isInUse && remove, closeButton('Abbrechen', close), submitButton('Speichern')),
      ),
    ];
  });
}

interface PlantFields {
  readonly elements: readonly HTMLElement[];
  /** `undefined`, solange Name oder ähnliche Pflanze fehlen. */
  readonly details: () => OwnPlantDetails | undefined;
}

function createPlantFields({ own, suggestedName = '' }: OwnPlantDialogOptions): PlantFields {
  const name = nameInput(own?.name ?? suggestedName);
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
  connectGuess(name, base, own !== undefined, showBase);

  const baseHint = 'Von ihr übernimmt Beetzeit alles, was du nicht selbst einträgst.';
  return {
    elements: [
      field('Wie heißt sie?', name),
      field('Welcher Pflanze ist sie am ähnlichsten?', base, h('span', { class: 'hint' }, baseHint)),
      more,
      field('Notiz (wenn du magst)', note),
    ],
    details: () => {
      if (!name.value.trim() || !fields) return undefined;
      return {
        name: name.value.trim(),
        basedOn: base.value,
        ...fields.changes(),
        ...(note.value.trim() ? { note: note.value.trim() } : {}),
      };
    },
  };
}

/** Rät beim Tippen aus dem Namen die ähnlichste Pflanze, bis jemand selbst eine wählt. */
function connectGuess(
  name: HTMLInputElement,
  base: HTMLSelectElement,
  isAlreadyChosen: boolean,
  onChange: () => void,
): void {
  let isBaseChosen = isAlreadyChosen;
  base.addEventListener('change', () => {
    isBaseChosen = true;
    onChange();
  });
  name.addEventListener('input', () => {
    const guess = isBaseChosen ? undefined : guessBase(name.value);
    if (!guess || guess.id === base.value) return;
    base.value = guess.id;
    onChange();
  });
}

function nameInput(name: string): HTMLInputElement {
  const input = h('input', {
    attributes: { value: name, maxlength: '60', placeholder: 'zum Beispiel Harzfeuer' },
  });
  input.required = true;
  return input;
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
    optionElement({ value: '', label: 'Bitte wählen' }),
    ...groups.map(({ name, plants }) =>
      h(
        'optgroup',
        { attributes: { label: name } },
        ...plants.map((plant) => optionElement({ value: plant.id, label: plant.name })),
      ),
    ),
  );
  select.required = true;
  select.value = chosen ?? '';
  return select;
}
