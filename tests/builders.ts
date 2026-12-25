import type { Planting } from '../src/domain/types';

let nextId = 1;

/** Pflanzung mit sinnvollen Vorgaben; ein Test nennt nur, worauf es ihm ankommt. */
export function aPlanting(overrides: Partial<Planting> = {}): Planting {
  return {
    id: `p${nextId++}`,
    bedId: 'bed',
    plantId: 'tomate',
    year: 2027,
    area: { x: 0, y: 0, w: 2, h: 2 },
    from: 130,
    to: 280,
    ...overrides,
  };
}
