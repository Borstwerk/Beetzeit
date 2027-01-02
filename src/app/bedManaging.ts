import { yearOf } from '../domain/calendar';
import { resizeProblem } from '../domain/garden';
import { journalOf } from '../domain/journal';
import { ownPlantsOf, plantsFor } from '../domain/ownPlants';
import type { Bed, Garden } from '../domain/types';
import { openBedDialog } from '../ui/dialogs/bedDialog';
import { askToConfirm } from '../ui/dialogs/dialog';
import { openNewBedDialog } from '../ui/dialogs/newBedDialog';
import type { GardenEditor } from './gardenEditor';
import { withNewBed } from './newBed';
import { planningYear } from './openingDay';
import { createPlanMaking } from './planMaking';
import type { Presenting } from './presenting';
import type { Store } from './state';

export interface BedManaging {
  readonly create: () => void;
  readonly edit: (bed: Bed) => void;
}

/** Abläufe rund um Beete und Töpfe: anlegen, ändern und nach Rückfrage löschen. */
export function createBedManaging(
  store: Store,
  editor: GardenEditor,
  { celebratePlan }: Presenting,
): BedManaging {
  const create = async (): Promise<void> => {
    const { garden, day } = store.state;
    const year = Math.max(yearOf(day), planningYear());
    const { ripensIn, makePlan } = createPlanMaking(store, year);
    const result = await openNewBedDialog({
      plants: plantsFor(garden),
      ripensIn,
      makePlan: (details, wishes) => {
        const added = withNewBed(garden, details);
        return makePlan(added.garden, added.bed, wishes);
      },
    });
    if (!result) return;
    const { details, plan } = result;
    if (!plan) {
      editor.addBed(details);
      return;
    }
    editor.addPlannedBed(details, [...plan.wanted, ...plan.fillers], year);
    celebratePlan(year);
  };

  const edit = async (bed: Bed): Promise<void> => {
    const result = await openBedDialog(bed, (details) =>
      resizeProblem(store.state.garden, { id: bed.id, ...details }),
    );
    if (result?.kind === 'save') editor.changeBed({ id: bed.id, ...result.details });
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
