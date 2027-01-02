import { gardenDay } from '../domain/calendar';
import { HARVEST_SEASONS, harvestPeriod, ripensDuring, type HarvestSeasonId } from '../domain/harvestSeasons';
import { planBed, type Plan } from '../domain/planner';
import type { Period } from '../domain/schedule';
import { regionInYear } from '../domain/seasonReports';
import type { Bed, Garden, Plant } from '../domain/types';
import type { PlanWishes } from '../ui/dialogs/planWishes';
import { today } from './clock';
import type { Store } from './state';

interface PlanMaking {
  /** Wird die Pflanze in diesem Jahr zu dieser Zeit reif? */
  readonly ripensIn: (plant: Plant, season: HarvestSeasonId, cover?: Bed['cover']) => boolean;
  readonly makePlan: (garden: Garden, bed: Bed, wishes: PlanWishes) => Plan;
}

/** Übersetzt Wünsche in Pläne für ein Jahr, so wie Ort und gemeldete Jahreszeit es gerade zulassen. */
export function createPlanMaking(store: Store, year: number): PlanMaking {
  const region = regionInYear(store.state.region, store.state.reports, year);
  // Im laufenden Jahr lässt sich nichts mehr für gestern planen.
  const from = Math.max(gardenDay(year, 1), today());
  const harvestIn = (wanted: HarvestSeasonId | undefined): Period | undefined => {
    const season = HARVEST_SEASONS.find(({ id }) => id === wanted);
    return season && harvestPeriod(season, year);
  };
  return {
    ripensIn: (plant, season, cover) => {
      const harvest = harvestIn(season);
      return harvest !== undefined && ripensDuring(plant, harvest, from, { region, cover });
    },
    makePlan: (garden, bed, { plantIds, fillGaps, season }) =>
      planBed({ garden, bed, region, from, wishes: plantIds, harvest: harvestIn(season), fillGaps }),
  };
}
