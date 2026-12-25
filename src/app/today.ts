import { dayOf, gardenDay } from '../domain/calendar';
import type { Garden, GardenDay } from '../domain/types';
import { EXAMPLE_GARDEN, EXAMPLE_YEAR } from './exampleGarden';

/** Ab Oktober wird fürs nächste Jahr geplant. */
const PLANNING_STARTS = 10;
/** Mitte Juni wächst fast alles schon: ein guter Tag, um einen Plan anzusehen und zu ergänzen. */
export const PLANNING_DAY = dayOf(15, 6);

export function today(now = new Date()): GardenDay {
  return gardenDay(now.getFullYear(), dayOf(now.getDate(), now.getMonth() + 1));
}

/** Der Tag, mit dem die Seite aufgeht: heute in der Saison, sonst der nächste Sommer. */
export function openingDay(garden: Garden, now = new Date()): GardenDay {
  if (garden === EXAMPLE_GARDEN) return gardenDay(EXAMPLE_YEAR, dayOf(5, 7));
  const month = now.getMonth() + 1;
  if (month >= PLANNING_STARTS) return gardenDay(now.getFullYear() + 1, PLANNING_DAY);
  return month >= 3 ? today(now) : gardenDay(now.getFullYear(), PLANNING_DAY);
}
