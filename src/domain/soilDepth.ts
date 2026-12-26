import { kindOf } from './catalog';
import { soilNeedOf } from './catalog/soilNeeds';
import { stoneProblem } from './plantingStones';
import type { Area, Bed, Plant, ShallowDepth } from './types';

/** Zur Auswahl stehende Tiefen in cm. Darüber wächst alles, dann braucht es keine Angabe. */
export const SHALLOW_DEPTHS: readonly ShallowDepth[] = [15, 20, 30, 40];
export const DEEP_ENOUGH_CM = 50;

/** Warum die Erde für die Pflanze zu flach ist – oder `undefined`, wenn sie reicht. */
export function depthProblem({ depthCm }: Bed, plant: Plant): string | undefined {
  const { cm } = soilNeedOf(kindOf(plant));
  if (depthCm === undefined || depthCm >= cm) return undefined;
  return `Braucht etwa ${cm} cm tiefe Erde, hier sind es ${depthCm} cm.`;
}

/** Warum die Pflanze an dieser Stelle zu wenig Erde hat – oder `undefined`. */
export function groundProblem(bed: Bed, plant: Plant, area: Area): string | undefined {
  return depthProblem(bed, plant) ?? stoneProblem(bed, plant, area);
}
