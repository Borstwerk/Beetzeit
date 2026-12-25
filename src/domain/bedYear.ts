import { FAMILIES } from './catalog';
import type { Region } from './region';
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
  readonly region: Region;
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

export function bedYear(garden: Garden, bed: Bed, year: number, region: Region): BedYear {
  const allPlantings = garden.plantings.filter((planting) => planting.bedId === bed.id);
  const plantings = allPlantings.filter((planting) => standsIn(planting, year));
  // Die Erde im Topf wird jedes Jahr erneuert, sie erinnert sich an nichts.
  const remembered = bed.kind === 'pot' ? 0 : REMEMBERED_YEARS;
  const soilLayers = Array.from({ length: remembered }, (_, i) => year - REMEMBERED_YEARS + i)
    .map((past) => ({ year: past, plantings: allPlantings.filter((p) => standsIn(p, past)) }))
    .filter((layer) => layer.plantings.length > 0);
  const events = seasonEvents(plantings, year, region);
  return { bed, year, region, plantings, allPlantings, events, soilLayers };
}
