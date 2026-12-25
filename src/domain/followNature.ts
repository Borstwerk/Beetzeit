import { dayOfYear, gardenDay, yearOf } from './calendar';
import { plantById } from './catalog';
import { firstStartMonth, withHeadStart } from './cover';
import { movePlanned, type Move } from './movePlanned';
import { MIDSUMMER, earliestPlantingDay, shiftBetween, type Region } from './region';
import type { Garden, GardenDay, Planting } from './types';

/**
 * Rückt mit, was in diesem Jahr noch nicht im Beet ist, wenn statt `before` die Zeiten von `after` gelten.
 * Es gelten dieselben Grenzen wie für neue Vorschläge: nichts vor März, Frostempfindliches nicht vor den
 * Eisheiligen, unter einem Schutz entsprechend früher, ab Juli bleibt alles stehen.
 */
export function followNature(garden: Garden, before: Region, after: Region, today: GardenDay): Move[] {
  const year = yearOf(today);
  return movePlanned(garden, today, (planting) => {
    const day = dayOfYear(planting.from);
    if (yearOf(planting.from) !== year || day >= MIDSUMMER) return 0;
    const days = Math.round(shiftBetween(before, after, day));
    // Wer bewusst früher plant, behält seinen Termin.
    return days >= 0
      ? days
      : Math.min(0, Math.max(days, earliestIn(garden, planting) - planting.from, today - planting.from));
  });
}

function earliestIn({ beds }: Garden, { plantId, bedId, from }: Planting): GardenDay {
  const plant = plantById(plantId);
  const cover = beds.find(({ id }) => id === bedId)?.cover;
  return gardenDay(yearOf(from), withHeadStart(plant, cover, earliestPlantingDay(firstStartMonth(plant))));
}
