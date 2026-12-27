import { dayOfYear, gardenDay, lastDayOf, yearOf } from './calendar';
import { plantById } from './catalog';
import { CELL_CM } from './garden';
import { isHungry } from './hunger';
import type { Bed, GardenDay, Plant, Planting } from './types';

/** Was auf eine Fläche kommt: Kompost in Litern, Hornmehl in Gramm. */
export interface Dressing {
  readonly compost: number;
  readonly horn: number;
}

interface Feeding {
  readonly day: GardenDay;
  /** Letzter Tag, an dem es sich noch lohnt. */
  readonly until: GardenDay;
}

const COMPOST_PER_M2 = 3;
/** Kompost im Herbst würde der Regen auswaschen. */
const COMPOST_UNTIL = lastDayOf(6);
/** Obergrenzen beim Säen oder Pflanzen. Hungriges bekommt später noch einmal so viel. */
const HORN_PER_M2: Readonly<Record<Plant['demand'], number>> = { high: 75, medium: 100, low: 50, none: 0 };
/** Danach wirkt Hornmehl erst, wenn niemand mehr etwas davon hat. */
const HORN_UNTIL = lastDayOf(8);
/** Genügsames findet ab August noch genug im Boden. */
const FRUGAL_HORN_UNTIL = lastDayOf(7);

/** Drei bis vier Wochen nach dem Pflanzen. Gesätes braucht länger, bis es Dünger verwerten kann. */
const SECOND_AFTER_DAYS = { planted: 25, sown: 42 } as const;
const SECOND_DAYS = 21;

const NOTHING: Dressing = { compost: 0, horn: 0 };

/** Was vor dem Säen oder Pflanzen in die Erde kommt. In Töpfen steckt der erste Dünger schon in der frischen Erde. */
export function firstDressing(planting: Planting, { kind }: Pick<Bed, 'kind'>): Dressing {
  const plant = plantById(planting.plantId);
  if (kind === 'pot' || !isFedYearly(plant)) return NOTHING;
  const day = dayOfYear(planting.from);
  const area = squareMetres(planting);
  const hornUntil = plant.demand === 'low' ? FRUGAL_HORN_UNTIL : HORN_UNTIL;
  const getsHorn = plant.category !== 'herb' && day <= hornUntil;
  return {
    compost: day <= COMPOST_UNTIL ? COMPOST_PER_M2 * area : 0,
    horn: getsHorn ? HORN_PER_M2[plant.demand] * area : 0,
  };
}

/** Wann Hungriges zum zweiten Mal Dünger bekommt – oder `undefined`, wenn einmal reicht oder es zu spät ist. */
export function secondFeeding(planting: Planting): Feeding | undefined {
  const plant = plantById(planting.plantId);
  if (!isFedYearly(plant) || !isHungry(plant)) return undefined;
  const { planted, sown } = SECOND_AFTER_DAYS;
  const day = planting.from + (plant.calendar.plantOut ? planted : sown);
  const lastDay = Math.min(planting.to, gardenDay(yearOf(planting.from), HORN_UNTIL));
  return day < lastDay ? { day, until: Math.min(day + SECOND_DAYS, lastDay) } : undefined;
}

export function secondDressing(planting: Planting): Dressing {
  return { compost: 0, horn: HORN_PER_M2[plantById(planting.plantId).demand] * squareMetres(planting) };
}

export function totalDressing(dressings: readonly Dressing[]): Dressing {
  return dressings.reduce(
    (sum, { compost, horn }) => ({ compost: sum.compost + compost, horn: sum.horn + horn }),
    NOTHING,
  );
}

/** Mehrjähriges hat eigene Termine im Katalog, Blumen und Pflanzen für den Boden kommen ohne aus. */
export function isFedYearly({ category, perennial, demand }: Plant): boolean {
  return !perennial && category !== 'companion' && demand !== 'none';
}

function squareMetres({ area }: Planting): number {
  return area.w * area.h * (CELL_CM / 100) ** 2;
}
