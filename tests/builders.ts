import { dayOf, gardenDay } from '../src/domain/calendar';
import type { Bed, Garden, GardenDay, MonthRange, Plant, Planting } from '../src/domain/types';

let nextId = 1;

/** Pflanzung mit sinnvollen Vorgaben; ein Test nennt nur, worauf es ihm ankommt. */
export function aPlanting(overrides: Partial<Planting> = {}): Planting {
  return {
    id: `p${nextId++}`,
    bedId: 'bed',
    plantId: 'tomate',
    area: { x: 0, y: 0, w: 2, h: 2 },
    from: on(17, 5),
    to: on(10, 10),
    ...overrides,
  };
}

export function on(day: number, month: number, year = 2027): GardenDay {
  return gardenDay(year, dayOf(day, month));
}

/** Zeitraum von Mai bis September eines Jahres, für Vorjahre in der Fruchtfolge. */
export function summerOf(year: number): Pick<Planting, 'from' | 'to'> {
  return { from: on(1, 5, year), to: on(30, 9, year) };
}

/** Alle Monate einer Spanne, auch über den Jahreswechsel. */
export function monthsIn([from, to]: MonthRange): number[] {
  const length = ((to - from + 12) % 12) + 1;
  return Array.from({ length }, (_, index) => ((from - 1 + index) % 12) + 1);
}

/** Monate, in denen eine Pflanze ins Beet darf. */
export function startMonths({ calendar }: Plant): number[] {
  const { sow, sowAgain, plantOut } = calendar;
  return (plantOut ? [plantOut] : [sow, sowAgain]).filter((range) => range !== undefined).flatMap(monthsIn);
}

export const BED: Bed = { id: 'bed', name: 'Testbeet', kind: 'raised', cols: 8, rows: 4 };

/** Beet aus einer Zeichnung: `#` ist Erde, `.` nicht. */
export function drawnBed(...soil: readonly string[]): Bed {
  return { ...BED, cols: soil[0]?.length ?? 0, rows: soil.length, soil };
}

export function aGarden(...plantings: readonly Planting[]): Garden {
  return { beds: [BED], plantings };
}
