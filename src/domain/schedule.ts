import { DAYS_PER_YEAR, OPEN_END, dayOf, gardenDay, lastDayOf, yearOf } from './calendar';
import { localPlantingDay, type Region } from './region';
import type { GardenDay, MonthRange, Plant, Planting } from './types';

/** Zeitraum, beide Tage einschließlich. */
export interface Period {
  readonly from: GardenDay;
  readonly to: GardenDay;
}

export type Schedule = { readonly period: Period } | { readonly reason: string };

const NO_LIMIT: Period = { from: -Infinity, to: Infinity };
const LAST_FLOWERS = dayOf(30, 11);
const MIDDLE_OF_MONTH = 15;

/** Die Lücke rund um einen Tag: vom Ende der vorigen bis zum Anfang der nächsten Belegung. */
export function gapAround(day: GardenDay, occupants: readonly Planting[]): Period | undefined {
  let { from, to } = NO_LIMIT;
  for (const occupant of occupants) {
    if (occupant.to < day) from = Math.max(from, occupant.to + 1);
    else if (occupant.from > day) to = Math.min(to, occupant.from - 1);
    else return undefined;
  }
  return { from, to };
}

/**
 * Alle Lücken, die in `range` beginnen. Die letzte bleibt nach hinten offen, denn eine Ernte darf bis ins
 * nächste Jahr reichen.
 */
export function freeGaps(occupants: readonly Planting[], range: Period): Period[] {
  const gaps: Period[] = [];
  let { from } = range;
  for (const occupant of [...occupants].sort((a, b) => a.from - b.from)) {
    if (occupant.from > from && from <= range.to) gaps.push({ from, to: occupant.from - 1 });
    from = Math.max(from, occupant.to + 1);
  }
  if (from <= range.to) gaps.push({ from, to: Infinity });
  return gaps;
}

/**
 * Bester Zeitraum für eine Pflanze im Jahr von `day`, passend zur Region. Gibt es zwei Saatzeiten, zählt die erste, bei der die
 * Pflanze am betrachteten Tag noch nicht abgeräumt ist, sonst die erste mögliche.
 */
export function schedulePlant(plant: Plant, day: GardenDay, gap: Period, region: Region): Schedule {
  const schedules = startMonths(plant).map((months) => scheduleWithin(plant, day, gap, months, region));
  const possible = schedules.filter((schedule) => 'period' in schedule);
  return (
    possible.find(({ period }) => period.to >= day) ??
    possible[0] ??
    schedules[0] ?? { reason: 'Für diese Pflanze fehlt die Pflanzzeit.' }
  );
}

/** Eine Gelegenheit, noch anzufangen. */
export interface Chance {
  /** Vom frühesten Beginn bis zum üblichen Abräumen. */
  readonly period: Period;
  readonly latestStart: GardenDay;
}

/** Wann es im Jahr von `today` ab heute noch einmal passt, sodass es in der Lücke bis zur Ernte reicht. */
export function nextChance(plant: Plant, today: GardenDay, gap: Period, region: Region): Chance | undefined {
  const year = yearOf(today);
  return startMonths(plant)
    .flatMap((months): Chance[] => {
      const window = startWindow(months, year, region);
      const from = Math.max(window.from, gap.from, today);
      const latestStart = Math.min(window.to, latestStartBefore(plant, year, months, gap.to));
      const to = Math.min(usualEnd(plant, from, year, months), gap.to);
      return from <= latestStart ? [{ period: { from, to }, latestStart }] : [];
    })
    .sort((a, b) => a.period.from - b.period.from)[0];
}

function startMonths({ calendar: { sow, sowAgain, plantOut } }: Plant): MonthRange[] {
  return plantOut ? [plantOut] : [sow, sowAgain].filter((months) => months !== undefined);
}

/**
 * Ab Mitte des ersten Monats, bei Bedarf früher oder später, aber immer innerhalb der Lücke und lang genug
 * bis zur Ernte.
 */
function scheduleWithin(
  plant: Plant,
  day: GardenDay,
  gap: Period,
  months: MonthRange,
  region: Region,
): Schedule {
  const year = yearOf(day);
  const window = startWindow(months, year, region);
  const preferred = gardenDay(year, localPlantingDay(region, dayOf(MIDDLE_OF_MONTH, months[0]), months[0]));
  if (plant.perennial && Number.isFinite(gap.to)) {
    return { reason: 'Diese Pflanze bleibt jahrelang stehen. Der Platz ist aber nur für kurze Zeit frei.' };
  }
  const latestStart = Math.min(window.to, latestStartBefore(plant, year, months, gap.to));
  const earliestStart = Math.max(window.from, gap.from);
  if (earliestStart > window.to) return { reason: 'Der Platz wird erst nach der Pflanzzeit frei.' };
  if (earliestStart > latestStart) return { reason: 'Die Zeit reicht hier nicht bis zur Ernte.' };

  const clampStart = (start: GardenDay): GardenDay => Math.min(Math.max(start, earliestStart), latestStart);
  const periodFrom = (from: GardenDay): Period => ({
    from,
    to: Math.min(usualEnd(plant, from, year, months), gap.to),
  });
  const usual = periodFrom(clampStart(preferred));
  // Wäre die Pflanze am betrachteten Tag schon abgeräumt, dann lieber erst ab diesem Tag.
  const isOverByThen = usual.to < day;
  return { period: isOverByThen && day <= latestStart ? periodFrom(clampStart(day)) : usual };
}

/** Wann der Platz normalerweise wieder frei wird. */
function usualEnd(plant: Plant, from: GardenDay, year: number, months: MonthRange): GardenDay {
  if (plant.perennial) return OPEN_END;
  const { daysToHarvest, harvestDays } = plant.growth;
  const seasonEnd = harvestEnd(plant, year, months);
  return Math.max(from + daysToHarvest, Math.min(from + daysToHarvest + harvestDays, seasonEnd));
}

/** Spätester Beginn, bei dem es vor Ende der Lücke und der Erntezeit noch zur Ernte reicht. */
function latestStartBefore(plant: Plant, year: number, months: MonthRange, gapEnd: GardenDay): GardenDay {
  if (plant.perennial) return Infinity;
  return Math.min(gapEnd, harvestEnd(plant, year, months)) - plant.growth.daysToHarvest;
}

function startWindow([first, last]: MonthRange, year: number, region: Region): Period {
  const wraps = last < first;
  return {
    from: gardenDay(year, localPlantingDay(region, dayOf(1, first), first)),
    to: gardenDay(wraps ? year + 1 : year, localPlantingDay(region, lastDayOf(last), first)),
  };
}

/** Ende der Erntezeit, die auf den ersten Pflanzmonat folgt. Reicht oft ins nächste Jahr. */
function harvestEnd(plant: Plant, year: number, [firstMonth]: MonthRange): GardenDay {
  const { harvest } = plant.calendar;
  if (!harvest) return gardenDay(year, LAST_FLOWERS);
  const [from, to] = harvest;
  const startsNextYear = from < firstMonth;
  const endsNextYear = startsNextYear || to < from;
  return gardenDay(year, lastDayOf(to)) + (endsNextYear ? DAYS_PER_YEAR : 0);
}
