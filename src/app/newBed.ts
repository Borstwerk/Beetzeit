import { EMPTY_GARDEN, addBed } from '../domain/garden';
import type { Bed, Garden } from '../domain/types';
import { EXAMPLE_GARDEN } from './exampleGarden';
import { createId } from './id';

interface WithNewBed {
  readonly garden: Garden;
  readonly bed: Bed;
}

/** Der Garten mit einem neuen, leeren Beet. Das unveränderte Beispiel macht ihm Platz. */
export function withNewBed(garden: Garden, details: Omit<Bed, 'id'>): WithNewBed {
  const bed = { ...details, name: unusedName(details.name, garden.beds), id: createId() };
  return { garden: addBed(withoutExample(garden), bed), bed };
}

/** Zählt weiter, damit sich gleich benannte Beete unterscheiden lassen: Auf „Hochbeet 1“ folgt „Hochbeet 2“. */
export function unusedName(name: string, beds: readonly Bed[]): string {
  const isTaken = (candidate: string): boolean => beds.some((bed) => bed.name === candidate);
  const [, base = name, last = '1'] = /^(.+) (\d{1,3})$/.exec(name) ?? [];
  let candidate = name;
  for (let number = Number(last) + 1; isTaken(candidate); number++) candidate = `${base} ${number}`;
  return candidate;
}

/** Eigene Pflanzen bleiben, auch wenn das Beispiel geht. */
function withoutExample(garden: Garden): Garden {
  const { beds, plantings, site } = EXAMPLE_GARDEN;
  if (garden.beds !== beds || garden.plantings !== plantings) return garden;
  const { site: ownSite, ...others } = garden;
  return { ...others, ...EMPTY_GARDEN, ...(ownSite && ownSite !== site ? { site: ownSite } : {}) };
}
