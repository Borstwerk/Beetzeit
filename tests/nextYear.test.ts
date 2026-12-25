import { describe, expect, it } from 'vitest';
import { EXAMPLE_GARDEN, EXAMPLE_YEAR } from '../src/app/exampleGarden';
import { today } from '../src/app/clock';
import { yearToRepeatInto } from '../src/app/repeating';
import { DAYS_PER_YEAR, OPEN_END, yearOf } from '../src/domain/calendar';
import { plantById } from '../src/domain/catalog';
import { plantCount, plantingProblem } from '../src/domain/garden';
import { isPlanned, planNextYear, type NextYearPlan } from '../src/domain/nextYear';
import { GERMANY } from '../src/domain/region';
import { soilIssues } from '../src/domain/rotation';
import type { Bed, Garden, Planting } from '../src/domain/types';
import { BED, aGarden, aPlanting, on } from './builders';

function next(garden: Garden, year = 2027, today = on(1, 1)): NextYearPlan {
  return planNextYear({ garden, year, region: GERMANY, today });
}

function applied(garden: Garden, plan: NextYearPlan): Garden {
  return { ...garden, plantings: [...garden.plantings, ...plan.plantings] };
}

function countOf(plantings: readonly Planting[]): number {
  return plantings.reduce((sum, { plantId, area }) => sum + plantCount(plantById(plantId), area), 0);
}

const SECOND_BED: Bed = { ...BED, id: 'zwei', name: 'Zweites Beet' };
const POT: Bed = { id: 'topf', name: 'Topf', kind: 'pot', cols: 2, rows: 2 };

describe('Plan fürs nächste Jahr', () => {
  it('übernimmt Pflanzen und Termine, aber nicht den Platz und nicht die Haken', () => {
    const tomato = aPlanting({ done: [{ kind: 'plantOut', year: 2027 }] });
    const { plantings, leftOut, year } = next(aGarden(tomato));
    expect(year).toBe(2028);
    expect(leftOut).toEqual([]);
    expect(plantings).toMatchObject([
      { plantId: 'tomate', from: tomato.from + DAYS_PER_YEAR, to: tomato.to + DAYS_PER_YEAR },
    ]);
    expect(plantings[0]?.area.x).toBeGreaterThanOrEqual(2);
    expect(plantings[0]).not.toHaveProperty('done');
  });

  it('hält vier Jahre nacheinander alle Regeln ein und verliert keine Pflanze ohne Grund', () => {
    let garden = EXAMPLE_GARDEN;
    for (let year = EXAMPLE_YEAR; year < EXAMPLE_YEAR + 4; year++) {
      const before = garden.plantings.filter(({ from }) => yearOf(from) === year);
      const plan = next(garden, year);
      garden = applied(garden, plan);
      expect(new Set(garden.plantings.map(({ id }) => id)).size).toBe(garden.plantings.length);
      for (const planting of plan.plantings) {
        const bed = garden.beds.find(({ id }) => id === planting.bedId) ?? BED;
        expect(plantingProblem(garden, planting), planting.id).toBeUndefined();
        expect(soilIssues(bed, planting, garden.plantings), planting.id).toEqual([]);
      }
      const missing = plan.leftOut.reduce((sum, { count }) => sum + count, 0);
      const stayed = before.filter(({ id }) => plan.staying.some((planting) => planting.id === id));
      expect(countOf(plan.plantings) + missing + countOf(stayed)).toBe(countOf(before));
      for (const { reason } of plan.leftOut) expect(reason).not.toBe('');
    }
  });

  it('weicht in ein anderes Beet aus, wenn das eigene müde ist', () => {
    const tomatoes = aPlanting({ area: { x: 0, y: 0, w: 8, h: 4 } });
    const garden = { beds: [BED, SECOND_BED], plantings: [tomatoes] };
    expect(next(garden)).toMatchObject({ leftOut: [], plantings: [{ bedId: 'zwei' }] });
  });

  it('sagt, was keinen Platz mehr bekommt und warum', () => {
    const tomatoes = aPlanting({ area: { x: 0, y: 0, w: 8, h: 4 } });
    const { plantings, leftOut } = next(aGarden(tomatoes));
    expect(plantings).toEqual([]);
    expect(leftOut).toMatchObject([{ count: 8 }]);
    expect(leftOut[0]?.reason).toContain('frei ab');
  });

  it('lässt Dauerhaftes stehen und in Töpfen alles beim Alten', () => {
    const strawberry = aPlanting({ plantId: 'erdbeere', from: on(1, 8), to: OPEN_END });
    const inPot = aPlanting({ bedId: 'topf' });
    const garden = { beds: [BED, POT], plantings: [strawberry, inPot] };
    const { staying, plantings } = next(garden);
    expect(staying).toEqual([strawberry]);
    expect(plantings).toMatchObject([{ bedId: 'topf', area: inPot.area }]);
  });

  it('plant im laufenden Jahr nichts mehr für gestern', () => {
    const garden = aGarden(aPlanting({ from: on(17, 5, 2026), to: on(1, 10, 2026) }));
    const today = on(5, 6);
    expect(next(garden, 2026, today).plantings[0]?.from).toBeGreaterThanOrEqual(today);
    expect(next(garden, 2026, on(1, 9)).leftOut).toHaveLength(1);
  });

  it('erkennt, ob ein Jahr schon geplant ist', () => {
    const garlic = aPlanting({ plantId: 'knoblauch', from: on(10, 10), to: on(10, 7, 2028) });
    expect(isPlanned(aGarden(garlic), 2027)).toBe(true);
    expect(isPlanned(aGarden(garlic), 2028)).toBe(false);
  });

  it('wird für das gezeigte leere Jahr angeboten, sonst für das nächste, aber nie für vergangene', () => {
    const year = yearOf(today());
    const garden = aGarden(aPlanting({ from: on(17, 5, year), to: on(1, 10, year) }));
    expect(yearToRepeatInto(garden, year)).toBe(year + 1);
    expect(yearToRepeatInto(garden, year + 1)).toBe(year + 1);
    expect(yearToRepeatInto(garden, year + 2)).toBeUndefined();
    const old = aGarden(aPlanting({ from: on(17, 5, year - 2), to: on(1, 10, year - 2) }));
    expect(yearToRepeatInto(old, year - 1)).toBeUndefined();
  });
});
