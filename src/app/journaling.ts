import { journalOf } from '../domain/journal';
import { standsIn } from '../domain/season';
import type { Garden, JournalEntry, Planting } from '../domain/types';
import { openEntryDialog, type EntrySubject } from '../ui/dialogs/entryDialog';
import { openJournalDialog } from '../ui/dialogs/journalDialog';
import { today } from './clock';
import type { Announce, GardenEditor } from './gardenEditor';
import { createId } from './id';
import { importPhoto } from './photoImport';
import type { PhotoStore } from './photoStore';
import type { Store } from './state';

export interface Journaling {
  /** Neuer Eintrag, auf Wunsch gleich zu einer Pflanze. */
  readonly write: (planting?: Planting) => void;
  readonly open: () => void;
}

/** Abläufe rund ums Gartentagebuch. */
export function createJournaling(
  store: Store,
  editor: GardenEditor,
  photos: PhotoStore,
  announce: Announce,
): Journaling {
  const loadPhoto = async (id: string): Promise<string | undefined> => {
    try {
      return await photos.find(id);
    } catch (error) {
      console.error('Foto nicht lesbar', error);
      return undefined;
    }
  };

  const edit = async (entry: JournalEntry, isNew: boolean): Promise<void> => {
    const { garden } = store.state;
    const result = await openEntryDialog({
      entry,
      isNew,
      beds: garden.beds,
      subjectsIn: (year) => subjectsIn(garden, year),
      loadPhoto,
      importPhoto,
      createId,
    });
    if (result?.kind === 'remove') editor.removeEntry(entry);
    if (result?.kind !== 'save') return;
    const isComplete = await savePhotos(photos, result.newPhotos);
    editor.saveEntry(isComplete ? result.entry : withoutPhotos(result.entry, result.newPhotos));
    if (!isComplete) announce('Die Fotos ließen sich in diesem Browser nicht speichern, der Text schon.');
  };

  const write = (planting?: Planting): Promise<void> => {
    const subject = planting && { plantId: planting.plantId, bedId: planting.bedId };
    return edit({ id: createId(), day: today(), text: '', ...subject }, true);
  };

  /** Nach jedem Eintrag geht es zurück ins Tagebuch, bis es jemand schließt. */
  const open = async (): Promise<void> => {
    for (;;) {
      const { garden } = store.state;
      const result = await openJournalDialog({ entries: journalOf(garden), beds: garden.beds, loadPhoto });
      if (!result) return;
      await (result.kind === 'write' ? write() : edit(result.entry, false));
    }
  };

  return { write: (planting) => void write(planting), open: () => void open() };
}

/** Gibt zurück, ob es geklappt hat. */
export async function savePhotos(photos: PhotoStore, added: ReadonlyMap<string, string>): Promise<boolean> {
  try {
    for (const [id, photo] of added) await photos.add(id, photo);
    return true;
  } catch (error) {
    console.error('Fotos nicht gespeichert', error);
    return false;
  }
}

function withoutPhotos(entry: JournalEntry, failed: ReadonlyMap<string, string>): JournalEntry {
  const { photoIds = [], ...rest } = entry;
  const remaining = photoIds.filter((id) => !failed.has(id));
  return remaining.length > 0 ? { ...rest, photoIds: remaining } : rest;
}

/** Jede Pflanze einmal je Beet, in der Reihenfolge, in der sie ins Beet kam. */
function subjectsIn({ plantings }: Garden, year: number): EntrySubject[] {
  const subjects = new Map(
    plantings
      .filter((planting) => standsIn(planting, year))
      .sort((a, b) => a.from - b.from)
      .map(({ plantId, bedId }) => [`${plantId}|${bedId}`, { plantId, bedId }]),
  );
  return [...subjects.values()];
}
