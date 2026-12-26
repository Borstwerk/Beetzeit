import type { Planting } from '../domain/types';
import { varietyChoice, withVariety } from '../domain/varieties';
import { openVarietyDialog } from '../ui/dialogs/varietyDialog';
import type { GardenEditor } from './gardenEditor';
import type { Store } from './state';

/** Fragt, welche Sorte im Beet steht. */
export function createVarietyChoosing(store: Store, editor: GardenEditor): (planting: Planting) => void {
  const choose = async (planting: Planting): Promise<void> => {
    const choice = varietyChoice(store.state.garden, planting);
    const plantId = await openVarietyDialog(choice, planting.plantId);
    if (plantId !== undefined) editor.changePlanting(withVariety(planting, plantId));
  };
  return (planting) => void choose(planting);
}
