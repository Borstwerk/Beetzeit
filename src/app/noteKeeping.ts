import { notesOf } from '../domain/gardenNotes';
import type { GardenNote } from '../domain/types';
import { openNoteDialog, openNoteListDialog } from '../ui/dialogs/noteDialog';
import type { GardenEditor } from './gardenEditor';
import { createId } from './id';
import type { Store } from './state';

/**
 * Zeigt, was man über den Garten wissen sollte, bis es jemand schließt. Gibt es noch nichts, geht es gleich mit dem
 * Aufschreiben los.
 */
export function createNoteKeeping(store: Store, editor: GardenEditor): () => Promise<void> {
  const edit = async (note: GardenNote, isNew: boolean): Promise<void> => {
    const result = await openNoteDialog({ note, isNew, beds: store.state.garden.beds });
    if (result?.kind === 'save') editor.saveNote(result.note);
    if (result?.kind === 'remove') editor.removeNote(note);
  };
  const create = (): Promise<void> => edit({ id: createId(), text: '' }, true);

  return async () => {
    if (notesOf(store.state.garden).length === 0) {
      await create();
      return;
    }
    for (;;) {
      const { garden } = store.state;
      const notes = notesOf(garden);
      const result = notes.length > 0 ? await openNoteListDialog(notes, garden.beds) : undefined;
      if (!result) return;
      await (result.kind === 'new' ? create() : edit(result.note, false));
    }
  };
}
