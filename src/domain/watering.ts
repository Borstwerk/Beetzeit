import { soilCells } from './bedShape';
import { toDate } from './calendar';
import { kindOf, plantById } from './catalog';
import { FRUGAL, THIRSTY } from './catalog/waterNeeds';
import { CELL_CM } from './garden';
import { standsOn } from './season';
import type { Bed, GardenDay, Plant, Planting } from './types';

/** Wie oft es sich lohnt zu gießen, hängt vor allem davon ab, wie viel verdunstet. */
export type WateringSeason = 'winter' | 'mild' | 'summer';

/** Ins Gewächshaus kommt kein Regen, und im Topf ist wenig Erde. */
export type Ground = 'bed' | 'greenhouse' | 'pot';

export interface WateringPlan {
  readonly season: WateringSeason;
  /** Wasser für einmal Gießen, wenn die Erde trocken ist. */
  readonly litres: number;
  /** Bei leerem Beet gilt die Menge für das ganze Beet. */
  readonly isPlanted: boolean;
  readonly thirsty: readonly Plant[];
  readonly frugal: readonly Plant[];
}

/** So viel braucht es, damit das Wasser 15 cm tief bis zu den Wurzeln kommt. */
export const LITRES_PER_SQUARE_METRE = 15;
const CELLS_PER_SQUARE_METRE = (100 / CELL_CM) ** 2;
const SUMMER = [6, 7, 8];
const WINTER = [11, 12, 1, 2];

export function wateringPlan(bed: Bed, plantings: readonly Planting[], day: GardenDay): WateringPlan {
  const present = plantings.filter((planting) => planting.bedId === bed.id && standsOn(planting, day));
  const plants = [...new Set(present.map(({ plantId }) => plantId))].map(plantById);
  const plantedCells = present.reduce((sum, { area }) => sum + area.w * area.h, 0);
  const cells = plantedCells || soilCells(bed).length;
  return {
    season: seasonOf(day),
    litres: Math.max(1, Math.round((cells / CELLS_PER_SQUARE_METRE) * LITRES_PER_SQUARE_METRE)),
    isPlanted: plantedCells > 0,
    thirsty: plants.filter((plant) => THIRSTY.includes(kindOf(plant))),
    frugal: plants.filter((plant) => FRUGAL.includes(kindOf(plant))),
  };
}

export function groundOf({ kind, cover }: Pick<Bed, 'kind' | 'cover'>): Ground {
  if (kind === 'pot') return 'pot';
  return cover === 'greenhouse' ? 'greenhouse' : 'bed';
}

function seasonOf(day: GardenDay): WateringSeason {
  const { month } = toDate(day);
  if (SUMMER.includes(month)) return 'summer';
  return WINTER.includes(month) ? 'winter' : 'mild';
}
