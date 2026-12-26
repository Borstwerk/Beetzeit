import type { DayOfYear, GardenDay, MonthRange } from './types';

export const MONTH_NAMES = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
] as const;

const WEEKDAY_NAMES = [
  'Sonntag',
  'Montag',
  'Dienstag',
  'Mittwoch',
  'Donnerstag',
  'Freitag',
  'Samstag',
] as const;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
export const DAYS_PER_YEAR = 365;

/** Ende einer Dauerkultur, deren Ende noch niemand geplant hat. */
export const OPEN_END: GardenDay = gardenDay(9999, dayOf(31, 12));

/** Tag im Jahr für ein Datum, z. B. `dayOf(15, 5)` für den 15. Mai. */
export function dayOf(day: number, month: number): DayOfYear {
  return DAYS_IN_MONTH.slice(0, month - 1).reduce<number>((sum, days) => sum + days, day);
}

export function lastDayOf(month: number): DayOfYear {
  return dayOf(DAYS_IN_MONTH[month - 1] ?? 31, month);
}

export function gardenDay(year: number, dayOfYear: DayOfYear): GardenDay {
  return year * DAYS_PER_YEAR + dayOfYear;
}

export function yearOf(day: GardenDay): number {
  return Math.floor((day - 1) / DAYS_PER_YEAR);
}

export function dayOfYear(day: GardenDay): DayOfYear {
  return day - yearOf(day) * DAYS_PER_YEAR;
}

export function toDate(day: GardenDay): { day: number; month: number; year: number } {
  const whole = Math.round(day);
  const year = yearOf(whole);
  let rest = dayOfYear(whole);
  for (const [index, days] of DAYS_IN_MONTH.entries()) {
    if (rest <= days) return { day: rest, month: index + 1, year };
    rest -= days;
  }
  return { day: 31, month: 12, year };
}

/** Datum als `2027-05-17`, wie es Datumsfelder und die Sicherungsdatei verwenden. */
export function toIsoDate(day: GardenDay): string {
  const date = toDate(day);
  const pad = (value: number, length: number): string => String(value).padStart(length, '0');
  return `${pad(date.year, 4)}-${pad(date.month, 2)}-${pad(date.day, 2)}`;
}

/** Liest `2027-05-17`. Der 29. Februar zählt als 28., weil jedes Gartenjahr 365 Tage hat. */
export function fromIsoDate(text: string): GardenDay | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return undefined;
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  if (month < 1 || month > 12 || day < 1) return undefined;
  const longest = month === 2 ? 29 : (DAYS_IN_MONTH[month - 1] ?? 0);
  if (day > longest) return undefined;
  return gardenDay(year, Math.min(dayOf(day, month), lastDayOf(month)));
}

/**
 * Derselbe Wochentag alle `weeks` Wochen, vom ersten Tag bis höchstens `last`. Gezählt wird in echten Tagen,
 * denn ein Gartenjahr kennt keinen 29. Februar und der Samstag soll auch nach einem Schaltjahr einer bleiben.
 */
export function nextWeeks(first: GardenDay, weeks: number, last: GardenDay): GardenDay[] {
  const days: GardenDay[] = [];
  const start = realDate(first).getTime();
  for (let day = first, count = 1; day <= last; count++) {
    days.push(day);
    const next = new Date(start + count * weeks * 7 * MS_PER_DAY);
    day = gardenDay(
      next.getUTCFullYear(),
      // Der 29. Februar zählt als 28.
      Math.min(dayOf(next.getUTCDate(), next.getUTCMonth() + 1), lastDayOf(next.getUTCMonth() + 1)),
    );
  }
  return days;
}

/** „Samstag“ */
export function weekdayName(day: GardenDay): string {
  return WEEKDAY_NAMES[realDate(day).getUTCDay()] ?? '';
}

function realDate(day: GardenDay): Date {
  const date = toDate(day);
  return new Date(Date.UTC(date.year, date.month - 1, date.day));
}

export function monthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? '';
}

export function formatDay(day: GardenDay): string {
  const date = toDate(day);
  return `${date.day}. ${monthName(date.month)}`;
}

/** Datum mit Jahreszahl, aber nur wenn es nicht im Bezugsjahr liegt. */
export function formatDayIn(day: GardenDay, year: number): string {
  return yearOf(day) === year ? formatDay(day) : `${formatDay(day)} ${yearOf(day)}`;
}

export function formatMonths([from, to]: MonthRange): string {
  return from === to ? monthName(from) : `${monthName(from)} bis ${monthName(to)}`;
}
