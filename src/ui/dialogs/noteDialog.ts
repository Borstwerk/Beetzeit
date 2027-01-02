import type { Bed, GardenNote } from '../../domain/types';
import { button, h } from '../dom';
import { noteElement } from '../noteElement';
import { openDialog } from './dialog';
import {
  closeButton,
  dialogActions,
  dialogForm,
  field,
  problemLine,
  selectOf,
  submitButton,
} from './formParts';

type NoteResult = { readonly kind: 'save'; readonly note: GardenNote } | { readonly kind: 'remove' };

const WHOLE_GARDEN = '';

interface NoteOptions {
  readonly note: GardenNote;
  readonly isNew: boolean;
  readonly beds: readonly Bed[];
}

/** Hält fest, was man über den Garten wissen sollte, oder ändert es. */
export function openNoteDialog({ note, isNew, beds }: NoteOptions): Promise<NoteResult | undefined> {
  return openDialog<NoteResult>(isNew ? 'Was sollte man wissen?' : 'Ändern', (close) => {
    const problem = problemLine();
    const text = h('textarea', {
      attributes: {
        rows: '5',
        maxlength: '5000',
        placeholder: 'Zum Beispiel: Hinten links wird nie etwas groß, dort liegt Bauschutt.',
      },
    });
    text.value = note.text;
    const bed = selectOf(
      [
        { value: WHOLE_GARDEN, label: 'Für den ganzen Garten' },
        ...beds.map(({ id, name }) => ({ value: id, label: name })),
      ],
      note.bedId ?? WHOLE_GARDEN,
    );
    const save = (): void => {
      const written = text.value.trim();
      if (!written) {
        problem.textContent = 'Schreib auf, was man wissen sollte.';
        return;
      }
      close({
        kind: 'save',
        note: {
          id: note.id,
          text: written,
          ...(bed.value === WHOLE_GARDEN ? {} : { bedId: bed.value }),
          ...(note.by ? { by: note.by } : {}),
        },
      });
    };
    const remove = button('Löschen', 'plain-button danger', () => {
      close({ kind: 'remove' });
    });
    return [
      dialogForm(
        save,
        field('Was man dem Garten nicht ansieht', text),
        field('Wo gilt das?', bed),
        problem,
        dialogActions(!isNew && remove, closeButton('Abbrechen', close), submitButton('Speichern')),
      ),
    ];
  });
}

type NoteListResult = { readonly kind: 'new' } | { readonly kind: 'edit'; readonly note: GardenNote };

/** Alles Wissen über den Garten, auch das von früheren Besitzern. */
export function openNoteListDialog(
  notes: readonly GardenNote[],
  beds: readonly Bed[],
): Promise<NoteListResult | undefined> {
  return openDialog<NoteListResult>('Gut zu wissen', (close) => [
    h(
      'ul',
      { class: 'journal' },
      ...notes.map((note) => {
        const edit = button('Ändern', 'plain-button', () => {
          close({ kind: 'edit', note });
        });
        edit.setAttribute('aria-label', `„${note.text}“ ändern`);
        const place = beds.find(({ id }) => id === note.bedId)?.name ?? 'Ganzer Garten';
        return h(
          'li',
          {},
          h('div', { class: 'journal-head' }, h('strong', {}, place), edit),
          noteElement(note),
        );
      }),
    ),
    dialogActions(
      closeButton('Schließen', close),
      button('Noch etwas festhalten', 'primary-button', () => {
        close({ kind: 'new' });
      }),
    ),
  ]);
}
