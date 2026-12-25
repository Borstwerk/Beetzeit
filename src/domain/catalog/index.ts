import type { Plant, PlantFamily, Relation, Source } from '../types';
import { FAMILIES } from './families';
import { PLANTS } from './plants';
import { RELATIONS } from './relations';
import { SOURCES } from './sources';

export { FAMILIES, PLANTS, RELATIONS, SOURCES };

const plantsById = new Map(PLANTS.map((plant) => [plant.id, plant]));
const relationsByPair = new Map(RELATIONS.map((relation) => [pairKey(...relation.plants), relation]));

/**
 * Macht eine eigene Pflanze unter ihrer Kennung bekannt. Vergessen wird keine, denn beim Rückgängigmachen
 * kann ein früherer Garten sie wieder brauchen.
 */
export function learnPlant(plant: Plant): void {
  plantsById.set(plant.id, plant);
}

/** Unter dieser Kennung führt der Katalog Handgriffe, Erdtiefe und Nachbarn. */
export function kindOf({ id, basedOn }: Plant): string {
  return basedOn ?? id;
}

export function plantById(id: string): Plant {
  const plant = plantsById.get(id);
  if (!plant) throw new Error(`Unbekannte Pflanze: ${id}`);
  return plant;
}

/** „Phacelia (für den Boden)“ → „Phacelia“ */
export function shortName({ name }: Plant): string {
  return name.replace(/ \(.*\)$/, '');
}

export function familyOf(plant: Plant): PlantFamily {
  const family = FAMILIES[plant.family];
  if (!family) throw new Error(`Unbekannte Pflanzenfamilie: ${plant.family}`);
  return family;
}

export function sourceById(id: string): Source {
  const source = SOURCES[id];
  if (!source) throw new Error(`Unbekannte Quelle: ${id}`);
  return source;
}

/** Katalogeintrag für zwei Pflanzen, unabhängig von der Reihenfolge. */
export function relationBetween(a: string, b: string): Relation | undefined {
  return relationsByPair.get(pairKey(a, b));
}

function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}
