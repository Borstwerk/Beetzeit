import { dayOf, gardenDay, lastDayOf, yearOf } from './calendar';
import { localDay, type Region } from './region';
import type { GardenDay, Plant, Planting } from './types';

export type GrowthPhase = 'growing' | 'harvest' | 'fading';

export interface GrowthState {
  readonly phase: GrowthPhase;
  /** Anteil der Endgröße, 0 bis 1. */
  readonly size: number;
  /** Reife von Frucht, Blüte oder Wurzel, 0 bis 1. */
  readonly ripeness: number;
  /** Wie weit das Laub vergilbt ist, 0 bis 1. */
  readonly fading: number;
}

const START_SIZE = { sown: 0.03, plantedOut: 0.22, perennial: 0.55 } as const;
/** Voll ausgewachsen kurz vor der ersten Ernte. */
const FULL_SIZE_AT = 0.9;
const RIPENING_STARTS_AT = 0.55;
const FADING_DAYS = 16;

/** Dauerkulturen treiben um diese Zeit wieder aus. */
const SPRING = dayOf(10, 3);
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
  const isMature = !plant.perennial || canRipen(planting, day);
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
  return {
    phase: !isHarvestable ? 'growing' : fading > 0.5 ? 'fading' : 'harvest',
    size: start + (1 - start) * smoothstep(0, FULL_SIZE_AT, progress),
    ripeness: smoothstep(RIPENING_STARTS_AT, 1, progress),
    fading,
  };
}

/** Dauerkulturen richten sich nach dem Kalender, nicht nach dem Pflanztag. */
function perennialGrowth(plant: Plant, planting: Planting, day: GardenDay, region: Region): GrowthState {
  const year = yearOf(day);
  const { start, end } = perennialHarvest(plant, year, region);
  const canBear = canRipen(planting, start);
  const ripening = smoothstep(start - PERENNIAL_RIPENING_DAYS, start, day);
  const afterwards = smoothstep(end, end + FADING_DAYS, day);
  const growth = smoothstep(gardenDay(year, localDay(region, SPRING)), start, day);
  return {
    phase: canBear && day >= start && day <= end ? 'harvest' : 'growing',
    size: START_SIZE.perennial + (1 - START_SIZE.perennial) * growth,
    ripeness: canBear ? ripening * (1 - afterwards) : 0,
    fading: 0,
  };
}

/** Frisch gesetzte Dauerkulturen tragen erst, wenn sie vor der Erntezeit angewachsen sind. */
function canRipen(planting: Planting, harvestStart: GardenDay): boolean {
  return planting.from <= harvestStart - PERENNIAL_RIPENING_DAYS;
}

/** Erntezeit laut Kalender: ab Mitte des ersten bis Ende des letzten Monats, verschoben wie die Natur vor Ort. */
function perennialHarvest(plant: Plant, year: number, region: Region): { start: GardenDay; end: GardenDay } {
  const [from, to] = plant.calendar.harvest ?? [6, 8];
  return {
    start: gardenDay(year, localDay(region, dayOf(15, from))),
    end: gardenDay(year, localDay(region, lastDayOf(to))),
  };
}

function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
