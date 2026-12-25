import { familyOf, kindOf, plantById, relationBetween } from './catalog';
import type { Relation } from './types';

/**
 * Wie vertragen sich zwei Pflanzen? Ein Eintrag im Katalog geht vor;
 * sonst gilt für Pflanzen derselben Familie, dass sie Krankheiten teilen.
 */
export function findRelation(plantId: string, otherId: string): Relation | undefined {
  const plant = plantById(plantId);
  const other = plantById(otherId);
  if (kindOf(plant) === kindOf(other)) return undefined;

  const entry = relationBetween(plant.relationsLike ?? plant.id, other.relationsLike ?? other.id);
  if (entry) return entry;

  const family = familyOf(plant);
  if (plant.family !== other.family || family.breakYears === 0) return undefined;
  return {
    kind: 'sameFamily',
    reason: `Beide gehören zur ${family.name} und bekommen dieselben Schädlinge und Krankheiten.`,
    evidence: 'proven',
    source: 'sbb-fruchtfolge',
  };
}
