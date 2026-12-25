import { plantById } from './catalog';
import { sideOf } from './garden';
import { findSpot } from './placement';
import type { Region } from './region';
import type { Bed, Garden, GardenDay, Plant, Planting } from './types';

export interface PlanRequest {
  readonly garden: Garden;
  readonly bed: Bed;
  readonly region: Region;
  /** Geplant wird ab diesem Tag bis zum Ende seines Jahres. */
  readonly from: GardenDay;
  readonly wishes: readonly string[];
  /** Lücken mit schnellen Vor- und Nachkulturen füllen. */
  readonly fillGaps: boolean;
}

export interface Plan {
  readonly wanted: readonly Planting[];
  readonly fillers: readonly Planting[];
  readonly leftOut: readonly LeftOut[];
}

/** Ein Wunsch, für den sich kein Platz fand. */
export interface LeftOut {
  readonly plant: Plant;
  readonly reason: string;
}

/** Eine Pflanze und wie viel Fläche sie bekommen soll, in Rasterfeldern. */
interface Crop {
  readonly plant: Plant;
  readonly patchCells: number;
  /** Ab dieser Fläche ist es genug. */
  readonly enoughCells: number;
  readonly isWish: boolean;
}

/** Schnelle Kulturen für Frühjahr und Herbst, dazu Gründüngung für alles, was sonst leer bliebe. */
export const GAP_FILLERS = [
  'spinat',
  'radieschen',
  'pfluecksalat',
  'feldsalat',
  'winterportulak',
  'phacelia',
];

const MAX_PATCH_CELLS = 24;
const MAX_HERB_CELLS = 2;
const MIN_FILLER_CELLS = 2;
/** So viele Plätze soll ein Wunsch etwa bekommen, wenn sich alle das Beet teilen. */
const PATCHES_PER_WISH = 3;
/** Braucht eine einzige Pflanze mehr als so viele Anteile, kommen erst die anderen Wünsche dran. */
const OVERSIZED_SHARES = 3;

/** Was schnell reift und bald gegessen werden will, kommt in Sätzen mit Abstand ins Beet. */
const BATCH_INTERVAL_DAYS = 21;
const BATCH_MAX_DAYS_TO_HARVEST = 65;
const BATCH_MAX_HARVEST_DAYS = 35;

/** Belegt die freien Flächen eines Beets für ein Jahr. Was schon eingetragen ist, bleibt stehen. */
export function planBed(request: PlanRequest): Plan {
  const { garden, bed, wishes, fillGaps } = request;
  const wanted = fillInTurn(request, wishedCrops(bed, wishes.map(plantById)));
  const withWishes = { ...garden, plantings: [...garden.plantings, ...wanted.plantings] };
  const fillers = fillGaps
    ? fillInTurn({ ...request, garden: withWishes }, fillerCrops(bed, wishes)).plantings
    : [];
  return { wanted: wanted.plantings, fillers, leftOut: wanted.leftOut };
}

/** Zuerst kommt, was am längsten steht und am meisten Platz braucht. Kleines passt später dazwischen. */
function wishedCrops(bed: Bed, wishes: readonly Plant[]): Crop[] {
  const share = (bed.cols * bed.rows) / wishes.length;
  const patchCells = clampPatch(share / PATCHES_PER_WISH);
  const isOversized = (plant: Plant): boolean => sideOf(plant) ** 2 > share * OVERSIZED_SHARES;
  return [...wishes]
    .sort(
      (a, b) =>
        Number(isOversized(a)) - Number(isOversized(b)) ||
        Number(isPerennial(b)) - Number(isPerennial(a)) ||
        sideOf(b) - sideOf(a) ||
        totalDays(b) - totalDays(a),
    )
    .map((plant) => ({
      plant,
      patchCells: isSeasoning(plant) ? Math.min(patchCells, MAX_HERB_CELLS) : patchCells,
      // Einjährige räumen den Platz wieder, deshalb dürfen sie mehr als ihren Anteil belegen.
      enoughCells: isSeasoning(plant) ? 1 : isPerennial(plant) ? share : share * 2,
      isWish: true,
    }));
}

