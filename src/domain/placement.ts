import { overlaps } from './area';
import { isSoil } from './bedShape';
import { gardenDay, lastDayOf, yearOf } from './calendar';
import { familyOf, plantById } from './catalog';
import { fitsInBed, occupantsOf, plantingProblem, sideIn, tooSmallText } from './garden';
import { hasUnequalNeighbour, hungryBefore } from './hunger';
import { growTogether, neighboursOf } from './neighbours';
import { isStone, stoneProblem } from './plantingStones';
import type { Region } from './region';
import { soilIssues } from './rotation';
import { freeGaps, schedulePlant, type Period } from './schedule';
import { lightProblem } from './shade';
import { depthProblem } from './soilDepth';
import type { Area, Bed, Garden, GardenDay, Plant, Planting } from './types';

interface SpotRequest {
  readonly garden: Garden;
  readonly bed: Bed;
  readonly region: Region;
  readonly plant: Plant;
  /** Gesucht wird ab diesem Tag bis zum Ende seines Jahres. */
  readonly from: GardenDay;
  /** Dann soll die Ernte beginnen. */
  readonly harvest?: Period | undefined;
  readonly minCells: number;
  readonly maxCells: number;
  /** Für Kulturen in Sätzen: lieber der frühe als der schönere Platz. */
  readonly prefersEarly: boolean;
  readonly acceptsBadNeighbours: boolean;
}

type Spot = Omit<Planting, 'id'>;

interface Candidate {
  readonly spot: Spot;
  readonly score: number;
  readonly hasBadNeighbour: boolean;
}

const WEIGHT = {
  goodNeighbour: 2,
  badNeighbour: -6,
  sameFamily: -2,
  /** Im Vorjahr stand hier schon etwas ebenso Hungriges. */
  hungryAgain: -6,
  /** Hungriges neben Genügsamem lässt sich schlecht düngen. */
  unequalHunger: -1,
  sunlight: 2,
  snug: 2,
  reusedSoil: 1,
  sameBed: 3,
  /** Je Monat, den es früher losgeht. */
  early: 2,
  /** Wenn die Ernte ganz wegfiele. Halbe Erntezeit zählt halb. */
  shortHarvest: -8,
  /** Kräuter und Blumen gehören in die Pflanzsteine, Gemüse lieber daneben. */
  matchingStone: 3,
} as const;
/** Ab dieser Höhe wirft eine Pflanze spürbar Schatten auf ihre Nachbarn. */
const TALL_CM = 100;
const DRAFT_ID = 'entwurf';
const DAYS_PER_MONTH = 30;
const TOO_LATE = 'Dafür ist es in diesem Jahr zu spät.';
const CROWDED = 'Neben den anderen Pflanzen ist nicht genug Platz oder Zeit.';
const LAST_DAY = lastDayOf(12);

/** Sucht den besten freien Platz samt Zeitraum, lieber groß als klein – oder nennt den Grund, warum es keinen gibt. */
export function findSpot(wanted: SpotRequest): Spot | { readonly reason: string } {
  const { bed, plant, minCells, maxCells, acceptsBadNeighbours } = wanted;
  const request = { ...wanted, garden: onlyBed(wanted.garden, bed) };
  const tooShallow = depthProblem(bed, plant);
  if (tooShallow) return { reason: tooShallow };
  const tooDark = lightProblem(wanted.garden, bed, plant);
  if (tooDark) return { reason: tooDark };
  const sizes = patches(bed, plant, minCells, maxCells);
  if (sizes.length === 0) return { reason: tooSmallText(bed) };

  let fallback: Candidate | undefined;
  let reason = CROWDED;
  for (const areas of sizes) {
    const { candidates, obstacle } = candidatesFor(request, areas);
    reason = obstacle ?? reason;
    const friendly = bestOf(candidates.filter(({ hasBadNeighbour }) => !hasBadNeighbour));
    if (friendly) return friendly.spot;
    fallback ??= bestOf(candidates);
  }
  if (!fallback) return { reason };
  return acceptsBadNeighbours
    ? fallback.spot
    : { reason: 'Frei ist nur noch Platz neben ungünstigen Nachbarn.' };
}

interface FixedSpotRequest {
  readonly garden: Garden;
  /** Kommen infrage. Liegt der Platz im ersten, ist das ein kleiner Vorteil. */
  readonly beds: readonly Bed[];
  /** Art, Größe und Zeitraum stehen fest, gesucht ist nur der Platz. */
  readonly planting: Planting;
}

