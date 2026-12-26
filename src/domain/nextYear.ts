import { DAYS_PER_YEAR, yearOf } from './calendar';
import { familyOf, plantById } from './catalog';
import { plantCount, sideIn } from './garden';
import { countUnhappy } from './neighbours';
import { findFixedSpot, findSpot } from './placement';
import type { Region } from './region';
import { earliestStart } from './schedule';
import { lightProblem } from './shade';
import { standsIn } from './season';
import type { Bed, Garden, GardenDay, Planting } from './types';

interface NextYearRequest {
  readonly garden: Garden;
  /** Das Jahr, dessen Plan übernommen wird. */
  readonly year: number;
  /** Zeiten des Zieljahrs. */
  readonly region: Region;
  readonly today: GardenDay;
}

export interface NextYearPlan {
  readonly year: number;
  readonly plantings: readonly Planting[];
  /** Was stehen bleibt und keinen neuen Platz braucht. */
  readonly staying: readonly Planting[];
  readonly leftOut: readonly LeftOutPlanting[];
}

/** Eine Pflanzung, die ganz oder zum Teil keinen Platz mehr bekommt. */
export interface LeftOutPlanting {
  readonly planting: Planting;
  readonly count: number;
  readonly reason: string;
}

type Attempt = Pick<NextYearPlan, 'plantings' | 'leftOut'>;
type Order = (a: Planting, b: Planting) => number;

/** Wer zuerst wählt, hat es leichter. Welche Reihenfolge am besten aufgeht, zeigt erst der Versuch. */
const ORDERS: readonly Order[] = [
  (a, b) => weightOf(b) - weightOf(a),
  (a, b) => cellsOf(b) - cellsOf(a) || weightOf(b) - weightOf(a),
  (a, b) => breakYears(b) - breakYears(a) || weightOf(b) - weightOf(a),
];
/** Eine Fläche darf sich teilen, aber nicht in Krümel zerfallen. */
const SMALLEST_SHARE = 1 / 2;

/** Ist für dieses Jahr schon etwas geplant? Was vom Vorjahr noch steht, zählt nicht. */
export function isPlanned({ plantings }: Garden, year: number): boolean {
  return plantings.some(({ from }) => yearOf(from) === year);
}

/**
 * Derselbe Garten ein Jahr später: gleiche Pflanzen zur gleichen Zeit, aber jede dort, wo der Boden für sie
 * ausgeruht ist. Dafür darf sie auch in ein anderes Beet. In Töpfen ist die Erde frisch, dort bleibt alles.
 */
export function planNextYear(request: NextYearRequest): NextYearPlan {
  const { garden, year } = request;
  const next = year + 1;
  const staying = garden.plantings.filter(
    (planting) => plantById(planting.plantId).perennial && standsIn(planting, next),
  );
  const wanted = garden.plantings.filter(
    (planting) => yearOf(planting.from) === year && !staying.includes(planting),
  );
  const [first, ...others] = ORDERS.map((order) => placeAll([...wanted].sort(order), request));
  const best = others.reduce(
    (least, other) => (flawsOf(other) < flawsOf(least) ? other : least),
    first ?? { plantings: [], leftOut: [] },
  );
  return { year: next, staying, ...best };
}

/** Was fehlt, wiegt schwerer als alle ungünstigen Nachbarn zusammen. */
function flawsOf({ plantings, leftOut }: Attempt): number {
  const missing = leftOut.reduce((sum, { planting }) => sum + weightOf(planting), 0);
  return missing * (plantings.length + 1) + countUnhappy(plantings);
}

function placeAll(wanted: readonly Planting[], request: NextYearRequest): Attempt {
  const plantings: Planting[] = [];
  const leftOut: LeftOutPlanting[] = [];
  for (const planting of wanted) {
    const garden = { ...request.garden, plantings: [...request.garden.plantings, ...plantings] };
    const { placed, reason } = placeAgain(planting, { ...request, garden });
    plantings.push(...placed);
    const plant = plantById(planting.plantId);
    const count = placed.reduce(
      (sum, { area }) => sum - plantCount(plant, area),
      plantCount(plant, planting.area),
    );
    if (count > 0) leftOut.push({ planting, count, reason });
  }
  return { plantings, leftOut };
}

