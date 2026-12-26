import { describe, expect, it } from 'vitest';
import { gridFor, measuredField, measuresOf, parseMeasure } from '../src/domain/bedMeasures';
import { GardenFileError, readGarden, writeGarden } from '../src/domain/gardenFile';
import type { Bed } from '../src/domain/types';
import { BED } from './builders';

const MEASURED = { width: 154, length: 506 };

describe('Gemessene Beete', () => {
  it.each([
    ['154', 154],
    ['1,54', 154],
    ['5.06 m', 506],
    [' 20 cm ', 20],
    ['153,6', 154],
    ['', undefined],
    ['breit', undefined],
    ['5', 500],
    ['5 cm', undefined],
    ['601', undefined],
    ['7', undefined],
  ])('lesen „%s“ als %s cm', (text, cm) => {
    expect(parseMeasure(text)).toBe(cm);
  });

  it('bekommen die nächste Zahl an Feldern', () => {
    expect(gridFor(MEASURED, {})).toEqual({ cols: 6, rows: 20 });
    expect(gridFor({ width: 100, length: 10 }, {})).toEqual({ cols: 4, rows: 1 });
    expect(gridFor({ width: 600, length: 599 }, {})).toEqual({ cols: 24, rows: 24 });
  });

  it('werden von Steinreihen in gleiche Stücke geteilt, auch quer liegend', () => {
    expect(gridFor(MEASURED, { stoneFields: 2, stoneKind: 'divided' })).toEqual({ cols: 6, rows: 21 });
    expect(gridFor({ width: 506, length: 154 }, { stoneFields: 2 })).toEqual({ cols: 21, rows: 6 });
  });

  it('behalten ein Maß, das genau auf die Felder passt, auch wenn die Stücke ungleich werden', () => {
    expect(gridFor({ width: 150, length: 500 }, { stoneFields: 2 })).toEqual({ cols: 6, rows: 20 });
  });

  it('merken sich nur Maße, die nicht schon aus den Feldern folgen', () => {
    expect(measuredField(MEASURED, { cols: 6, rows: 21 })).toEqual({ measuredCm: MEASURED });
    expect(measuredField({ width: 150, length: 525 }, { cols: 6, rows: 21 })).toEqual({});
    expect(measuresOf(BED)).toEqual({ width: 200, length: 100 });
  });

  it('stehen mit ihren Maßen in der Sicherung, Unsinniges nicht', () => {
    const bed: Bed = { ...BED, cols: 6, rows: 21, measuredCm: MEASURED };
    const garden = { beds: [bed], plantings: [] };
    expect(readGarden(writeGarden(garden))).toEqual(garden);
    const broken = writeGarden(garden).replace('506', '5060');
    expect(() => readGarden(broken)).toThrow(GardenFileError);
  });
});
