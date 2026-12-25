import { describe, expect, it } from 'vitest';
import {
  dayOf,
  dayOfYear,
  formatDay,
  formatDayIn,
  formatMonths,
  fromIsoDate,
  gardenDay,
  toDate,
  toIsoDate,
  yearOf,
} from '../src/domain/calendar';

describe('Kalender', () => {
  it('rechnet Datum, Jahr und Gartentag hin und zurück', () => {
    for (let day = 1; day <= 365; day++) {
      const inGarden = gardenDay(2027, day);
      const date = toDate(inGarden);
      expect(dayOf(date.day, date.month)).toBe(day);
      expect([yearOf(inGarden), dayOfYear(inGarden)]).toEqual([2027, day]);
      expect(fromIsoDate(toIsoDate(inGarden))).toBe(inGarden);
    }
  });

  it('behält auch beim Abspielen zwischen zwei Tagen das Jahr', () => {
    expect(yearOf(gardenDay(2027, 365) + 0.4)).toBe(2027);
    expect(yearOf(gardenDay(2027, 1))).toBe(2027);
  });

  it('legt den 29. Februar auf den 28. und weist unmögliche Daten ab', () => {
    expect(fromIsoDate('2028-02-29')).toBe(gardenDay(2028, dayOf(28, 2)));
    for (const text of ['2027-13-01', '2027-04-31', '2027-00-10', 'morgen', '']) {
      expect(fromIsoDate(text), text).toBeUndefined();
    }
  });

  it('schreibt Datum und Monatsspanne aus', () => {
    const day = gardenDay(2027, dayOf(15, 5));
    expect(formatDay(day)).toBe('15. Mai');
    expect(formatDayIn(day, 2027)).toBe('15. Mai');
    expect(formatDayIn(day, 2026)).toBe('15. Mai 2027');
    expect(formatMonths([7, 10])).toBe('Juli bis Oktober');
    expect(formatMonths([6, 6])).toBe('Juni');
  });
});
