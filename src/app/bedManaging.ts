import { resizeProblem } from '../domain/garden';
import { journalOf } from '../domain/journal';
import { ownPlantsOf } from '../domain/ownPlants';
import type { Bed, Garden } from '../domain/types';
import { openBedDialog } from '../ui/dialogs/bedDialog';
import { askToConfirm } from '../ui/dialogs/dialog';
import type { GardenEditor } from './gardenEditor';
import type { Store } from './state';

export interface BedManaging {
  readonly create: () => void;
  readonly edit: (bed: Bed) => void;
}

/** Abläufe rund um Beete und Töpfe: anlegen, ändern und nach Rückfrage löschen. */
export function createBedManaging(store: Store, editor: GardenEditor): BedManaging {
  const create = async (): Promise<void> => {
    const result = await openBedDialog(undefined, () => undefined);
    if (result?.kind === 'save') editor.addBed(result.details);
  };

  const edit = async (bed: Bed): Promise<void> => {
    const result = await openBedDialog(bed, (details) =>
      resizeProblem(store.state.garden, { id: bed.id, ...details }),
    );
    if (result?.kind === 'save') editor.changeBed({ id: bed.id, ...result.details });
    if (result?.kind === 'copy') editor.copyBed(bed);
    if (result?.kind === 'remove' && (await confirmRemoval(bed, store.state.garden))) editor.removeBed(bed);
  };

  return { create: () => void create(), edit: (bed) => void edit(bed) };
}

function confirmRemoval(bed: Bed, garden: Garden): Promise<boolean> {
  return askToConfirm(
    `„${bed.name}“ löschen?`,
    losesMore(garden)
      ? 'Es ist dein letztes Beet. Mit ihm gehen alle Pflanzungen, das ganze Tagebuch und deine eigenen Pflanzen. ' +
          'Willst du es behalten, sichere deinen Garten vorher als Datei.'
      : 'Alle Pflanzungen darin gehen mit, auch die der Vorjahre.',
    'Beet löschen',
  );
}

/** Ohne Beet gibt es keinen eigenen Garten mehr. Dann bleiben auch Tagebuch und eigene Pflanzen nicht. */
function losesMore(garden: Garden): boolean {
  return garden.beds.length === 1 && journalOf(garden).length + ownPlantsOf(garden).length > 0;
}
