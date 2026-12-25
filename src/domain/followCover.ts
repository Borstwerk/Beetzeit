import { dayOfYear, yearOf } from './calendar';
import { plantById } from './catalog';
import { withHeadStart } from './cover';
import { movePlanned, type Move } from './movePlanned';
import type { Region } from './region';
import { earliestStart } from './schedule';
import type { Bed, BedCover, Garden, GardenDay, Planting } from './types';

export interface CoverChange {
  /** Der Garten mit dem neuen Schutz. */
  readonly garden: Garden;
  readonly bed: Bed;
  /** Was vorher über dem Beet war. */
  readonly before: BedCover | undefined;
  readonly region: Region;
  readonly today: GardenDay;
}

/**
 * Zieht Geplantes vor, wenn ein Beet einen besseren Schutz bekommt. Fällt der Schutz weg, wartet nur, was sonst
 * erfrieren könnte.
 */
export function followCover({ garden, bed, before, region, today }: CoverChange): Move[] {
  const wantedDays = (planting: Planting): number => {
    if (planting.bedId !== bed.id) return 0;
    const plant = plantById(planting.plantId);
    const earliestWith = (cover: BedCover | undefined): GardenDay =>
      earliestStart(plant, yearOf(planting.from), { region, cover });
    const earliest = earliestWith(bed.cover);
    // Wer schon vorher zu früh geplant hat, tat das mit Absicht.
    if (planting.from < earliest) return earliest > earliestWith(before) ? earliest - planting.from : 0;
    const day = dayOfYear(planting.from);
    const gained = withHeadStart(plant, before, day) - withHeadStart(plant, bed.cover, day);
    if (gained <= 0) return 0;
    return Math.max(-gained, earliest - planting.from, today - planting.from);
  };
  return movePlanned(garden, today, wantedDays);
}
