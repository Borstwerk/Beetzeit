import { GardenFileError } from '../domain/gardenFile';
import { resizeProblem } from '../domain/garden';
import { journalOf } from '../domain/journal';
import { ownPlantsOf } from '../domain/ownPlants';
import type { Bed, Garden } from '../domain/types';
import { openBedDialog } from '../ui/dialogs/bedDialog';
import { askToConfirm } from '../ui/dialogs/dialog';
import { openGardenDialog } from '../ui/dialogs/gardenDialog';
import { downloadBackup, readBackup } from './backup';
import { EXAMPLE_GARDEN } from './exampleGarden';
import type { Announce, GardenEditor } from './gardenEditor';
import { savePhotos } from './journaling';
import { saveShowsLife } from './lifeSetting';
import type { OwnPlanting } from './ownPlanting';
import type { PhotoStore } from './photoStore';
import type { Store } from './state';
import { today } from './clock';

export interface GardenMenu {
  readonly open: () => void;
  readonly createBed: () => void;
  /** Bietet den Garten als Datei an. */
  readonly backUp: () => void;
}

/** Abläufe rund um „Mein Garten“: Beete verwalten, sichern und wiederherstellen. */
export function createGardenMenu(
  store: Store,
  editor: GardenEditor,
  arrangeGarden: () => void,
  ownPlanting: OwnPlanting,
  photoStore: PhotoStore,
  announce: Announce,
): GardenMenu {
  const createBed = async (): Promise<void> => {
    const result = await openBedDialog(undefined, () => undefined);
    if (result?.kind === 'save') editor.addBed(result.details);
  };

  const editBed = async (bed: Bed): Promise<void> => {
    const result = await openBedDialog(bed, (details) =>
      resizeProblem(store.state.garden, { id: bed.id, ...details }),
    );
    if (result?.kind === 'save') editor.changeBed({ id: bed.id, ...result.details });
    if (result?.kind === 'remove' && (await confirmRemoval(bed))) editor.removeBed(bed);
  };

  const confirmRemoval = (bed: Bed): Promise<boolean> =>
    askToConfirm(
      `„${bed.name}“ löschen?`,
      losesMore(store.state.garden)
        ? 'Es ist dein letztes Beet. Mit ihm gehen alle Pflanzungen, das ganze Tagebuch und deine eigenen Pflanzen. ' +
            'Willst du es behalten, sichere deinen Garten vorher als Datei.'
        : 'Alle Pflanzungen darin gehen mit, auch die der Vorjahre.',
      'Beet löschen',
    );

  const restore = async (file: File): Promise<void> => {
    try {
      const { garden, photos } = await readBackup(file);
      const mayReplace =
        store.state.garden === EXAMPLE_GARDEN ||
        (await askToConfirm(
          'Garten ersetzen?',
          'Die Sicherung ersetzt den Garten, der gerade in diesem Browser liegt.',
          'Ersetzen',
        ));
      if (!mayReplace) return;
      const hasPhotos = await savePhotos(photoStore, new Map(Object.entries(photos)));
      editor.replaceGarden(garden);
      store.update({ unsecuredChanges: 0 });
      if (!hasPhotos) announce('Sicherung geladen, aber dieser Browser kann die Fotos nicht speichern.');
    } catch (error) {
      if (!(error instanceof GardenFileError)) throw error;
      announce(error.message);
    }
  };

  const backUp = async (): Promise<void> => {
    const isComplete = await downloadBackup(store.state.garden, today(), photoStore);
    store.update({ unsecuredChanges: 0 });
    announce(
      isComplete
        ? 'Gesichert. Die Datei liegt bei deinen Downloads.'
        : 'Gesichert, aber nicht alle Fotos ließen sich lesen. Die Datei liegt bei deinen Downloads.',
    );
  };

  const open = async (): Promise<void> => {
    const { garden } = store.state;
    const result = await openGardenDialog({
      beds: garden.beds,
      ownPlants: ownPlantsOf(garden),
      isExample: garden === EXAMPLE_GARDEN,
      showsLife: store.state.showsLife,
      onShowLife: (showsLife) => {
        store.update({ showsLife });
        saveShowsLife(showsLife);
      },
    });
    switch (result?.kind) {
      case 'newBed':
        return createBed();
      case 'arrange':
        arrangeGarden();
        return;
      case 'editBed':
        return editBed(result.bed);
      case 'newPlant':
        ownPlanting.create();
        return;
      case 'editPlant':
        ownPlanting.edit(result.own);
        return;
      case 'showExample':
        editor.addExample();
        return;
      case 'download':
        return backUp();
      case 'restore':
        return restore(result.file);
      case undefined:
        return;
    }
  };

  return {
    open: () => void open(),
    createBed: () => void createBed(),
    backUp: () => void backUp(),
  };
}

/** Ohne Beet gibt es keinen eigenen Garten mehr. Dann bleiben auch Tagebuch und eigene Pflanzen nicht. */
function losesMore(garden: Garden): boolean {
  return garden.beds.length === 1 && journalOf(garden).length + ownPlantsOf(garden).length > 0;
}
