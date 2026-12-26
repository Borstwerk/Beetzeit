import { GardenFileError } from '../domain/gardenFile';
import { askToConfirm } from '../ui/dialogs/dialog';
import { downloadBackup, readBackup } from './backup';
import { today } from './clock';
import { EXAMPLE_GARDEN } from './exampleGarden';
import type { Announce, GardenEditor } from './gardenEditor';
import { savePhotos } from './journaling';
import type { PhotoStore } from './photoStore';
import type { Store } from './state';

export interface BackingUp {
  /** Bietet den Garten als Datei an. */
  readonly backUp: () => void;
  readonly restore: (file: File) => void;
}

/** Sichern als Datei und Laden einer Sicherung. */
export function createBackingUp(
  store: Store,
  editor: GardenEditor,
  photoStore: PhotoStore,
  announce: Announce,
): BackingUp {
  const backUp = async (): Promise<void> => {
    const isComplete = await downloadBackup(store.state.garden, today(), photoStore);
    store.update({ unsecuredChanges: 0 });
    announce(
      isComplete
        ? 'Gesichert. Die Datei liegt bei deinen Downloads.'
        : 'Gesichert, aber nicht alle Fotos ließen sich lesen. Die Datei liegt bei deinen Downloads.',
    );
  };

  const restore = async (file: File): Promise<void> => {
    try {
      const { garden, photos } = await readBackup(file);
      if (!(await mayReplace(store))) return;
      const hasPhotos = await savePhotos(photoStore, new Map(Object.entries(photos)));
      editor.replaceGarden(garden);
      store.update({ unsecuredChanges: 0 });
      if (!hasPhotos) announce('Sicherung geladen, aber dieser Browser kann die Fotos nicht speichern.');
    } catch (error) {
      if (!(error instanceof GardenFileError)) throw error;
      announce(error.message);
    }
  };

  return { backUp: () => void backUp(), restore: (file) => void restore(file) };
}

/** Das Beispiel lässt sich ohne Rückfrage ersetzen, darin steckt keine Arbeit. */
async function mayReplace(store: Store): Promise<boolean> {
  if (store.state.garden === EXAMPLE_GARDEN) return true;
  return askToConfirm(
    'Garten ersetzen?',
    'Die Sicherung ersetzt den Garten, der gerade in diesem Browser liegt.',
    'Ersetzen',
  );
}
