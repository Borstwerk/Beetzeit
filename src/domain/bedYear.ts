import { FAMILIES } from './catalog';
import { seasonEvents, standsIn, type SeasonEvent } from './season';
import type { Bed, Garden, Planting } from './types';

/** Was in einem früheren Jahr im Beet stand. */
export interface SoilLayer {
  readonly year: number;
  readonly plantings: readonly Planting[];
}

/** Ein Beet in einem Gartenjahr: alles, was Ansichten zum Zeichnen brauchen. */
export interface BedYear {
  readonly bed: Bed;
  readonly year: number;
  /** Steht irgendwann in diesem Jahr im Beet. */
  readonly plantings: readonly Planting[];
  /** Alles, was je in diesem Beet stand oder geplant ist. */
  readonly allPlantings: readonly Planting[];
  readonly events: readonly SeasonEvent[];
  /** Vorjahre, die für die Fruchtfolge noch zählen, ältestes zuerst. */
  readonly soilLayers: readonly SoilLayer[];
}

/** Weiter zurück reicht keine Anbaupause. */
const REMEMBERED_YEARS = Math.max(...Object.values(FAMILIES).map((family) => family.breakYears));

export function bedYear(garden: Garden, bed: Bed, year: number): BedYear {
  const allPlantings = garden.plantings.filter((planting) => planting.bedId === bed.id);
  const plantings = allPlantings.filter((planting) => standsIn(planting, year));
  const soilLayers = Array.from({ length: REMEMBERED_YEARS }, (_, i) => year - REMEMBERED_YEARS + i)
    .map((past) => ({ year: past, plantings: allPlantings.filter((p) => standsIn(p, past)) }))
    .filter((layer) => layer.plantings.length > 0);
  return { bed, year, plantings, allPlantings, events: seasonEvents(plantings, year), soilLayers };
}
