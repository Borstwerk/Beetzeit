import { yearOf } from './calendar';
import { isDone } from './progress';
import { startKind } from './season';
import type { Garden, GardenDay, Planting } from './types';

/**
 * Was in einem Beet für dieses Jahr nur auf dem Plan steht und deshalb noch weichen kann. Was laut Haken oder
 * Datum schon in der Erde ist, gehört nicht dazu.
 */
export function onlyPlanned(garden: Garden, bedId: string, year: number, today: GardenDay): Planting[] {
  return garden.plantings.filter(
    (planting) =>
      planting.bedId === bedId &&
      yearOf(planting.from) === year &&
      planting.from >= today &&
      !isDone(planting, startKind(planting), year),
  );
}

export function withoutAll(plantings: readonly Planting[], removed: readonly Planting[]): Planting[] {
  const ids = new Set(removed.map(({ id }) => id));
  return plantings.filter(({ id }) => !ids.has(id));
}
