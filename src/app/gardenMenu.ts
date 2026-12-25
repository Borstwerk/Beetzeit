import { GardenFileError } from '../domain/gardenFile';
import { resizeProblem } from '../domain/garden';
import type { Bed } from '../domain/types';
import { openBedDialog } from '../ui/dialogs/bedDialog';
import { askToConfirm } from '../ui/dialogs/dialog';
import { openGardenDialog } from '../ui/dialogs/gardenDialog';
import { downloadBackup, readBackup } from './backup';
import { EXAMPLE_GARDEN } from './exampleGarden';
import type { Announce, GardenEditor } from './gardenEditor';
import type { Store } from './state';
import { today } from './today';

export interface GardenMenu {
  readonly open: () => void;
  readonly createBed: () => void;
}

/** Abläufe rund um „Mein Garten“: Beete verwalten, sichern und wiederherstellen. */
export function createGardenMenu(store: Store, editor: GardenEditor, announce: Announce): GardenMenu {
  const createBed = async (): Promise<void> => {
    const result = await openBedDialog(undefined, () => undefined);
    if (result?.kind === 'save') editor.addBed(result.details);
  };

  const editBed = async (bed: Bed): Promise<void> => {
    const result = await openBedDialog(bed, (details) =>
      resizeProblem(store.state.garden, { ...bed, ...details }),
    );
    if (result?.kind === 'save') editor.changeBed({ ...bed, ...result.details });
    if (result?.kind === 'remove' && (await confirmRemoval(bed))) editor.removeBed(bed);
  };

  const confirmRemoval = (bed: Bed): Promise<boolean> =>
    askToConfirm(
      `„${bed.name}“ löschen?`,
      'Alle Pflanzungen darin gehen mit, auch die der Vorjahre.',
      'Beet löschen',
    );

  const restore = async (file: File): Promise<void> => {
    try {
      const garden = await readBackup(file);
      const mayReplace =
        store.state.garden === EXAMPLE_GARDEN ||
        (await askToConfirm(
          'Garten ersetzen?',
          'Die Sicherung ersetzt den Garten, der gerade in diesem Browser liegt.',
          'Ersetzen',
        ));
      if (mayReplace) editor.replaceGarden(garden);
    } catch (error) {
      if (!(error instanceof GardenFileError)) throw error;
      announce(error.message);
    }
  };

  const open = async (): Promise<void> => {
    const { garden } = store.state;
    const result = await openGardenDialog(garden.beds, garden === EXAMPLE_GARDEN);
    switch (result?.kind) {
      case 'newBed':
        return createBed();
      case 'editBed':
        return editBed(result.bed);
      case 'showExample':
        editor.addExample();
        return;
      case 'download':
        downloadBackup(garden, today());
        return;
      case 'restore':
        return restore(result.file);
      case undefined:
        return;
    }
  };

  return {
    open: () => void open(),
    createBed: () => void createBed(),
  };
}
