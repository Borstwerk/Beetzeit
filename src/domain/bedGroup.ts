import { bedYear, type BedYear } from './bedYear';
import type { Region } from './region';
import type { SeasonEvent } from './season';
import type { Bed, Garden, Planting } from './types';

/** Was zusammen in einem Bild steht, in einem Gartenjahr. */
export interface BedGroup {
  readonly year: number;
  readonly region: Region;
  /** In der Reihenfolge, in der sie angelegt wurden. */
  readonly members: readonly BedYear[];
  readonly plantings: readonly Planting[];
  readonly allPlantings: readonly Planting[];
  readonly events: readonly SeasonEvent[];
}

/** Töpfe stehen beieinander, jedes andere Beet steht für sich. */
export function bedsShownWith({ beds }: Garden, bed: Bed): readonly Bed[] {
  return bed.kind === 'pot' ? beds.filter(({ kind }) => kind === 'pot') : [bed];
}

/** Fasst Beete zu einem Bild zusammen. Ohne Angabe steht das Beet mit denen, die immer dabei sind. */
export function bedGroup(garden: Garden, beds: readonly Bed[], year: number, region: Region): BedGroup {
  const members = beds.map((bed) => bedYear(garden, bed, year, region));
  return {
    year,
    region,
    members,
    plantings: members.flatMap(({ plantings }) => plantings),
    allPlantings: members.flatMap(({ allPlantings }) => allPlantings),
    events: members.flatMap(({ events }) => events).sort((a, b) => a.day - b.day),
  };
}
