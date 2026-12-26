import { fromIsoDate, toIsoDate, yearOf } from '../../domain/calendar';
import { plantById } from '../../domain/catalog';
import type { Bed, JournalEntry } from '../../domain/types';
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
import { createHarvestFields } from './harvestFields';
import { createPhotoPicker, type PhotoAccess } from './photoPicker';

/** Eine Pflanze in einem Beet, zu der etwas aufgeschrieben werden kann. */
export type EntrySubject = Required<Pick<JournalEntry, 'plantId' | 'bedId'>>;

type EntryDialogResult =
  | {
      readonly kind: 'save';
      readonly entry: JournalEntry;
      /** Neu ausgesuchte Fotos nach Kennung. */
      readonly newPhotos: ReadonlyMap<string, string>;
    }
  | { readonly kind: 'remove' };

interface EntryDialogOptions extends PhotoAccess {
  readonly entry: JournalEntry;
  readonly isNew: boolean;
  readonly beds: readonly Bed[];
  /** Was in diesem Jahr im Garten steht oder stand. */
  readonly subjectsIn: (year: number) => readonly EntrySubject[];
}

/** Schreibt oder ändert einen Tagebucheintrag. */
export function openEntryDialog(options: EntryDialogOptions): Promise<EntryDialogResult | undefined> {
  const { entry, isNew } = options;
  return openDialog<EntryDialogResult>(isNew ? 'Ins Tagebuch schreiben' : 'Eintrag ändern', (close) => {
    const problem = problemLine();
    const photos = createPhotoPicker(entry, options, (message) => {
      problem.textContent = message;
    });
    const fields = createEntryFields(options);
    const save = (): void => {
      const written = fields.value();
      if (!written) return;
      const photoIds = photos.ids();
      if (!written.text && !written.harvest && photoIds.length === 0) {
        problem.textContent = 'Schreib etwas, trag eine Ernte ein oder wähl ein Foto aus.';
        return;
      }
      close({
        kind: 'save',
        entry: { id: entry.id, ...written, ...(photoIds.length > 0 ? { photoIds } : {}) },
        newPhotos: photos.added,
      });
    };
    const remove = button('Eintrag löschen', 'plain-button danger', () => {
      close({ kind: 'remove' });
    });
    return [
      dialogForm(
        save,
        ...fields.elements,
        photos.element,
        problem,
        dialogActions(!isNew && remove, closeButton('Abbrechen', close), submitButton('Speichern')),
      ),
    ];
  });
}

interface EntryFields {
  readonly elements: readonly HTMLElement[];
  /** `undefined`, solange der Tag nicht stimmt. */
  readonly value: () => Omit<JournalEntry, 'id' | 'photoIds'> | undefined;
}

/** Text, Tag, Pflanze und Ernte. Ernten lässt sich nur, wenn eine Pflanze gewählt ist. */
function createEntryFields(options: EntryDialogOptions): EntryFields {
  const { entry } = options;
  const text = h('textarea', { attributes: { rows: '4', maxlength: '5000' } });
  text.value = entry.text;
  const day = h('input', { attributes: { type: 'date', value: toIsoDate(entry.day) } });
  day.required = true;
  const subject = createSubjectSelect(options);
  const harvest = createHarvestFields(entry.harvest);
  const showHarvest = (): void => {
    harvest.element.hidden = subject.chosen() === undefined;
  };
  showHarvest();
  subject.element.addEventListener('change', showHarvest);
  day.addEventListener('change', () => {
    const chosen = fromIsoDate(day.value);
    if (chosen !== undefined) subject.showYear(yearOf(chosen));
    showHarvest();
  });

  return {
    elements: [
      field('Was gibt es Neues?', text),
      h('div', { class: 'field-row' }, field('Tag', day), field('Zu welcher Pflanze?', subject.element)),
      harvest.element,
    ],
    value: () => {
      const chosenDay = fromIsoDate(day.value);
      if (chosenDay === undefined) return undefined;
      const chosenSubject = subject.chosen();
      const amount = chosenSubject && harvest.value();
      return {
        day: chosenDay,
        text: text.value.trim(),
        ...chosenSubject,
        ...(amount ? { harvest: amount } : {}),
      };
    },
  };
}

interface SubjectSelect {
  readonly element: HTMLSelectElement;
  /** Bietet an, was in diesem Jahr im Garten steht. Die Auswahl bleibt. */
  readonly showYear: (year: number) => void;
  readonly chosen: () => Partial<EntrySubject> | undefined;
}

function createSubjectSelect({ entry, beds, subjectsIn }: EntryDialogOptions): SubjectSelect {
  const element = h('select');
  const { plantId, bedId } = entry;
  // Das Beet kann inzwischen gelöscht sein. Der Eintrag behält trotzdem seine Pflanze.
  const original = plantId ? { plantId, ...(bedId ? { bedId } : {}) } : undefined;
  let subjects: readonly Partial<EntrySubject>[] = [];
  const keyOf = (subject: Partial<EntrySubject> | undefined): string =>
    subject ? `${subject.plantId ?? ''}|${subject.bedId ?? ''}` : '';
  const labelOf = (subject: Partial<EntrySubject>): string => {
    const bed = beds.length > 1 ? beds.find(({ id }) => id === subject.bedId) : undefined;
    return `${plantById(subject.plantId ?? '').name}${bed ? ` (${bed.name})` : ''}`;
  };
  const showYear = (year: number): void => {
    const previous = element.value;
    const known = subjectsIn(year);
    const isMissing = original && !known.some((subject) => keyOf(subject) === keyOf(original));
    subjects = isMissing ? [original, ...known] : known;
    element.replaceChildren(
      optionElement({ value: '', label: 'Zum ganzen Garten' }),
      ...subjects.map((subject) => optionElement({ value: keyOf(subject), label: labelOf(subject) })),
    );
    element.value = subjects.some((subject) => keyOf(subject) === previous) ? previous : '';
  };
  showYear(yearOf(entry.day));
  element.value = keyOf(original);
  return {
    element,
    showYear,
    chosen: () => subjects.find((subject) => keyOf(subject) === element.value),
  };
}
