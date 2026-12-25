import type { DayOfYear, MonthRange } from './types';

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

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** Tag im Jahr für ein Datum, z. B. `dayOf(15, 5)` für den 15. Mai. */
export function dayOf(day: number, month: number): DayOfYear {
  return DAYS_IN_MONTH.slice(0, month - 1).reduce<number>((sum, days) => sum + days, day);
}

export function toDate(dayOfYear: DayOfYear): { day: number; month: number } {
  let rest = Math.round(dayOfYear);
  for (const [index, days] of DAYS_IN_MONTH.entries()) {
    if (rest <= days) return { day: rest, month: index + 1 };
    rest -= days;
  }
  return { day: 31, month: 12 };
}

export function monthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? '';
}

export function formatDay(dayOfYear: DayOfYear): string {
  const { day, month } = toDate(dayOfYear);
  return `${day}. ${monthName(month)}`;
}

export function formatMonths([from, to]: MonthRange): string {
  return from === to ? monthName(from) : `${monthName(from)} bis ${monthName(to)}`;
}
