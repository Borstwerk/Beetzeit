import { touches } from './area';
import { findRelation } from './relations';
import type { Planting, Relation } from './types';

export interface Neighbour {
  readonly planting: Planting;
  readonly relation: Relation;
}

/** Pflanzungen, die gleichzeitig direkt daneben stehen und zu denen es etwas zu sagen gibt. */
export function neighboursOf(planting: Planting, all: readonly Planting[]): Neighbour[] {
  return all.flatMap((other) => {
    const isNeighbour =
      other.id !== planting.id &&
      other.bedId === planting.bedId &&
      growTogether(planting, other) &&
      touches(planting.area, other.area);
    const relation = isNeighbour ? findRelation(planting.plantId, other.plantId) : undefined;
    return relation ? [{ planting: other, relation }] : [];
  });
}

/** Wie viele neben einer Pflanze stehen, die ihnen schadet. */
export function countUnhappy(plantings: readonly Planting[]): number {
  const isUnhappy = (planting: Planting): boolean =>
    neighboursOf(planting, plantings).some(({ relation }) => relation.kind === 'bad');
  return plantings.filter(isUnhappy).length;
}

export function growTogether(a: Pick<Planting, 'from' | 'to'>, b: Pick<Planting, 'from' | 'to'>): boolean {
  return a.from <= b.to && b.from <= a.to;
}
