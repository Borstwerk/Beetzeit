import { dayOf } from './calendar';
import type { DayOfYear, Plant, Planting } from './types';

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
export function growthAt(plant: Plant, planting: Planting, day: DayOfYear): GrowthState | undefined {
  if (day < planting.from || day > planting.to) return undefined;
  return plant.perennial ? perennialGrowth(plant, day) : annualGrowth(plant, planting, day);
}

/** Erster Erntetag – oder `undefined`, wenn die Pflanze vorher das Beet verlässt. */
export function firstHarvestDay(plant: Plant, planting: Planting): DayOfYear | undefined {
  const day = plant.perennial ? perennialHarvest(plant).start : planting.from + plant.growth.daysToHarvest;
  return day <= planting.to ? day : undefined;
}

/** Einjährige wachsen ab dem Tag, an dem sie ins Beet kommen. */
function annualGrowth(plant: Plant, planting: Planting, day: DayOfYear): GrowthState {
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
function perennialGrowth(plant: Plant, day: DayOfYear): GrowthState {
  const { start, end } = perennialHarvest(plant);
  const ripening = smoothstep(start - PERENNIAL_RIPENING_DAYS, start, day);
  const afterwards = smoothstep(end, end + FADING_DAYS, day);
  return {
    phase: day >= start && day <= end ? 'harvest' : 'growing',
    size: START_SIZE.perennial + (1 - START_SIZE.perennial) * smoothstep(SPRING, start, day),
    ripeness: ripening * (1 - afterwards),
    fading: 0,
  };
}

/** Erntezeit laut Kalender: ab Mitte des ersten bis Ende des letzten Monats. */
function perennialHarvest(plant: Plant): { start: DayOfYear; end: DayOfYear } {
  const [from, to] = plant.calendar.harvest ?? [6, 8];
  return { start: dayOf(15, from), end: dayOf(28, to) };
}

function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