/** Sucht für eine fertige Pflanzung den besten Platz, auch quer gedreht. Schlechte Nachbarn nur zur Not. */
export function findFixedSpot({ garden, beds, planting }: FixedSpotRequest): Planting | undefined {
  const { w, h } = planting.area;
  const sizes = w === h ? [[w, h] as const] : [[w, h] as const, [h, w] as const];
  const candidates = beds
    .filter((bed) => !depthProblem(bed, plantById(planting.plantId)))
    .flatMap((bed, index) => {
      const inBed = onlyBed(garden, bed);
      return sizes
        .flatMap(([width, height]) => positions(bed, plantById(planting.plantId), width, height))
        .map((area) => ({ ...planting, bedId: bed.id, area }))
        .filter((spot) => !plantingProblem(inBed, spot) && !soilProblem(spot, bed, inBed.plantings))
        .map((spot) => rate(spot, bed, inBed.plantings))
        .map((rated) => ({ ...rated, score: rated.score + (index === 0 ? WEIGHT.sameBed : 0) }));
    });
  const best = bestOf(candidates.filter(({ hasBadNeighbour }) => !hasBadNeighbour)) ?? bestOf(candidates);
  return best && { ...planting, ...best.spot };
}

/** Andere Beete spielen bei der Platzsuche keine Rolle. Ohne sie geht es bei großen Gärten viel schneller. */
function onlyBed(garden: Garden, bed: Bed): Garden {
  return { beds: [bed], plantings: garden.plantings.filter(({ bedId }) => bedId === bed.id) };
}

/** Alle Rechtecke aus ganzen Pflanzen, die ins Beet passen, nach Größe gebündelt, die größten zuerst. */
function patches(bed: Bed, plant: Plant, minCells: number, maxCells: number): Area[][] {
  const side = sideIn(bed, plant);
  const bySize = new Map<number, Area[]>();
  // Eine große Pflanze braucht ihren Platz, auch wenn er über den Anteil hinausgeht.
  const largest = Math.max(maxCells, side * side);
  for (let w = side; w <= bed.cols; w += side) {
    for (let h = side; h <= bed.rows; h += side) {
      const cells = w * h;
      if (cells < minCells || cells > largest) continue;
      const areas = positions(bed, plant, w, h);
      if (areas.length > 0) bySize.set(cells, [...(bySize.get(cells) ?? []), ...areas]);
    }
  }
  return [...bySize.entries()].sort(([a], [b]) => b - a).map(([, areas]) => areas);
}

/** Alle erlaubten Plätze auf diesen Flächen. `obstacle` nennt, woran es sonst gescheitert ist. */
function candidatesFor(
  { garden, bed, region, plant, from, harvest, prefersEarly }: SpotRequest,
  areas: readonly Area[],
): { candidates: Candidate[]; obstacle: string | undefined } {
  const until = gardenDay(yearOf(from), LAST_DAY);
  const candidates: Candidate[] = [];
  let soilObstacle: string | undefined;
  let timeObstacle: string | undefined;
  for (const area of areas) {
    for (const gap of freeGaps(occupantsOf(garden, bed.id, area), { from, to: until })) {
      const schedule = schedulePlant(plant, gap.from, gap, { region, cover: bed.cover, harvest });
      if ('reason' in schedule) {
        // Ist die Fläche das ganze Jahr frei, liegt es an der Jahreszeit und nicht an den anderen Pflanzen.
        if (gap.from === from && gap.to === Infinity) timeObstacle = harvest ? schedule.reason : TOO_LATE;
        continue;
      }
      const spot = { bedId: bed.id, plantId: plant.id, area, ...schedule.period };
      const tiredSoil = soilProblem(spot, bed, garden.plantings);
      if (tiredSoil) soilObstacle ??= tiredSoil;
      else {
        const { hasBadNeighbour, score } = rate(spot, bed, garden.plantings);
        const early = prefersEarly ? (WEIGHT.early * (from - spot.from)) / DAYS_PER_MONTH : 0;
        candidates.push({ spot, hasBadNeighbour, score: score + early });
      }
    }
  }
  return { candidates, obstacle: soilObstacle ?? timeObstacle };
}

function positions(bed: Bed, plant: Plant, w: number, h: number): Area[] {
  return Array.from({ length: bed.cols * bed.rows }, (_, i) => ({
    x: i % bed.cols,
    y: Math.floor(i / bed.cols),
    w,
    h,
  })).filter((area) => fitsInBed(bed, area) && !stoneProblem(bed, plant, area));
}

/** Fruchtfolge der Vorjahre, dazu im selben Jahr: keine Familie zweimal nacheinander auf derselben Stelle. */
function soilProblem(spot: Spot, bed: Bed, all: readonly Planting[]): string | undefined {
  const [issue] = soilIssues(bed, { id: DRAFT_ID, ...spot }, all);
  if (issue) return issue.text;
  const family = familyOf(plantById(spot.plantId));
  const sameYear = all.find(
    (other) =>
      other.bedId === spot.bedId &&
      yearOf(other.from) === yearOf(spot.from) &&
      familyOf(plantById(other.plantId)) === family &&
      family.breakYears > 0 &&
      overlaps(other.area, spot.area),
  );
  return sameYear && `Frei ist nur Platz, an dem in diesem Jahr schon etwas aus der ${family.name} steht.`;
}

