import { ownPlantsOf } from '../domain/ownPlants';
import { seedPacketsOf } from '../domain/seeds';
import { openGardenDialog } from '../ui/dialogs/gardenDialog';
import type { BackingUp } from './backingUp';
import type { BedManaging } from './bedManaging';
import { EXAMPLE_GARDEN } from './exampleGarden';
import type { GardenEditor } from './gardenEditor';
import { saveShowsLife } from './lifeSetting';
import type { OwnPlanting } from './ownPlanting';
import type { Store } from './state';

interface GardenMenuFlows {
  readonly beds: BedManaging;
  readonly ownPlants: OwnPlanting;
  readonly backups: BackingUp;
  readonly arrangeGarden: () => void;
  readonly openSeeds: () => void;
}

/** „Mein Garten“: zeigt die Übersicht und startet, was darin gewählt wird. */
export function createGardenMenu(
  store: Store,
  editor: GardenEditor,
  { beds, ownPlants, backups, arrangeGarden, openSeeds }: GardenMenuFlows,
): () => void {
  const open = async (): Promise<void> => {
    const { garden, showsLife } = store.state;
    const result = await openGardenDialog({
      beds: garden.beds,
      ownPlants: ownPlantsOf(garden),
      seedPacketCount: seedPacketsOf(garden).length,
      isExample: garden === EXAMPLE_GARDEN,
      showsLife,
      onShowLife: (isShown) => {
        store.update({ showsLife: isShown });
        saveShowsLife(isShown);
      },
    });
    switch (result?.kind) {
      case 'newBed':
        beds.create();
        return;
      case 'arrange':
        arrangeGarden();
        return;
      case 'editBed':
        beds.edit(result.bed);
        return;
      case 'copyBed':
        editor.copyBed(result.bed);
        return;
      case 'newPlant':
        ownPlants.create();
        return;
      case 'editPlant':
        ownPlants.edit(result.own);
        return;
      case 'seeds':
        openSeeds();
        return;
      case 'showExample':
        editor.addExample();
        return;
      case 'download':
        backups.backUp();
        return;
      case 'restore':
        backups.restore(result.file);
        return;
      case undefined:
        return;
    }
  };
  return () => void open();
}
