import { VARIETIES, kindOf, plantById } from './catalog';
import { ownPlantsOf } from './ownPlants';
import type { Garden, Plant, Planting } from './types';

/** Was für diese Pflanze zur Wahl steht: sie selbst ohne Sorte, dann Eigenes, dann bekannte Sorten. */
export function varietyChoice(garden: Garden, { plantId }: Planting): Plant[] {
  const kind = kindOf(plantById(plantId));
  const varieties = [...ownPlantsOf(garden), ...VARIETIES].filter(({ basedOn }) => basedOn === kind);
  return varieties.length > 0 ? [plantById(kind), ...varieties.map(({ id }) => plantById(id))] : [];
}

/** Dieselbe Pflanzung mit einer anderen Sorte. Braucht die länger bis zur Ernte, bleibt sie länger stehen. */
export function withVariety(planting: Planting, plantId: string): Planting {
  const { growth } = plantById(plantId);
  return { ...planting, plantId, to: Math.max(planting.to, planting.from + growth.daysToHarvest) };
}
