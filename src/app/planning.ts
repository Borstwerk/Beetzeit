import { gardenDay, yearOf } from '../domain/calendar';
import { plantsFor } from '../domain/ownPlants';
import { planBed } from '../domain/planner';
import { regionInYear } from '../domain/seasonReports';
import { openPlanDialog, type PlanWishes } from '../ui/dialogs/planDialog';
import type { GardenEditor } from './gardenEditor';
import { currentBed, type Store } from './state';
import { today } from './clock';

const NO_WISHES: PlanWishes = { plantIds: [], fillGaps: true };

/** Lässt Lieblingspflanzen wählen und füllt damit das gezeigte Beet im gezeigten Jahr. */
export function createPlanning(store: Store, editor: GardenEditor): () => void {
  let wishes = NO_WISHES;

  const open = async (): Promise<void> => {
    const { garden, day, reports } = store.state;
    const bed = currentBed(store.state);
    const year = yearOf(day);
    const region = regionInYear(store.state.region, reports, year);
    // Im laufenden Jahr lässt sich nichts mehr für gestern planen.
    const from = Math.max(gardenDay(year, 1), today());
    const plants = plantsFor(garden);
    // Eine Pflanze vom letzten Mal kann inzwischen geändert oder gelöscht sein.
    const plantIds = wishes.plantIds.filter((wish) => plants.some(({ id }) => id === wish));
    const plan = await openPlanDialog({
      bedName: bed.name,
      year,
      plants,
      wishes: { ...wishes, plantIds },
      makePlan: ({ plantIds, fillGaps }) =>
        planBed({ garden, bed, region, from, wishes: plantIds, fillGaps }),
      onWish: (chosen) => {
        wishes = chosen;
      },
    });
    if (!plan) return;
    editor.applyPlan([...plan.wanted, ...plan.fillers], year);
    wishes = NO_WISHES;
  };
  return () => void open();
}

/** Vergangene Jahre lassen sich nachtragen, aber nicht mehr planen. */
export function canPlanYear(year: number): boolean {
  return year >= yearOf(today());
}
