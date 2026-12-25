import { describe, expect, it } from 'vitest';
import { dayOf, formatDay, formatMonths, toDate } from '../src/domain/calendar';

describe('Kalender', () => {
  it('rechnet Datum und Tag im Jahr hin und zurück', () => {
    for (let day = 1; day <= 365; day++) {
      const date = toDate(day);
      expect(dayOf(date.day, date.month)).toBe(day);
    }
  });

  it('schreibt Datum und Monatsspanne aus', () => {
    expect(formatDay(dayOf(15, 5))).toBe('15. Mai');
    expect(formatMonths([7, 10])).toBe('Juli bis Oktober');
    expect(formatMonths([6, 6])).toBe('Juni');
  });
});
