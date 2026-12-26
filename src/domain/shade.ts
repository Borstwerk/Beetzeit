import { soilCells } from './bedShape';
import { dayOf } from './calendar';
import { kindOf } from './catalog';
import { lightNeedOf } from './catalog/lightNeeds';
import { CELL_CM } from './garden';
import { layoutOf, type GardenLayout } from './site';
import { sunPosition } from './sun';
import type { Bed, Garden, Plant, SiteThing } from './types';

/** Mitte Deutschlands. Zwischen Flensburg und Garmisch ändert sich die Sonnendauer nur wenig. */
export const LATITUDE = 51;

/** Stelle im Garten in Metern: x nach Osten, y nach oben, z nach Süden. */
interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const CELL = CELL_CM / 100;
const GROWING_MONTHS = [4, 5, 6, 7, 8, 9];
const STEP_HOURS = 0.5;
/** Tiefer stehende Sonne wärmt kaum und verschwindet fast immer hinter irgendetwas. */
const LOWEST_SUN = 5;
/** Etwa die Höhe junger Pflanzen im Hochbeet. */
const PLANT_HEIGHT = 0.4;
/** Mehr Messpunkte je Beet ändern am gerundeten Ergebnis nichts. */
const MAX_SAMPLES = 12;
const MAX_TILES = 500;
/** Ein Satteldach wirft weniger Schatten als ein Klotz bis zum First. */
const ROOF_FACTOR = 0.85;
/** Die Baumkrone beginnt ein Stück über dem Boden. */
export const CROWN = { middle: 0.6, reach: 0.4 } as const;

/** Richtungen zur Sonne, von April bis September alle halbe Stunde am 15. des Monats. */
const SUN_DIRECTIONS: readonly Point[] = GROWING_MONTHS.flatMap((month) =>
  Array.from({ length: 24 / STEP_HOURS }, (_, i) =>
    sunPosition(dayOf(15, month), i * STEP_HOURS, LATITUDE),
  ).filter(({ altitude }) => altitude > LOWEST_SUN),
).map(({ altitude, azimuth }) => {
  const [up, around] = [(altitude * Math.PI) / 180, (azimuth * Math.PI) / 180];
  return { x: Math.sin(around) * Math.cos(up), y: Math.sin(up), z: -Math.cos(around) * Math.cos(up) };
});

/** Direkte Sonne je Tag an einer Stelle, gemittelt von April bis September. `x` und `y` in Feldern. */
export function sunHoursAt(things: readonly SiteThing[], x: number, y: number): number {
  const point = { x: x * CELL, y: PLANT_HEIGHT, z: y * CELL };
  const lit = SUN_DIRECTIONS.filter((sun) => !things.some((thing) => blocks(thing, point, sun)));
  return (lit.length * STEP_HOURS) / GROWING_MONTHS.length;
}

/** Direkte Sonne je Tag im Mittel über das ganze Beet. */
export function sunHoursIn({ beds, things }: GardenLayout, bed: Bed): number {
  const placed = beds.find((candidate) => candidate.bed.id === bed.id);
  if (!placed) return NaN;
  const cells = soilCells(bed);
  const stride = Math.max(1, Math.floor(cells.length / MAX_SAMPLES));
  const samples = cells.filter((_, index) => index % stride === 0);
  const hours = samples.map(({ x, y }) =>
    sunHoursAt(things, placed.area.x + x + 0.5, placed.area.y + y + 0.5),
  );
  return hours.reduce((sum, value) => sum + value, 0) / hours.length;
}

export interface SunMap {
  /** Kantenlänge einer Kachel in Feldern. */
  readonly tile: number;
  readonly cols: number;
  /** Stunden Sonne am Tag, reihenweise von Nordwesten. */
  readonly hours: readonly number[];
}

/** Wo im Garten wie viel Sonne ankommt. Große Gärten bekommen größere Kacheln, damit es beim Schieben flüssig bleibt. */
export function sunMap({ cols, rows, things }: GardenLayout): SunMap {
  const tile = Math.max(2, Math.ceil(Math.sqrt((cols * rows) / MAX_TILES)));
  const across = Math.ceil(cols / tile);
  const hours = Array.from({ length: across * Math.ceil(rows / tile) }, (_, i) =>
    sunHoursAt(things, ((i % across) + 0.5) * tile, (Math.floor(i / across) + 0.5) * tile),
  );
  return { tile, cols: across, hours };
}

/** Der Plan fragt für jede Pflanze nach demselben Beet. Solange der Garten so steht, bleibt die Antwort gleich. */
const known = new WeakMap<object, Map<Bed, number>>();

/** Stunden Sonne im Beet, gerundet. `undefined`, solange nichts eingetragen ist, das Schatten wirft. */
export function bedSunHours(garden: Garden, bed: Bed): number | undefined {
  const { site } = garden;
  if (!site?.things.some(({ heightM }) => heightM !== undefined)) return undefined;
  const byBed = known.get(site) ?? new Map<Bed, number>();
  known.set(site, byBed);
  const hours = byBed.get(bed) ?? Math.round(sunHoursIn(layoutOf(garden), bed));
  byBed.set(bed, hours);
  return hours;
}

/** Warum es der Pflanze hier zu dunkel ist – oder `undefined`, wenn das Licht reicht. */
export function lightProblem(garden: Garden, bed: Bed, plant: Plant): string | undefined {
  const hours = bedSunHours(garden, bed);
  const needed = lightNeedOf(kindOf(plant));
  if (hours === undefined || hours >= needed) return undefined;
  return `Braucht etwa ${needed} Stunden Sonne am Tag, hier sind es etwa ${hours}.`;
}

function blocks({ kind, area, heightM }: SiteThing, from: Point, sun: Point): boolean {
  if (heightM === undefined) return false;
  const [west, east] = [area.x * CELL, (area.x + area.w) * CELL];
  const [north, south] = [area.y * CELL, (area.y + area.h) * CELL];
  if (kind === 'tree') {
    const middle = { x: (west + east) / 2, y: heightM * CROWN.middle, z: (north + south) / 2 };
    const reach = { x: (east - west) / 2, y: heightM * CROWN.reach, z: (south - north) / 2 };
    return hitsEllipsoid(middle, reach, from, sun);
  }
  const top = kind === 'house' || kind === 'shed' ? heightM * ROOF_FACTOR : heightM;
  return hitsBox({ x: west, y: 0, z: north }, { x: east, y: top, z: south }, from, sun);
}

function hitsBox(low: Point, high: Point, from: Point, sun: Point): boolean {
  let [enter, leave] = [0, Infinity];
  for (const axis of ['x', 'y', 'z'] as const) {
    const [a, b] = [(low[axis] - from[axis]) / sun[axis], (high[axis] - from[axis]) / sun[axis]];
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
  }
  return enter < leave;
}

/** Auf eine Kugel mit Radius 1 umgerechnet bleibt eine quadratische Gleichung. */
function hitsEllipsoid(middle: Point, reach: Point, from: Point, sun: Point): boolean {
  let [a, b, c] = [0, 0, -1];
  for (const axis of ['x', 'y', 'z'] as const) {
    const start = (from[axis] - middle[axis]) / reach[axis];
    const step = sun[axis] / reach[axis];
    a += step * step;
    b += 2 * start * step;
    c += start * start;
  }
  const discriminant = b * b - 4 * a * c;
  return discriminant > 0 && -b + Math.sqrt(discriminant) > 0;
}
