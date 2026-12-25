import { isInUse, ownPlantProblem } from '../domain/ownPlants';
import type { OwnPlant } from '../domain/types';
import { openOwnPlantDialog } from '../ui/dialogs/ownPlantDialog';
import type { GardenEditor } from './gardenEditor';
import { createId } from './id';
import type { Store } from './state';

export interface OwnPlanting {
  /** Fragt eine neue Pflanze ab. `onCreate` erfährt ihren Namen, kurz bevor sie im Garten auftaucht. */
  readonly create: (suggestedName?: string, onCreate?: (name: string) => void) => void;
  readonly edit: (own: OwnPlant) => void;
}

/** Abläufe rund um eigene Pflanzen und Sorten. */
export function createOwnPlanting(store: Store, editor: GardenEditor): OwnPlanting {
  const create = async (suggestedName?: string, onCreate?: (name: string) => void): Promise<void> => {
    const id = createId();
    const result = await openOwnPlantDialog({
      ...(suggestedName ? { suggestedName } : {}),
      isInUse: false,
      findProblem: (details) => ownPlantProblem(store.state.garden, { ...details, id }),
    });
    if (result?.kind !== 'save') return;
    onCreate?.(result.details.name);
    editor.saveOwnPlant({ ...result.details, id });
  };

  const edit = async (own: OwnPlant): Promise<void> => {
    const { garden } = store.state;
    const result = await openOwnPlantDialog({
      own,
      isInUse: isInUse(garden, own.id),
      findProblem: (details) => ownPlantProblem(garden, { ...details, id: own.id }),
    });
    if (result?.kind === 'save') editor.saveOwnPlant({ ...result.details, id: createId() }, own.id);
    if (result?.kind === 'remove') editor.removeOwnPlant(own);
  };

  return {
    create: (suggestedName, onCreate) => void create(suggestedName, onCreate),
    edit: (own) => void edit(own),
  };
}
