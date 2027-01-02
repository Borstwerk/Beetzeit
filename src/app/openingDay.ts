import { dayOf, gardenDay } from '../domain/calendar';
import type { Garden, GardenDay } from '../domain/types';
import { today } from './clock';
import { EXAMPLE_GARDEN, EXAMPLE_YEAR } from './exampleGarden';

/** Ab Oktober wird fürs nächste Jahr geplant. */
const PLANNING_STARTS = 10;
/** Mitte Juni wächst fast alles schon: ein guter Tag, um einen Plan anzusehen und zu ergänzen. */
export const PLANNING_DAY = dayOf(15, 6);

/** Der Tag, mit dem die Seite aufgeht: heute in der Saison, sonst der nächste Sommer. */
export function openingDay(garden: Garden, now = new Date()): GardenDay {
  if (garden === EXAMPLE_GARDEN) return gardenDay(EXAMPLE_YEAR, dayOf(5, 7));
  const year = planningYear(now);
  const isInSeason = year === now.getFullYear() && now.getMonth() + 1 >= 3;
  return isInSeason ? today(now) : gardenDay(year, PLANNING_DAY);
}

/** Das Jahr, in dem ein neuer Plan noch etwas bringt. */
export function planningYear(now = new Date()): number {
  return now.getFullYear() + (now.getMonth() + 1 >= PLANNING_STARTS ? 1 : 0);
}
