import { dayOfYear, fromIsoDate, toIsoDate, yearOf } from './calendar';
import { NATURE_SEASONS, startOf, type NatureSeason, type Region } from './region';
import type { DayOfYear, GardenDay } from './types';

/** Eigene Beobachtung: An diesem Tag hat eine Jahreszeit der Natur begonnen. */
export interface SeasonReport {
  readonly season: NatureSeason;
  readonly day: GardenDay;
}

/** So viele Tage vor und nach der üblichen Zeit wird gefragt. */
const QUESTION_DAYS = 21;

export function reportsIn(reports: readonly SeasonReport[], year: number): SeasonReport[] {
  return reports.filter(({ day }) => yearOf(day) === year);
}

/** Setzt eine Meldung. Je Jahr und Jahreszeit gilt nur die letzte. */
export function addReport(reports: readonly SeasonReport[], report: SeasonReport): SeasonReport[] {
  return [...withoutReport(reports, report), report].sort((a, b) => a.day - b.day);
}

export function withoutReport(
  reports: readonly SeasonReport[],
  { season, day }: SeasonReport,
): SeasonReport[] {
  return reports.filter((other) => other.season !== season || yearOf(other.day) !== yearOf(day));
}

/**
 * Wann die Jahreszeiten in diesem Jahr beginnen. Gemeldete stehen fest. Was danach kommt, rückt nur um den Anteil
 * mit, der sich in den Beobachtungen des Wetterdienstes gezeigt hat. Ohne Meldung bleibt die Region, wie sie ist.
 */
export function regionInYear(region: Region, reports: readonly SeasonReport[], year: number): Region {
  const reported = new Map(reportsIn(reports, year).map(({ season, day }) => [season, dayOfYear(day)]));
  if (reported.size === 0) return region;

  const starts: DayOfYear[] = [];
  let shift = 0;
  for (const [index, season] of NATURE_SEASONS.entries()) {
    const usualStart = startOf(region, index);
    const reportedStart = reported.get(season);
    shift = reportedStart === undefined ? shift * season.carryOver : reportedStart - usualStart;
    starts.push(usualStart + Math.round(shift));
  }
  return { name: region.name, starts: inOrder(starts, reported), usual: region };
}

/** Eine sehr frühe oder späte Meldung darf die ungemeldeten Jahreszeiten daneben nicht überholen. */
function inOrder(starts: readonly DayOfYear[], reported: ReadonlyMap<NatureSeason, DayOfYear>): DayOfYear[] {
  const ordered = [...starts];
  const isReported = (index: number): boolean => {
    const season = NATURE_SEASONS[index];
    return season !== undefined && reported.has(season);
  };
  for (let index = ordered.length - 2; index >= 0; index--) {
    if (!isReported(index)) ordered[index] = Math.min(ordered[index] ?? 0, (ordered[index + 1] ?? 0) - 1);
  }
  for (let index = 1; index < ordered.length; index++) {
    if (!isReported(index)) ordered[index] = Math.max(ordered[index] ?? 0, (ordered[index - 1] ?? 0) + 1);
  }
  return ordered;
}

/**
 * Welche Beobachtung sich gerade lohnt, oder `undefined`. Gefragt wird nur rund um die übliche Zeit und nicht mehr
 * nach etwas, das vor einer schon gemeldeten Jahreszeit käme.
 */
export function currentQuestion(
  region: Region,
  reports: readonly SeasonReport[],
  today: GardenDay,
): NatureSeason | undefined {
  const year = yearOf(today);
  const known = reportsIn(reports, year);
  const latest = Math.max(-1, ...known.map(({ season }) => NATURE_SEASONS.indexOf(season)));
  const isTooSoon = known.some(({ day }) => day >= seenThisWeek(today));
  if (isTooSoon) return undefined;
  const expected = regionInYear(region, reports, year);
  const daysAway = (season: NatureSeason): number =>
    Math.abs(startOf(expected, NATURE_SEASONS.indexOf(season)) - dayOfYear(today));
  return NATURE_SEASONS.filter(
    (season, index) => season.question && index > latest && daysAway(season) <= QUESTION_DAYS,
  ).sort((a, b) => daysAway(a) - daysAway(b))[0];
}

/** Mittlerer Tag für „seit dieser Woche“. Genauer muss es niemand wissen. */
export function seenThisWeek(today: GardenDay): GardenDay {
  return today - 3;
}

export function writeReports(reports: readonly SeasonReport[]): string {
  return JSON.stringify(reports.map(({ season, day }) => ({ season: season.name, day: toIsoDate(day) })));
}

/** Liest gespeicherte Meldungen. Einzelnes Unlesbares fällt weg. */
export function readReports(text: string): SeasonReport[] {
  let entries: unknown;
  try {
    entries = JSON.parse(text);
  } catch {
    return [];
  }
  if (!Array.isArray(entries)) return [];
  return entries.flatMap(readReport).reduce<SeasonReport[]>(addReport, []);
}

function readReport(entry: unknown): SeasonReport[] {
  if (typeof entry !== 'object' || entry === null || !('season' in entry) || !('day' in entry)) return [];
  const season = NATURE_SEASONS.find(({ name }) => name === entry.season);
  const day = typeof entry.day === 'string' ? fromIsoDate(entry.day) : undefined;
  return season && day !== undefined ? [{ season, day }] : [];
}