function fillerCrops(bed: Bed, wishes: readonly string[]): Crop[] {
  return GAP_FILLERS.filter((id) => !wishes.includes(id)).map((id) => ({
    plant: plantById(id),
    patchCells: Math.max(MIN_FILLER_CELLS, clampPatch((bed.cols * bed.rows) / GAP_FILLERS.length)),
    enoughCells: Infinity,
    isWish: false,
  }));
}

function clampPatch(cells: number): number {
  return Math.min(MAX_PATCH_CELLS, Math.max(1, Math.round(cells)));
}

function totalDays({ growth }: Plant): number {
  return growth.daysToHarvest + growth.harvestDays;
}

function isPerennial(plant: Plant): boolean {
  return plant.perennial === true;
}

/** Von Kräutern und Blumen genügt ein Platz. */
function isSeasoning({ category }: Plant): boolean {
  return category === 'herb' || category === 'companion';
}

function growsInBatches({ category, growth }: Plant): boolean {
  return (
    category === 'vegetable' &&
    growth.daysToHarvest <= BATCH_MAX_DAYS_TO_HARVEST &&
    growth.harvestDays <= BATCH_MAX_HARVEST_DAYS
  );
}

/** Reihum bekommt immer die Pflanze mit der bisher kleinsten Fläche den nächsten Platz, bis nichts mehr passt. */
function fillInTurn(
  { garden, bed, region, from }: Omit<PlanRequest, 'wishes' | 'fillGaps'>,
  crops: readonly Crop[],
): { readonly plantings: readonly Planting[]; readonly leftOut: readonly LeftOut[] } {
  const plantings: Planting[] = [];
  const leftOut: LeftOut[] = [];
  let queue = crops.map((crop) => ({ crop, cells: 0, notBefore: from }));

  for (let turn = queue[0]; turn; turn = nextTurn(queue)) {
    const { plant, patchCells, enoughCells, isWish } = turn.crop;
    const isFirst = turn.cells === 0;
    const spot = findSpot({
      garden: { ...garden, plantings: [...garden.plantings, ...plantings] },
      bed,
      region,
      plant,
      from: turn.notBefore,
      minCells: smallestPatch(turn.crop, isFirst),
      maxCells: patchCells,
      prefersEarly: growsInBatches(plant),
      // Ein Wunsch soll nicht an seinen Nachbarn scheitern. Mehr als ein Platz muss es dann aber nicht sein.
      acceptsBadNeighbours: isWish && isFirst,
    });
    if ('reason' in spot) {
      if (isFirst) leftOut.push({ plant, reason: spot.reason });
    } else {
      plantings.push({ id: `plan-${garden.plantings.length + plantings.length}`, ...spot });
      turn.cells += spot.area.w * spot.area.h;
      if (growsInBatches(plant)) turn.notBefore = spot.from + BATCH_INTERVAL_DAYS;
    }
    const isDone = 'reason' in spot || turn.cells >= enoughCells;
    if (isDone) queue = queue.filter((other) => other !== turn);
  }
  return { plantings, leftOut };
}

function nextTurn<T extends { readonly cells: number }>(queue: readonly T[]): T | undefined {
  return queue.reduce<T | undefined>(
    (least, other) => (least && least.cells <= other.cells ? least : other),
    undefined,
  );
}

/** Der erste Platz darf winzig sein, damit der Wunsch erfüllt ist. Danach lohnen sich Reste nicht mehr. */
function smallestPatch({ patchCells, isWish }: Crop, isFirst: boolean): number {
  if (!isWish) return MIN_FILLER_CELLS;
  return isFirst ? 1 : Math.ceil(patchCells / 2);
}
