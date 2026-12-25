import { describe, expect, it } from 'vitest';
import type { Bed } from '../src/domain/types';
import { arrange, type Place } from '../src/scene/arrangement';
import { CELL } from '../src/scene/layout';
import { BED } from './builders';

const pot = (cols: number, rows = cols): Bed => ({
  id: `${cols}x${rows}`,
  name: 'Topf',
  kind: 'pot',
  cols,
  rows,
});
const many = (count: number, bed = pot(2)): Bed[] => Array.from({ length: count }, () => ({ ...bed }));
const rowsOf = (places: readonly Place[]): number[] => {
  const rows = [...new Set(places.map(({ z }) => z))];
  return rows.map((z) => places.filter((place) => place.z === z).length);
};

describe('Töpfe aufstellen', () => {
  it('lässt ein einzelnes Beet in der Mitte', () => {
    const { places, width, depth } = arrange([BED]);
    expect(places).toEqual([{ bed: BED, x: 0, z: 0 }]);
    expect([width, depth]).toEqual([BED.cols * CELL, BED.rows * CELL]);
  });

  it('bildet gleich lange Reihen', () => {
    expect(rowsOf(arrange(many(4)).places)).toEqual([4]);
    expect(rowsOf(arrange(many(6)).places)).toEqual([3, 3]);
    expect(rowsOf(arrange(many(8)).places)).toEqual([4, 4]);
  });

  it('stellt Großes nach hinten', () => {
    const [first, ...others] = arrange([pot(1), pot(4, 1), pot(3), pot(2), pot(1), pot(2)]).places;
    expect(first?.bed).toEqual(pot(3));
    expect(others.every(({ z }) => z >= (first?.z ?? 0))).toBe(true);
  });

  it.each([
    ['Kästen und Töpfe', [pot(4, 1), pot(2), pot(1), pot(3), pot(4, 1), pot(1)]],
    ['ein sehr langer Kasten', [pot(1), pot(24, 1), pot(2), pot(2)]],
    ['zwanzig Töpfe', many(20)],
  ])('hält Abstand und bleibt im Rahmen: %s', (_, beds) => {
    const { places, width, depth } = arrange(beds);
    expect(new Set(places.map(({ bed }) => bed))).toEqual(new Set(beds));
    const boxes = places.map(({ bed, x, z }) => ({ x, z, w: bed.cols * CELL, d: bed.rows * CELL }));
    for (const [index, a] of boxes.entries()) {
      expect(Math.abs(a.x) + a.w / 2).toBeLessThanOrEqual(width / 2 + 1e-9);
      expect(Math.abs(a.z) + a.d / 2).toBeLessThanOrEqual(depth / 2 + 1e-9);
      for (const b of boxes.slice(index + 1)) {
        const gapX = Math.abs(a.x - b.x) - (a.w + b.w) / 2;
        const gapZ = Math.abs(a.z - b.z) - (a.d + b.d) / 2;
        expect(Math.max(gapX, gapZ)).toBeGreaterThan(0.2);
      }
    }
  });
});
