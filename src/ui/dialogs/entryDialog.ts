import { fromIsoDate, toIsoDate, yearOf } from '../../domain/calendar';
import { plantById } from '../../domain/catalog';
import type { Bed, Harvest, JournalEntry } from '../../domain/types';
import { button, h } from '../dom';
import { openDialog } from './dialog';

/** Eine Pflanze in einem Beet, zu der etwas aufgeschrieben werden kann. */
export type EntrySubject = Required<Pick<JournalEntry, 'plantId' | 'bedId'>>;

export type EntryDialogResult =
  | {
      readonly kind: 'save';
      readonly entry: JournalEntry;
      /** Neu ausgesuchte Fotos nach Kennung. */
      readonly newPhotos: ReadonlyMap<string, string>;
    }
  | { readonly kind: 'remove' };

export interface EntryDialogOptions {
  readonly entry: JournalEntry;
  readonly isNew: boolean;
  readonly beds: readonly Bed[];
  /** Was in diesem Jahr im Garten steht oder stand. */
  readonly subjectsIn: (year: number) => readonly EntrySubject[];
  readonly loadPhoto: (id: string) => Promise<string | undefined>;
  /** Macht aus einer Bilddatei ein kleines Foto. `undefined`, wenn sie sich nicht lesen lässt. */
  readonly importPhoto: (file: File) => Promise<string | undefined>;
  readonly createId: () => string;
}

const GRAMS_PER_KILO = 1000;
/** Womit sich eine Ernte angeben lässt und wie viel eine Einheit in der gespeicherten ist. */
const UNITS = [
  { id: 'kilo', label: 'Kilo', unit: 'gram', factor: GRAMS_PER_KILO },
  { id: 'gram', label: 'Gramm', unit: 'gram', factor: 1 },
  { id: 'piece', label: 'Stück', unit: 'piece', factor: 1 },
] as const;
const UNREADABLE_PHOTO =
  'Dieses Bild kann dein Browser nicht lesen. Speichere es als JPG oder PNG und versuch es noch einmal.';

