import { DAYS_PER_YEAR, dayOf, gardenDay, yearOf } from './calendar';
import type { DayOfYear, GardenDay } from './types';

/** Eine der zehn Jahreszeiten der Natur. Sie beginnt, wenn ihre Zeigerpflanze so weit ist. */
export interface NatureSeason {
  readonly name: string;
  /** Woran man ihren Beginn erkennt, als Ende von „Beginnt, wenn …“. */
  readonly sign: string;
  /** Mittlerer Beginn in Deutschland, 2016 bis 2025. */
  readonly averageStart: DayOfYear;
}

/** Ein Ort und wann die Jahreszeiten der Natur dort im Mittel beginnen, in der Reihenfolge von `NATURE_SEASONS`. */
export interface Region {
  readonly name: string;
  readonly starts: readonly DayOfYear[];
}

const WINTER: NatureSeason = {
  name: 'Winter',
  sign: 'die Stieleiche ihre Blätter verliert',
  averageStart: dayOf(10, 11),
};

export const NATURE_SEASONS: readonly NatureSeason[] = [
  { name: 'Vorfrühling', sign: 'die Hasel blüht', averageStart: dayOf(2, 2) },
  { name: 'Erstfrühling', sign: 'die Forsythie blüht', averageStart: dayOf(21, 3) },
  { name: 'Vollfrühling', sign: 'der Apfel blüht', averageStart: dayOf(22, 4) },
  { name: 'Frühsommer', sign: 'der Holunder blüht', averageStart: dayOf(23, 5) },
  { name: 'Hochsommer', sign: 'die Sommerlinde blüht', averageStart: dayOf(15, 6) },
  { name: 'Spätsommer', sign: 'die ersten Äpfel reif sind', averageStart: dayOf(1, 8) },
  { name: 'Frühherbst', sign: 'die ersten Holunderbeeren reif sind', averageStart: dayOf(18, 8) },
  { name: 'Vollherbst', sign: 'die ersten Eicheln reif sind', averageStart: dayOf(18, 9) },
  { name: 'Spätherbst', sign: 'die Stieleiche sich färbt', averageStart: dayOf(22, 10) },
  WINTER,
];

/** Stelle des Vollfrühlings: Die Apfelblüte liegt mitten in der Pflanzzeit und zeigt die Unterschiede am besten. */
export const APPLE_BLOSSOM = 2;

/** Solange niemand einen Ort gewählt hat, gilt der deutsche Durchschnitt. */
export const GERMANY: Region = {
  name: 'Deutschland',
  starts: NATURE_SEASONS.map((season) => season.averageStart),
};

/** Ab hier zählt für neue Pflanzungen das Ende der Saison, und das unterscheidet sich kaum nach Region. */
const MIDSUMMER = dayOf(1, 7);
/** Davor ist der Boden meist zu nass und zu kalt, auch wenn die Hasel schon blüht. */
const SOIL_IS_WORKABLE = dayOf(1, 3);
/** Was erst ab Mai ins Beet darf, verträgt meist keinen Frost. */
const FROST_SENSITIVE_FROM = 5;

export interface CurrentSeason {
  readonly season: NatureSeason;
  readonly start: GardenDay;
  /** Um so viele Tage beginnt sie hier später als im deutschen Durchschnitt, negativ heißt früher. */
  readonly shift: number;
}

/** Welche Jahreszeit hat die Natur an diesem Tag? */
export function natureSeasonAt(region: Region, day: GardenDay): CurrentSeason {
  const year = yearOf(day);
  const lastYearsWinter: CurrentSeason = {
    season: WINTER,
    start: gardenDay(year - 1, startOf(region, NATURE_SEASONS.length - 1)),
    shift: shiftOf(region, NATURE_SEASONS.length - 1),
  };
  return NATURE_SEASONS.reduce((current, season, index) => {
    const start = gardenDay(year, startOf(region, index));
    return start <= day ? { season, start, shift: shiftOf(region, index) } : current;
  }, lastYearsWinter);
}

/** Verschiebt einen Tag, der für ganz Deutschland gilt, so wie die Natur in der Region vor- oder nachgeht. */
export function localDay(region: Region, day: DayOfYear): DayOfYear {
  return day + Math.round(shiftAt(region, day));
}

/**
 * Wie `localDay`, aber für den Beginn im Beet. `firstMonth` ist der Monat, ab dem die Pflanze darf:
 * Frostempfindliches wartet auch in milden Gegenden, denn eine frühe Apfelblüte schützt nicht vor Spätfrost.
 */
export function localPlantingDay(region: Region, day: DayOfYear, firstMonth: number): DayOfYear {
  if (day >= MIDSUMMER) return day;
  const earliest = firstMonth >= FROST_SENSITIVE_FROM ? day : Math.min(day, SOIL_IS_WORKABLE);
  return Math.max(earliest, localDay(region, day));
}

/** Abweichung vom Durchschnitt in Tagen, zwischen zwei Jahreszeiten gleitend. */
function shiftAt(region: Region, day: DayOfYear): number {
  const last = NATURE_SEASONS.length - 1;
  const anchors = [
    { day: WINTER.averageStart - DAYS_PER_YEAR, shift: shiftOf(region, last) },
    ...NATURE_SEASONS.map((season, index) => ({ day: season.averageStart, shift: shiftOf(region, index) })),
  ];
  const nextIndex = anchors.findIndex((anchor) => anchor.day > day);
  const next = anchors[nextIndex];
  const previous = anchors.at(nextIndex === -1 ? -1 : nextIndex - 1);
  if (!previous) return 0;
  if (!next) return previous.shift;
  const progress = (day - previous.day) / (next.day - previous.day);
  return previous.shift + (next.shift - previous.shift) * progress;
}

function startOf(region: Region, index: number): DayOfYear {
  return region.starts[index] ?? GERMANY.starts[index] ?? 0;
}

function shiftOf(region: Region, index: number): number {
  return startOf(region, index) - (GERMANY.starts[index] ?? 0);
}

/** Liest eine gespeicherte Region. Alles, was nicht genau passt, zählt als keine. */
export function readRegion(text: string): Region | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof value !== 'object' || value === null || !('name' in value) || !('starts' in value))
    return undefined;
  const { name, starts } = value;
  if (typeof name !== 'string' || !name || !Array.isArray(starts)) return undefined;
  const days = starts.filter(
    (day): day is number => Number.isInteger(day) && day > 0 && day <= DAYS_PER_YEAR,
  );
  const isAscending = days.every((day, index) => index === 0 || day > (days[index - 1] ?? 0));
  const isComplete = days.length === NATURE_SEASONS.length && starts.length === days.length;
  return isComplete && isAscending ? { name, starts: days } : undefined;
}

export function writeRegion({ name, starts }: Region): string {
  return JSON.stringify({ name, starts });
}