/** Was von einer Pflanzung untergekommen ist und warum der Rest nicht. */
interface Placed {
  readonly placed: readonly Planting[];
  readonly reason: string;
}

/** Am liebsten unverändert, sonst geteilt oder etwas später. */
function placeAgain(planting: Planting, request: NextYearRequest): Placed {
  const beds = bedsFor(planting, request.garden.beds);
  if (beds.length === 0) return { placed: [], reason: 'Das Beet gibt es nicht mehr.' };
  const later = oneYearLater(planting);
  const same = placeUnchanged(later, beds, request);
  return same ? { placed: [same], reason: '' } : placeInParts(later, beds, request);
}

function oneYearLater({ id, bedId, plantId, area, from, to }: Planting): Planting {
  return {
    id: `naechstes-${id}`,
    bedId,
    plantId,
    area,
    from: from + DAYS_PER_YEAR,
    to: to + DAYS_PER_YEAR,
  };
}

/** Gleiche Größe und gleiche Zeit, nur der Platz ist neu. */
function placeUnchanged(
  planting: Planting,
  [home, ...others]: readonly Bed[],
  { garden, today, region }: NextYearRequest,
): Planting | undefined {
  if (!home || planting.from < today) return undefined;
  const plant = plantById(planting.plantId);
  // Was im Gewächshaus früh losgeht, darf zum selben Termin nicht ins Freie. Und niemand zieht in den Schatten.
  const suits = (bed: Bed): boolean =>
    planting.from >= earliestStart(plant, yearOf(planting.from), { region, cover: bed.cover }) &&
    !lightProblem(garden, bed, plant);
  return findFixedSpot({ garden, beds: [home, ...others.filter(suits)], planting });
}

/** Verteilt die Pflanzung auf freie Stellen, bis nichts mehr fehlt oder nichts mehr passt. */
function placeInParts(
  planting: Planting,
  beds: readonly Bed[],
  { garden, today, region }: NextYearRequest,
): Placed {
  const plant = plantById(planting.plantId);
  const placed: Planting[] = [];
  let missing = cellsOf(planting);
  let reason = '';
  for (const bed of beds) {
    const smallest = Math.max(sideIn(bed, plant) ** 2, Math.ceil(cellsOf(planting) * SMALLEST_SHARE));
    while (missing >= smallest) {
      const spot = findSpot({
        garden: { ...garden, plantings: [...garden.plantings, ...placed] },
        bed,
        region,
        plant,
        from: Math.max(planting.from, today),
        minCells: smallest,
        maxCells: missing,
        prefersEarly: true,
        acceptsBadNeighbours: true,
      });
      if ('reason' in spot) {
        // Was im eigenen Beet dagegen spricht, sagt am meisten.
        reason ||= spot.reason;
        break;
      }
      placed.push({ ...spot, id: `${planting.id}-${placed.length}` });
      missing -= cellsOf(spot);
    }
  }
  return { placed, reason };
}

/** Das eigene Beet zuerst. Aus einem Topf zieht nichts um, und in einen Topf auch nichts hinein. */
function bedsFor({ bedId }: Planting, beds: readonly Bed[]): Bed[] {
  const home = beds.find(({ id }) => id === bedId);
  if (!home) return [];
  return home.kind === 'pot' ? [home] : [home, ...beds.filter((bed) => bed !== home && bed.kind !== 'pot')];
}

function cellsOf({ area }: Pick<Planting, 'area'>): number {
  return area.w * area.h;
}

/** Platz mal Zeit: Eine Tomate zählt mehr als ein paar Radieschen zwischendurch. */
function weightOf(planting: Planting): number {
  return cellsOf(planting) * (planting.to - planting.from);
}

function breakYears({ plantId }: Planting): number {
  return familyOf(plantById(plantId)).breakYears;
}