/** Schreibt oder ändert einen Tagebucheintrag. */
export function openEntryDialog(options: EntryDialogOptions): Promise<EntryDialogResult | undefined> {
  const { entry, isNew } = options;
  return openDialog<EntryDialogResult>(isNew ? 'Ins Tagebuch schreiben' : 'Eintrag ändern', (close) => {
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
    const problem = h('p', { class: 'form-problem', attributes: { role: 'alert' } });
    const photos = createPhotoPicker(options, (message) => {
      problem.textContent = message;
    });

    const form = h(
      'form',
      { class: 'form', attributes: { method: 'dialog' } },
      h('label', { class: 'field' }, 'Was gibt es Neues?', text),
      h(
        'div',
        { class: 'field-row' },
        h('label', { class: 'field' }, 'Tag', day),
        h('label', { class: 'field' }, 'Zu welcher Pflanze?', subject.element),
      ),
      harvest.element,
      photos.element,
      problem,
      h(
        'div',
        { class: 'dialog-actions' },
        !isNew &&
          button('Eintrag löschen', 'plain-button danger', () => {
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
      const chosenDay = fromIsoDate(day.value);
      if (chosenDay === undefined) return;
      const chosenSubject = subject.chosen();
      const amount = chosenSubject ? harvest.value() : undefined;
      const photoIds = photos.ids();
      if (!text.value.trim() && !amount && photoIds.length === 0) {
        problem.textContent = 'Schreib etwas, trag eine Ernte ein oder wähl ein Foto aus.';
        return;
      }
      close({
        kind: 'save',
        entry: {
          id: entry.id,
          day: chosenDay,
          text: text.value.trim(),
          ...chosenSubject,
          ...(amount ? { harvest: amount } : {}),
          ...(photoIds.length > 0 ? { photoIds } : {}),
        },
        newPhotos: photos.added,
      });
    });
    return [form];
  });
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
      h('option', { attributes: { value: '' } }, 'Zum ganzen Garten'),
      ...subjects.map((subject) => h('option', { attributes: { value: keyOf(subject) } }, labelOf(subject))),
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

interface HarvestFields {
  readonly element: HTMLElement;
  readonly value: () => Harvest | undefined;
}

function createHarvestFields(harvest: Harvest | undefined): HarvestFields {
  const amount = h('input', {
    attributes: { type: 'number', min: '0', max: '1000', step: 'any', inputmode: 'decimal' },
  });
  const unit = h(
    'select',
    {},
    ...UNITS.map(({ id, label }) => h('option', { attributes: { value: id } }, label)),
  );
  if (harvest) {
    const shown =
      UNITS.find((known) => known.unit === harvest.unit && harvest.amount >= known.factor) ?? UNITS[1];
    unit.value = shown.id;
    amount.value = String(harvest.amount / shown.factor);
  }
  const limitAmount = (): void => {
    amount.max = unit.value === 'kilo' ? '1000' : '100000';
  };
  limitAmount();
  unit.addEventListener('change', limitAmount);
  return {
    element: h(
      'div',
      { class: 'field-row' },
      h('label', { class: 'field' }, 'Geerntet (wenn du magst)', amount),
      h('label', { class: 'field' }, 'Gemessen in', unit),
    ),
    value: () => {
      const { unit: stored, factor } = UNITS.find(({ id }) => id === unit.value) ?? UNITS[0];
      const total = Math.round(Number(amount.value) * factor);
      return total > 0 ? { amount: total, unit: stored } : undefined;
    },
  };
}

interface PhotoPicker {
  readonly element: HTMLElement;
  readonly added: ReadonlyMap<string, string>;
  readonly ids: () => string[];
}

function createPhotoPicker(
  { entry, loadPhoto, importPhoto, createId }: EntryDialogOptions,
  report: (problem: string) => void,
): PhotoPicker {
  const added = new Map<string, string>();
  const input = h('input', { attributes: { type: 'file', accept: 'image/*', multiple: '' } });
  input.hidden = true;
  const thumbnails = h('ul', { class: 'photo-list' });
  const pick = button('Fotos aussuchen', 'plain-button', () => {
    input.click();
  });
  const show = (id: string, photo?: string): void => {
    const image = photoElement('Foto zum Eintrag', photo ?? loadPhoto(id));
    const item = h('li', {}, image);
    item.dataset.photoId = id;
    item.append(
      button('Weglassen', 'plain-button', () => {
        added.delete(id);
        item.remove();
        pick.focus();
      }),
    );
    thumbnails.append(item);
  };
  for (const id of entry.photoIds ?? []) show(id);

  const addFiles = async (files: readonly File[]): Promise<void> => {
    report('');
    pick.disabled = true;
    // Nacheinander: Viele große Fotos zugleich wären zu viel für ein schwaches Gerät.
    for (const file of files) {
      const photo = await importPhoto(file);
      if (!photo) {
        report(UNREADABLE_PHOTO);
        continue;
      }
      const id = createId();
      added.set(id, photo);
      show(id, photo);
    }
    pick.disabled = false;
  };
  input.addEventListener('change', () => {
    const files = [...(input.files ?? [])];
    // Sonst ließe sich dasselbe Bild nach dem Weglassen nicht noch einmal wählen.
    input.value = '';
    void addFiles(files);
  });
  return {
    element: h('div', { class: 'photo-picker' }, thumbnails, pick, input),
    added,
    ids: () =>
      [...thumbnails.children].flatMap((item) =>
        item instanceof HTMLElement && item.dataset.photoId ? [item.dataset.photoId] : [],
      ),
  };
}

/** Bild, das erscheint, sobald es geladen ist. */
export function photoElement(
  description: string,
  photo: string | Promise<string | undefined>,
): HTMLImageElement {
  const image = h('img', { attributes: { alt: description } });
  void Promise.resolve(photo).then((data) => {
    if (data) image.src = data;
    else image.alt = 'Dieses Foto fehlt in diesem Browser.';
  });
  return image;
}
