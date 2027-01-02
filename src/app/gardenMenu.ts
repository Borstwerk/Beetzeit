import { notesOf } from '../domain/gardenNotes';
import { ownPlantsOf } from '../domain/ownPlants';
import { seedPacketsOf } from '../domain/seeds';
import { openGardenDialog, type GardenDialogOptions } from '../ui/dialogs/gardenDialog';
import type { BackingUp } from './backingUp';
import type { BedManaging } from './bedManaging';
import { EXAMPLE_GARDEN, showsOnlyExample } from './exampleGarden';
import type { GardenEditor } from './gardenEditor';
import { saveShowsLife } from './lifeSetting';
import type { OwnPlanting } from './ownPlanting';
import { receivedGift } from './receivedGift';
import type { Store } from './state';

export interface GardenMenuFlows {
  readonly beds: BedManaging;
  readonly ownPlants: OwnPlanting;
  readonly backups: BackingUp;
  readonly arrangeGarden: () => void;
  readonly openSeeds: () => void;
  readonly openNotes: () => Promise<void>;
  readonly give: () => void;
  readonly unwrapAgain: () => void;
}

/** „Mein Garten“: zeigt die Übersicht und startet, was darin gewählt wird. */
export function createGardenMenu(store: Store, editor: GardenEditor, flows: GardenMenuFlows): () => void {
  const { beds, ownPlants, backups } = flows;
  const open = async (): Promise<void> => {
    const result = await openGardenDialog(optionsFor(store));
    switch (result?.kind) {
      case 'newBed':
        beds.create();
        return;
      case 'arrange':
        flows.arrangeGarden();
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
        flows.openSeeds();
        return;
      case 'notes':
        await flows.openNotes();
        return;
      case 'give':
        flows.give();
        return;
      case 'unwrap':
        flows.unwrapAgain();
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

function optionsFor(store: Store): GardenDialogOptions {
  const { garden, showsLife } = store.state;
  return {
    beds: garden.beds,
    ownPlants: ownPlantsOf(garden),
    seedPacketCount: seedPacketsOf(garden).length,
    notes: notesOf(garden),
    hasOwnBed: !showsOnlyExample(garden),
    giver: receivedGift()?.from,
    isExample: garden === EXAMPLE_GARDEN,
    showsLife,
    onShowLife: (isShown) => {
      store.update({ showsLife: isShown });
      saveShowsLife(isShown);
    },
  };
}
