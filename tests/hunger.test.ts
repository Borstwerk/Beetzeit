import { describe, expect, it } from 'vitest';
import { hasUnequalNeighbour, hungryBefore } from '../src/domain/hunger';
import { planBed } from '../src/domain/planner';
import { planNextYear } from '../src/domain/nextYear';
import { GERMANY } from '../src/domain/region';
import { suggestPlants } from '../src/domain/suggestions';
import type { Bed } from '../src/domain/types';
import { BED, aGarden, aPlanting, on, summerOf } from './builders';

const cabbage = aPlanting({ plantId: 'weisskohl', ...summerOf(2026) });

describe('Hungriges nach Hungrigem', () => {
  it('zählt nur im Vorjahr, an derselben Stelle und nicht im Topf', () => {
    const tomato = aPlanting();
    const pot: Bed = { ...BED, kind: 'pot' };
    expect(hungryBefore(BED, tomato, [cabbage])).toBe(cabbage);
    expect(hungryBefore(BED, { ...tomato, area: { x: 4, y: 0, w: 2, h: 2 } }, [cabbage])).toBeUndefined();
    expect(hungryBefore(BED, tomato, [{ ...cabbage, ...summerOf(2025) }])).toBeUndefined();
    expect(hungryBefore(BED, { ...tomato, plantId: 'kopfsalat' }, [cabbage])).toBeUndefined();
    expect(hungryBefore(pot, tomato, [cabbage])).toBeUndefined();
  });

  it('weicht beim Planen auf eine ausgeruhte Stelle aus', () => {
    const west = { ...cabbage, area: { x: 0, y: 0, w: 4, h: 4 } };
    const { wanted } = planBed({
      garden: aGarden(west),
      bed: BED,
      region: GERMANY,
      from: on(1, 1),
      wishes: ['tomate', 'kopfsalat'],
      fillGaps: false,
    });
    const tomatoes = wanted.filter(({ plantId }) => plantId === 'tomate');
    expect(tomatoes).not.toEqual([]);
    expect(tomatoes.filter((tomato) => hungryBefore(BED, tomato, [west]))).toEqual([]);
  });

  it('weicht auch im nächsten Jahr aus, wenn Platz ist', () => {
    const plantings = [
      aPlanting({ area: { x: 0, y: 0, w: 4, h: 4 } }),
      aPlanting({ plantId: 'kopfsalat', area: { x: 4, y: 0, w: 4, h: 4 }, from: on(10, 4), to: on(20, 6) }),
    ];
    const next = planNextYear({
      garden: aGarden(...plantings),
      year: 2027,
      region: GERMANY,
      today: on(1, 1),
    });
    const tomato = next.plantings.find(({ plantId }) => plantId === 'tomate');
    expect(tomato && hungryBefore(BED, tomato, plantings)).toBeUndefined();
  });

  it('steht als Grund bei den Vorschlägen für eine freie Stelle', () => {
    const place = {
      garden: aGarden(cabbage),
      bed: BED,
      area: { x: 0, y: 0, w: 2, h: 2 },
      day: on(20, 5),
      region: GERMANY,
    };
    const tomato = suggestPlants(place).find(({ plant }) => plant.id === 'tomate');
    expect(tomato).toMatchObject({ rating: 'possible' });
    expect(tomato?.reason).toContain('großem Hunger');
  });
});

describe('Hungriges neben Genügsamem', () => {
  it('fällt nur auf, wenn beide zugleich nebeneinander stehen', () => {
    const tomato = aPlanting();
    const radish = aPlanting({ plantId: 'radieschen', area: { x: 2, y: 0, w: 1, h: 1 }, from: on(1, 6) });
    expect(hasUnequalNeighbour(tomato, [radish])).toBe(true);
    expect(hasUnequalNeighbour(radish, [tomato])).toBe(true);
    expect(hasUnequalNeighbour(tomato, [{ ...radish, area: { x: 6, y: 0, w: 1, h: 1 } }])).toBe(false);
    expect(hasUnequalNeighbour(tomato, [{ ...radish, plantId: 'moehre' }])).toBe(false);
  });
});
