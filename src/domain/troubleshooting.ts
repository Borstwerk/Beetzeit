import { kindOf } from './catalog';
import { SIGNS, type Cause, type Sign } from './catalog/troubles';
import type { Plant } from './types';

/**
 * Was an diesen Pflanzen vorkommen kann. Ursachen, die nur andere Pflanzen treffen, fallen weg. Ohne Pflanzen
 * bleibt alles stehen, denn dann ist nichts auszuschließen.
 */
export function signsFor(plants: readonly Plant[]): Sign[] {
  if (plants.length === 0) return [...SIGNS];
  return SIGNS.map((sign) => ({
    ...sign,
    causes: sign.causes.filter((cause) => plants.some((plant) => canAffect(cause, plant))),
  })).filter(({ causes }) => causes.length > 0);
}

/** Welche dieser Pflanzen es treffen kann – oder `undefined`, wenn es jede sein könnte. */
export function affectedBy(cause: Cause, plants: readonly Plant[]): Plant[] | undefined {
  return isSelective(cause) ? plants.filter((plant) => canAffect(cause, plant)) : undefined;
}

function isSelective({ plants, families }: Cause): boolean {
  return plants !== undefined || families !== undefined;
}

function canAffect(cause: Cause, plant: Plant): boolean {
  const isNamed = cause.plants?.includes(kindOf(plant)) === true;
  return !isSelective(cause) || isNamed || cause.families?.includes(plant.family) === true;
}
