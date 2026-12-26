import { soilCells } from './bedShape';
import { plantById } from './catalog';
import { sideIn } from './garden';
import { countUnhappy } from './neighbours';
import { findSpot } from './placement';
import type { Region } from './region';
import type { Period } from './schedule';
import type { Bed, Garden, GardenDay, Plant, Planting } from './types';

export interface PlanRequest {
  readonly garden: Garden;
  readonly bed: Bed;
  readonly region: Region;
  /** Geplant wird ab diesem Tag bis zum Ende seines Jahres. */
  readonly from: GardenDay;
  readonly wishes: readonly string[];
  /** Dann soll die Ernte der Wünsche beginnen. Lücken davor und danach dürfen trotzdem gefüllt werden. */
  readonly harvest?: Period | undefined;
  /** Lücken mit schnellen Vor- und Nachkulturen füllen. */
  readonly fillGaps: boolean;
}

export interface Plan {
  readonly wanted: readonly Planting[];
  readonly fillers: readonly Planting[];
  readonly leftOut: readonly LeftOut[];
}

/** Ein Wunsch, für den sich kein Platz fand. */
interface LeftOut {
  readonly plant: Plant;
  readonly reason: string;
}

interface Placed {
  readonly plantings: readonly Planting[];
  readonly leftOut: readonly LeftOut[];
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
const GAP_FILLERS = ['spinat', 'radieschen', 'pfluecksalat', 'feldsalat', 'winterportulak', 'phacelia'];

const MAX_PATCH_CELLS = 24;
const MAX_HERB_CELLS = 2;
const MIN_FILLER_CELLS = 2;
/** Was in Sätzen kommt, bekommt etwa so viele Plätze. */
const PATCHES_PER_BATCH_CROP = 3;
/** Auf so viele Plätze wird alles andere verteilt. Zusammen ist schöner, verteilt passt manchmal besser. */
const PATCHES_PER_CROP = [1, 2, 3];
/** Braucht eine einzige Pflanze mehr als so viele Anteile, kommen erst die anderen Wünsche dran. */
const OVERSIZED_SHARES = 3;

/** Was schnell reift und bald gegessen werden will, kommt in Sätzen mit Abstand ins Beet. */
const BATCH_INTERVAL_DAYS = 21;
const BATCH_MAX_DAYS_TO_HARVEST = 65;
const BATCH_MAX_HARVEST_DAYS = 35;

/** Belegt die freien Flächen eines Beets für ein Jahr. Was schon eingetragen ist, bleibt stehen. */
export function planBed(request: PlanRequest): Plan {
  const { garden, bed, wishes, fillGaps } = request;
  const wanted = placeWishes(request);
  const withWishes = { ...garden, plantings: [...garden.plantings, ...wanted.plantings] };
  const fillers = fillGaps
    ? fillInTurn({ ...request, garden: withWishes, harvest: undefined }, fillerCrops(bed, wishes)).plantings
    : [];
  return { wanted: wanted.plantings, fillers, leftOut: wanted.leftOut };
}

/** Nimmt die ruhigste Aufteilung, bei der alles unterkommt und sich verträgt, sonst die mit den wenigsten Mängeln. */
function placeWishes(request: PlanRequest): Placed {
  const plants = request.wishes.map(plantById);
  let best: { readonly placed: Placed; readonly flaws: number } | undefined;
  for (const patches of PATCHES_PER_CROP) {
    const placed = fillInTurn(request, wishedCrops(request.bed, plants, patches));
    const flaws = countFlaws(placed);
    if (flaws === 0) return placed;
    if (!best || flaws < best.flaws) best = { placed, flaws };
  }
  return best?.placed ?? { plantings: [], leftOut: [] };
}

/** Ein Wunsch, der fehlt, wiegt schwerer als alle ungünstigen Nachbarn zusammen. */
function countFlaws({ plantings, leftOut }: Placed): number {
  return leftOut.length * (plantings.length + 1) + countUnhappy(plantings);
}

/** Zuerst kommt, was am längsten steht und am meisten Platz braucht. Kleines passt später dazwischen. */
function wishedCrops(bed: Bed, wishes: readonly Plant[], patches: number): Crop[] {
  const share = soilCells(bed).length / wishes.length;
  const isOversized = (plant: Plant): boolean => sideIn(bed, plant) ** 2 > share * OVERSIZED_SHARES;
  return [...wishes]
    .sort(
      (a, b) =>
        Number(isOversized(a)) - Number(isOversized(b)) ||
        Number(isPerennial(b)) - Number(isPerennial(a)) ||
        sideIn(bed, b) - sideIn(bed, a) ||
        totalDays(b) - totalDays(a),
    )
    .map((plant) => ({
      plant,
      patchCells: wishedPatch(plant, share, patches),
      enoughCells: enoughFor(plant, share),
      isWish: true,
    }));
}

function enoughFor(plant: Plant, share: number): number {
  if (isSeasoning(plant)) return 1;
  // Einjährige räumen den Platz wieder, deshalb dürfen sie mehr als ihren Anteil belegen.
  return isPerennial(plant) ? share : share * 2;
}

function wishedPatch(plant: Plant, share: number, patches: number): number {
  if (isPerennial(plant) && !isSeasoning(plant)) return clampPatch(share);
  const cells = clampPatch(share / (growsInBatches(plant) ? PATCHES_PER_BATCH_CROP : patches));
  return isSeasoning(plant) ? Math.min(cells, MAX_HERB_CELLS) : cells;
}

function fillerCrops(bed: Bed, wishes: readonly string[]): Crop[] {
  return GAP_FILLERS.filter((id) => !wishes.includes(id)).map((id) => ({
    plant: plantById(id),
    patchCells: Math.max(MIN_FILLER_CELLS, clampPatch(soilCells(bed).length / GAP_FILLERS.length)),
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
  { garden, bed, region, from, harvest }: Omit<PlanRequest, 'wishes' | 'fillGaps'>,
  crops: readonly Crop[],
): Placed {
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
      harvest,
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
