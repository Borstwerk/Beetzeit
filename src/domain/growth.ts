import { DAYS_PER_YEAR, dayOf, gardenDay, lastDayOf, yearOf } from './calendar';
import { localDay, type Region } from './region';
import type { GardenDay, Plant, Planting } from './types';

/** `resting`: Die Pflanze lebt, hat aber gerade keine Blätter. */
type GrowthPhase = 'growing' | 'harvest' | 'fading' | 'resting';

export interface GrowthState {
  readonly phase: GrowthPhase;
  /** Anteil der Endgröße, 0 bis 1. */
  readonly size: number;
  /** Reife von Frucht, Blüte oder Wurzel, 0 bis 1. */
  readonly ripeness: number;
  /** Wie weit das Laub vergilbt ist, 0 bis 1. */
  readonly fading: number;
  /** Wie viel Laub da ist, 0 bis 1. Weniger als 1 nur bei Dauerkulturen, die im Winter ruhen. */
  readonly foliage: number;
}

const START_SIZE = { sown: 0.03, plantedOut: 0.22, perennial: 0.55 } as const;
/** Voll ausgewachsen kurz vor der ersten Ernte. */
const FULL_SIZE_AT = 0.9;
const RIPENING_STARTS_AT = 0.55;
const FADING_DAYS = 16;

/** Dauerkulturen treiben um diese Zeit wieder aus. */
const SPRING = dayOf(10, 3);
const LEAF_FALL = dayOf(22, 10);
const LEAF_FALL_DAYS = 30;
const LEAFING_DAYS = 40;
const YELLOWING_DAYS = 12;
const PERENNIAL_RIPENING_DAYS = 30;

/** Zustand einer Pflanzung an einem Tag – oder `undefined`, wenn sie dann nicht im Beet steht. */
export function growthAt(
  plant: Plant,
  planting: Planting,
  day: GardenDay,
  region: Region,
): GrowthState | undefined {
  if (day < planting.from || day > planting.to) return undefined;
  return plant.perennial ? perennialGrowth(plant, planting, day, region) : annualGrowth(plant, planting, day);
}

/** Erster Erntetag im Jahr von `year` – oder `undefined`, wenn dann nichts zu ernten ist. */
export function firstHarvestDay(
  plant: Plant,
  planting: Planting,
  year: number,
  region: Region,
): GardenDay | undefined {
  const day = plant.perennial
    ? perennialHarvest(plant, year, region).start
    : planting.from + plant.growth.daysToHarvest;
  const isMature = !plant.perennial || canRipen(plant, planting, day);
  return isMature && day <= planting.to && yearOf(day) === year ? day : undefined;
}

/** Bis wann es im Jahr von `year` etwas zu ernten gibt. Einjähriges trägt höchstens, bis es abgeräumt wird. */
export function lastHarvestDay(plant: Plant, planting: Planting, year: number, region: Region): GardenDay {
  return plant.perennial ? Math.min(planting.to, perennialHarvest(plant, year, region).end) : planting.to;
}

/** Einjährige wachsen ab dem Tag, an dem sie ins Beet kommen. */
function annualGrowth(plant: Plant, planting: Planting, day: GardenDay): GrowthState {
  const progress = (day - planting.from) / plant.growth.daysToHarvest;
  const isHarvestable = progress >= 1;
  const fading = isHarvestable ? smoothstep(planting.to - FADING_DAYS, planting.to, day) : 0;
  const start = plant.calendar.plantOut ? START_SIZE.plantedOut : START_SIZE.sown;
  const ripePhase = fading > 0.5 ? 'fading' : 'harvest';
  return {
    phase: isHarvestable ? ripePhase : 'growing',
    size: start + (1 - start) * smoothstep(0, FULL_SIZE_AT, progress),
    ripeness: smoothstep(RIPENING_STARTS_AT, 1, progress),
    fading,
    foliage: 1,
  };
}

/** Dauerkulturen richten sich nach dem Kalender, nicht nach dem Pflanztag. */
function perennialGrowth(plant: Plant, planting: Planting, day: GardenDay, region: Region): GrowthState {
  const year = yearOf(day);
  const { start, end } = perennialHarvest(plant, year, region);
  const canBear = canRipen(plant, planting, start);
  const ripening = smoothstep(start - PERENNIAL_RIPENING_DAYS, start, day);
  const afterwards = smoothstep(end, end + FADING_DAYS, day);
  const spring = gardenDay(year, localDay(region, SPRING));
  const leafFall = gardenDay(
    year,
    localDay(region, plant.leavesUntil === undefined ? LEAF_FALL : lastDayOf(plant.leavesUntil)),
  );
  const growth =
    smoothstep(spring, start, day) * (1 - smoothstep(leafFall, gardenDay(year, DAYS_PER_YEAR), day));
  const { foliage, fading } = plant.evergreen ? EVERGREEN : leavesAt(day, spring, leafFall);
  // Holz bleibt stehen, nur Stauden wachsen jedes Jahr neu.
  const isWoody = plant.growth.form === 'shrub';
  const isHarvestTime = canBear && day >= start && day <= end;
  const usualPhase = foliage < 0.5 ? 'resting' : 'growing';
  return {
    phase: isHarvestTime ? 'harvest' : usualPhase,
    size: isWoody ? 1 : START_SIZE.perennial + (1 - START_SIZE.perennial) * growth,
    ripeness: canBear ? ripening * (1 - afterwards) : 0,
    fading,
    foliage,
  };
}

const EVERGREEN = { foliage: 1, fading: 0 } as const;

/** Das Laub wird im Herbst gelb und fällt, im Frühling kommt neues. */
function leavesAt(
  day: GardenDay,
  spring: GardenDay,
  leafFall: GardenDay,
): Pick<GrowthState, 'foliage' | 'fading'> {
  return {
    foliage:
      smoothstep(spring, spring + LEAFING_DAYS, day) *
      (1 - smoothstep(leafFall, leafFall + LEAF_FALL_DAYS, day)),
    fading:
      day < spring
        ? 1 - smoothstep(spring - YELLOWING_DAYS, spring, day)
        : smoothstep(leafFall - YELLOWING_DAYS, leafFall + YELLOWING_DAYS, day),
  };
}

/** Frisch gesetzte Dauerkulturen tragen erst, wenn sie angewachsen sind. Manche brauchen dafür Jahre. */
function canRipen(plant: Plant, planting: Planting, harvestStart: GardenDay): boolean {
  const isRooted = planting.from <= harvestStart - PERENNIAL_RIPENING_DAYS;
  return isRooted && yearOf(harvestStart) >= yearOf(planting.from) + (plant.yearsToHarvest ?? 0);
}

/** Erntezeit laut Kalender: ab Mitte des ersten bis Ende des letzten Monats, verschoben wie die Natur vor Ort. */
function perennialHarvest(plant: Plant, year: number, region: Region): { start: GardenDay; end: GardenDay } {
  const [from, to] = plant.calendar.harvest ?? [6, 8];
  return {
    start: gardenDay(year, localDay(region, dayOf(15, from))),
    end: gardenDay(year, localDay(region, lastDayOf(to))),
  };
}

/** Läuft zwischen zwei Werten sanft von 0 nach 1. */
export function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
