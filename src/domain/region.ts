import { DAYS_PER_YEAR, dayOf, gardenDay, yearOf } from './calendar';
import type { DayOfYear, GardenDay } from './types';

/** Eine der zehn Jahreszeiten der Natur. Sie beginnt, wenn ihre Zeigerpflanze so weit ist, siehe docs/NATURUHR.md. */
export interface NatureSeason {
  readonly name: string;
  /** Woran man ihren Beginn erkennt, ohne Pflanzen zu kennen. Nur, wo die Antwort noch Termine ändert. */
  readonly question?: string;
  /** Mittlerer Beginn in Deutschland, 2016 bis 2025. */
  readonly averageStart: DayOfYear;
  /** Welcher Anteil einer Verfrühung oder Verspätung der vorigen Jahreszeit hier noch ankommt, laut Messung. */
  readonly carryOver: number;
}

/** Ein Ort und wann die Jahreszeiten der Natur dort im Mittel beginnen, in der Reihenfolge von `NATURE_SEASONS`. */
export interface Region {
  readonly name: string;
  readonly starts: readonly DayOfYear[];
  /** Das langjährige Mittel, falls `starts` nach eigenen Meldungen für ein bestimmtes Jahr gilt. */
  readonly usual?: Region;
}

const WINTER: NatureSeason = {
  name: 'Winter',
  averageStart: dayOf(10, 11),
  carryOver: 0.68,
};

export const NATURE_SEASONS: readonly NatureSeason[] = [
  {
    name: 'Vorfrühling',
    averageStart: dayOf(2, 2),
    carryOver: 0,
  },
  {
    name: 'Erstfrühling',
    question: 'Blühen in den Vorgärten schon Sträucher leuchtend gelb, noch ganz ohne Blätter?',
    averageStart: dayOf(21, 3),
    carryOver: 0.13,
  },
  {
    name: 'Vollfrühling',
    question: 'Blühen die Apfelbäume schon weiß und rosa?',
    averageStart: dayOf(22, 4),
    carryOver: 0.37,
  },
  {
    name: 'Frühsommer',
    question: 'Siehst du große Sträucher mit flachen, weißen Blütentellern?',
    averageStart: dayOf(23, 5),
    carryOver: 0.55,
  },
  {
    name: 'Hochsommer',
    averageStart: dayOf(15, 6),
    carryOver: 0.42,
  },
  {
    name: 'Spätsommer',
    averageStart: dayOf(1, 8),
    carryOver: 0.3,
  },
  {
    name: 'Frühherbst',
    averageStart: dayOf(18, 8),
    carryOver: 0.19,
  },
  {
    name: 'Vollherbst',
    averageStart: dayOf(18, 9),
    carryOver: 0.26,
  },
  {
    name: 'Spätherbst',
    averageStart: dayOf(22, 10),
    carryOver: 0.21,
  },
  WINTER,
];

/** Stelle des Vollfrühlings: Die Apfelblüte liegt mitten in der Pflanzzeit und zeigt die Unterschiede am besten. */
export const APPLE_BLOSSOM = 2;

/** Solange niemand einen Ort gewählt hat, gilt der deutsche Durchschnitt. */
export const GERMANY: Region = {
  name: 'Deutschland',
  starts: NATURE_SEASONS.map((season) => season.averageStart),
};

export function isLocal(region: Region): boolean {
  return (region.usual ?? region) !== GERMANY;
}

/** Ab hier zählt für neue Pflanzungen das Ende der Saison, und das unterscheidet sich kaum nach Region. */
export const MIDSUMMER = dayOf(1, 7);
/** Davor ist der Boden meist zu nass und zu kalt, auch wenn die Hasel schon blüht. */
export const SOIL_IS_WORKABLE = dayOf(1, 3);
/** Was erst ab Mai ins Beet darf, verträgt meist keinen Frost. */
export const FROST_SENSITIVE_FROM = 5;
/** Ab Mitte Mai ist kaum noch Frost zu erwarten. */
const ICE_SAINTS_ARE_OVER = 15;

export interface CurrentSeason {
  readonly season: NatureSeason;
  readonly start: GardenDay;
}

/** Welche Jahreszeit hat die Natur an diesem Tag? */
export function natureSeasonAt(region: Region, day: GardenDay): CurrentSeason {
  const year = yearOf(day);
  const lastYearsWinter: CurrentSeason = {
    season: WINTER,
    start: gardenDay(year - 1, startOf(region.usual ?? region, NATURE_SEASONS.length - 1)),
  };
  return NATURE_SEASONS.reduce((current, season, index) => {
    const start = gardenDay(year, startOf(region, index));
    return start <= day ? { season, start } : current;
  }, lastYearsWinter);
}

/** Verschiebt einen Tag, der für ganz Deutschland gilt, so wie die Natur in der Region vor- oder nachgeht. */
export function localDay(region: Region, day: DayOfYear): DayOfYear {
  return day + Math.round(shiftBetween(GERMANY, region, day));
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

/** Geplantes darf nicht vorrücken, bevor der Boden so weit ist oder solange Frost droht. */
export function earliestPlantingDay(firstMonth: number): DayOfYear {
  return firstMonth >= FROST_SENSITIVE_FROM ? dayOf(ICE_SAINTS_ARE_OVER, firstMonth) : SOIL_IS_WORKABLE;
}

/** Um wie viele Tage ein Tag rückt, wenn statt `before` die Zeiten von `after` gelten. Gleitet zwischen den Jahreszeiten. */
export function shiftBetween(before: Region, after: Region, day: DayOfYear): number {
  const last = NATURE_SEASONS.length - 1;
  const shiftOf = (index: number): number => startOf(after, index) - startOf(before, index);
  const anchors = [
    { day: startOf(before, last) - DAYS_PER_YEAR, shift: shiftOf(last) },
    ...NATURE_SEASONS.map((_, index) => ({ day: startOf(before, index), shift: shiftOf(index) })),
  ];
  const nextIndex = anchors.findIndex((anchor) => anchor.day > day);
  const next = anchors[nextIndex];
  const previous = anchors.at(nextIndex === -1 ? -1 : nextIndex - 1);
  if (!previous) return 0;
  if (!next) return previous.shift;
  const progress = (day - previous.day) / (next.day - previous.day);
  return previous.shift + (next.shift - previous.shift) * progress;
}

export function startOf(region: Region, index: number): DayOfYear {
  return region.starts[index] ?? GERMANY.starts[index] ?? 0;
}

/** Um so viele Tage kommt der Frühling hier später als im deutschen Durchschnitt, negativ heißt früher. */
export function springShift(region: Region): number {
  return startOf(region, APPLE_BLOSSOM) - startOf(GERMANY, APPLE_BLOSSOM);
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