function rate(spot: Spot, bed: Bed, all: readonly Planting[]): Candidate {
  const neighbours = new Map(
    neighboursOf({ id: DRAFT_ID, ...spot }, all).map(({ planting, relation }) => [
      planting.plantId,
      relation.kind,
    ]),
  );
  const kinds = [...neighbours.values()];
  const count = (kind: (typeof kinds)[number]): number => kinds.filter((other) => other === kind).length;
  const inBed = all.filter((other) => other.bedId === spot.bedId);
  const score =
    WEIGHT.goodNeighbour * count('good') +
    WEIGHT.badNeighbour * count('bad') +
    WEIGHT.sameFamily * count('sameFamily') +
    (hungryBefore(bed, spot, inBed) ? WEIGHT.hungryAgain : 0) +
    (hasUnequalNeighbour(spot, inBed) ? WEIGHT.unequalHunger : 0) +
    WEIGHT.sunlight * sunlight(spot, bed) +
    WEIGHT.snug * snugness(spot, bed, inBed) +
    WEIGHT.shortHarvest * missedHarvest(spot) +
    WEIGHT.matchingStone * stoneMatch(spot, bed) +
    (sharesSoilThisYear(spot, inBed) ? WEIGHT.reusedSoil : 0);
  return { spot, score, hasBadNeighbour: count('bad') > 0 };
}

/**
 * Hohes gehört nach Norden, Niedriges nach Süden. 1 ist ideal, 0 der ungünstigste Rand. Gemessen wird, wie viel
 * Erde in denselben Spalten nördlich liegt, denn nur dorthin fällt der Schatten.
 */
function sunlight({ plantId, area }: Spot, bed: Bed): number {
  const middle = area.y + area.h / 2;
  let [north, total] = [0, 0];
  for (let x = area.x; x < area.x + area.w; x++) {
    for (let y = 0; y < bed.rows; y++) {
      if (!isSoil(bed, x, y)) continue;
      total++;
      north += Math.min(1, Math.max(0, middle - y));
    }
  }
  const south = north / total;
  return plantById(plantId).growth.heightCm >= TALL_CM ? 1 - south : south;
}

/** 1, wenn die Pflanze dort steht, wo sie neben Pflanzsteinen hingehört. Ohne Steine ist das überall gleich. */
function stoneMatch({ plantId, area }: Spot, bed: Bed): number {
  const { category } = plantById(plantId);
  const belongsInStone = category === 'herb' || category === 'companion';
  return Number(isStone(bed, area.x, area.y) === belongsInStone);
}

/** Anteil der üblichen Erntezeit, der verloren geht, weil danach schon etwas anderes geplant ist. */
function missedHarvest({ plantId, from, to }: Spot): number {
  const { growth, perennial } = plantById(plantId);
  if (perennial) return 0;
  return Math.max(0, 1 - (to - from - growth.daysToHarvest) / growth.harvestDays);
}

/** Anteil des Umrisses, der an den Beetrand, an Pflanzsteine oder an andere Pflanzen stößt. So bleiben keine Einzelfelder übrig. */
function snugness(spot: Spot, bed: Bed, others: readonly Planting[]): number {
  const { x, y, w, h } = spot.area;
  const occupied = others.filter((other) => growTogether(spot, other)).map((other) => other.area);
  const isInStone = isStone(bed, x, y);
  const isTaken = (cell: Area): boolean =>
    !fitsInBed(bed, cell) ||
    isStone(bed, cell.x, cell.y) !== isInStone ||
    occupied.some((area) => overlaps(area, cell));
  const cell = (cx: number, cy: number): Area => ({ x: cx, y: cy, w: 1, h: 1 });
  const outline = [
    ...Array.from({ length: w }, (_, i) => [cell(x + i, y - 1), cell(x + i, y + h)]).flat(),
    ...Array.from({ length: h }, (_, i) => [cell(x - 1, y + i), cell(x + w, y + i)]).flat(),
  ];
  return outline.filter(isTaken).length / outline.length;
}

function sharesSoilThisYear(spot: Spot, others: readonly Planting[]): boolean {
  return others.some((other) => yearOf(other.from) === yearOf(spot.from) && overlaps(other.area, spot.area));
}

function bestOf(candidates: readonly Candidate[]): Candidate | undefined {
  let best: Candidate | undefined;
  for (const candidate of candidates) if (!best || candidate.score > best.score) best = candidate;
  return best;
}
