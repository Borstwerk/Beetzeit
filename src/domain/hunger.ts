import { overlaps, touches } from './area';
import { yearOf } from './calendar';
import { plantById } from './catalog';
import { growTogether } from './neighbours';
import type { Bed, Plant, Planting } from './types';

type Place = Omit<Planting, 'id'>;

/** Zählt sie zu den Pflanzen, die am meisten Dünger brauchen? */
export function isHungry({ demand }: Plant): boolean {
  return demand === 'high';
}

/**
 * Was im Vorjahr an dieser Stelle stand und ebenso hungrig war – oder `undefined`. Danach täte dem Boden etwas
 * Genügsames gut. In Töpfen ist die Erde jedes Jahr frisch.
 */
export function hungryBefore(bed: Bed, place: Place, all: readonly Planting[]): Planting | undefined {
  const plant = plantById(place.plantId);
  if (bed.kind === 'pot' || plant.perennial || !isHungry(plant)) return undefined;
  return all.find(
    (earlier) =>
      earlier.bedId === place.bedId &&
      yearOf(earlier.to) === yearOf(place.from) - 1 &&
      isHungry(plantById(earlier.plantId)) &&
      overlaps(earlier.area, place.area),
  );
}

/** Steht Hungriges direkt neben Genügsamem? Dann bekommt beim Düngen leicht eines davon das Falsche. */
export function hasUnequalNeighbour(place: Place, all: readonly Planting[]): boolean {
  const opposite = OPPOSITE[plantById(place.plantId).demand];
  return (
    opposite !== undefined &&
    all.some(
      (other) =>
        other.bedId === place.bedId &&
        plantById(other.plantId).demand === opposite &&
        growTogether(place, other) &&
        touches(place.area, other.area),
    )
  );
}

const OPPOSITE: Readonly<Record<Plant['demand'], Plant['demand'] | undefined>> = {
  high: 'low',
  medium: undefined,
  low: 'high',
  none: undefined,
};
