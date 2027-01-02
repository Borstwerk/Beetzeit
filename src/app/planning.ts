import { yearOf } from '../domain/calendar';
import { plantsFor } from '../domain/ownPlants';
import { onlyPlanned, withoutAll } from '../domain/replan';
import { openPlanDialog } from '../ui/dialogs/planDialog';
import { NO_WISHES } from '../ui/dialogs/planWishes';
import type { PanelActions } from '../ui/panel/panel';
import type { GardenEditor } from './gardenEditor';
import { createPlanMaking } from './planMaking';
import type { Presenting } from './presenting';
import { currentBed, type Store } from './state';
import { today } from './clock';

/** Lässt Lieblingspflanzen wählen und plant damit das gezeigte Beet im gezeigten Jahr. */
export function createPlanning(
  store: Store,
  editor: GardenEditor,
  { celebratePlan }: Presenting,
): Pick<PanelActions, 'onFillBed' | 'onReplanBed'> {
  let wishes = NO_WISHES;

  const open = async (isReplanning: boolean): Promise<void> => {
    const bed = currentBed(store.state);
    const year = yearOf(store.state.day);
    const replaced = isReplanning ? onlyPlanned(store.state.garden, bed.id, year, today()) : [];
    const garden = {
      ...store.state.garden,
      plantings: withoutAll(store.state.garden.plantings, replaced),
    };
    const { ripensIn, makePlan } = createPlanMaking(store, year);
    const plants = plantsFor(garden);
    // Eine Pflanze vom letzten Mal kann inzwischen geändert oder gelöscht sein.
    const plantIds = wishes.plantIds.filter((wish) => plants.some(({ id }) => id === wish));
    const plan = await openPlanDialog({
      bedName: bed.name,
      year,
      isReplanning,
      plants,
      wishes: { ...wishes, plantIds },
      ripensIn: (plant, season) => ripensIn(plant, season, bed.cover),
      makePlan: (chosen) => makePlan(garden, bed, chosen),
      onWish: (chosen) => {
        wishes = chosen;
      },
    });
    if (!plan) return;
    editor.applyPlan([...plan.wanted, ...plan.fillers], year, replaced);
    wishes = NO_WISHES;
    // Wer umplant, probiert oft mehreres aus. Da wäre der Film beim dritten Mal nur noch im Weg.
    if (!isReplanning) celebratePlan(year);
  };
  return {
    onFillBed: () => void open(false),
    onReplanBed: () => void open(true),
  };
}

/** Vergangene Jahre lassen sich nachtragen, aber nicht mehr planen. */
export function canPlanYear(year: number): boolean {
  return year >= yearOf(today());
}
