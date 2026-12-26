import { DAYS_PER_YEAR, dayOf, gardenDay, lastDayOf } from './calendar';
import { schedulePlant, type Period, type Site } from './schedule';
import type { GardenDay, MonthRange, Plant } from './types';

export type HarvestSeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

/** Eine Zeit, in der geerntet werden soll. Es zählt, wann die Ernte beginnt. */
interface HarvestSeason {
  readonly id: HarvestSeasonId;
  readonly name: string;
  readonly months: MonthRange;
}

export const HARVEST_SEASONS: readonly HarvestSeason[] = [
  { id: 'spring', name: 'Frühling', months: [4, 6] },
  { id: 'summer', name: 'Sommer', months: [7, 8] },
  { id: 'autumn', name: 'Herbst', months: [9, 10] },
  { id: 'winter', name: 'Winter', months: [11, 2] },
];

/** Der Winter eines Jahres reicht bis ins nächste. */
export function harvestPeriod({ months: [first, last] }: HarvestSeason, year: number): Period {
  const wraps = last < first;
  return {
    from: gardenDay(year, dayOf(1, first)),
    to: gardenDay(year, lastDayOf(last)) + (wraps ? DAYS_PER_YEAR : 0),
  };
}

/** Wird die Pflanze dann reif, wenn sie ab `from` ins Beet darf? Mehrjähriges zählt nicht, es belegt den Platz auf Dauer. */
export function ripensDuring(plant: Plant, harvest: Period, from: GardenDay, site: Site): boolean {
  if (plant.perennial) return false;
  return 'period' in schedulePlant(plant, from, { from, to: Infinity }, { ...site, harvest });
}
