import { describe, expect, it } from 'vitest';
import { EXAMPLE_GARDEN, EXAMPLE_YEAR } from '../src/app/exampleGarden';
import { gardenDay, toDate, yearOf } from '../src/domain/calendar';
import { PLANTS, plantById } from '../src/domain/catalog';
import { plantingProblem } from '../src/domain/garden';
import { neighboursOf } from '../src/domain/neighbours';
import { planBed, type Plan, type PlanRequest } from '../src/domain/planner';
import { GERMANY } from '../src/domain/region';
import { rotationIssues } from '../src/domain/rotation';
import type { Garden, Planting } from '../src/domain/types';
import { BED, aGarden, aPlanting, on, startMonths, summerOf } from './builders';

const NEW_YEAR = on(1, 1);
const WHOLE_BED = { x: 0, y: 0, w: BED.cols, h: BED.rows };

function plan(wishes: readonly string[], overrides: Partial<PlanRequest> = {}): Plan {
  return planBed({
    garden: aGarden(),
    bed: BED,
    region: GERMANY,
    from: NEW_YEAR,
    wishes,
    fillGaps: false,
    ...overrides,
  });
}

function plantIds(plantings: readonly Planting[]): Set<string> {
  return new Set(plantings.map((planting) => planting.plantId));
}

/** Prüft, was für jeden Plan gelten muss, egal was gewünscht ist. */
function expectSound(garden: Garden, { wanted, fillers }: Plan): void {
  const planned = [...wanted, ...fillers];
  const result = { ...garden, plantings: [...garden.plantings, ...planned] };
  expect(new Set(result.plantings.map(({ id }) => id)).size).toBe(result.plantings.length);
  for (const planting of planned) {
    const plant = plantById(planting.plantId);
    expect(plantingProblem(result, planting), planting.id).toBeUndefined();
    expect(rotationIssues(planting, result.plantings), planting.id).toEqual([]);
    expect(startMonths(plant), planting.id).toContain(toDate(planting.from).month);
    if (!plant.perennial) {
      expect(planting.to - planting.from).toBeGreaterThanOrEqual(plant.growth.daysToHarvest);
    }
  }
}

describe('Fertiger Plan', () => {
  it.each([
    ['ein üblicher Garten', ['tomate', 'basilikum', 'kopfsalat', 'moehre', 'radieschen']],
    ['nur eine Pflanze', ['mangold']],
    ['mehr Wünsche als Platz', PLANTS.map((plant) => plant.id)],
    ['nur große Pflanzen', ['zucchini', 'kuerbis', 'rhabarber']],
  ])('hält alle Regeln ein: %s', (_, wishes) => {
    const garden = aGarden();
    expectSound(garden, plan(wishes, { garden, fillGaps: true }));
  });

  it('erfüllt jeden Wunsch oder sagt, warum es nicht geht', () => {
    const wishes = ['zucchini', 'kuerbis', 'tomate', 'gurke', 'kartoffel', 'mais', 'zwiebel', 'erdbeere'];
    const { wanted, leftOut } = plan(wishes);
    const fulfilled = plantIds(wanted);
    expect(fulfilled.size + leftOut.length).toBe(wishes.length);
    expect(leftOut.filter(({ plant }) => fulfilled.has(plant.id))).toEqual([]);
    for (const { reason } of leftOut) expect(reason).not.toBe('');
  });

  it('lässt eine riesige Pflanze eher weg als viele kleine', () => {
    const { leftOut } = plan([
      'kuerbis',
      'tomate',
      'gurke',
      'kartoffel',
      'mais',
      'zwiebel',
      'moehre',
      'erbse',
    ]);
    expect(leftOut.map(({ plant }) => plant.id)).toEqual(['kuerbis']);
  });

  it('hält schlechte Nachbarn auseinander, wenn der Platz reicht', () => {
    const { wanted } = plan(['tomate', 'kartoffel']);
    expect(plantIds(wanted)).toEqual(new Set(['tomate', 'kartoffel']));
    const relations = wanted.flatMap((planting) => neighboursOf(planting, wanted));
    expect(relations.filter(({ relation }) => relation.kind === 'bad')).toEqual([]);
  });

  it('hält zusammen, was auf einmal ins Beet kommt', () => {
    const wishes = [
      'tomate',
      'gurke',
      'kopfsalat',
      'moehre',
      'zwiebel',
      'radieschen',
      'buschbohne',
      'erdbeere',
    ];
    const { wanted, leftOut } = plan(wishes);
    const patches = (id: string): number => wanted.filter(({ plantId }) => plantId === id).length;
    expect(leftOut).toEqual([]);
    expect(patches('erdbeere')).toBe(1);
    expect(patches('zwiebel')).toBeLessThanOrEqual(2);
  });

  it('setzt Hohes in den Norden', () => {
    const [tomato] = plan(['tomate', 'moehre']).wanted;
    expect(tomato).toMatchObject({ plantId: 'tomate', area: { y: 0 } });
  });

  it('sät Schnelles in Sätzen statt alles auf einmal', () => {
    const starts = plan(['kopfsalat', 'tomate'])
      .wanted.filter(({ plantId }) => plantId === 'kopfsalat')
      .map(({ from }) => from);
    expect(starts.length).toBeGreaterThan(1);
    for (const [index, start] of starts.slice(1).entries()) {
      expect(start - (starts[index] ?? 0)).toBeGreaterThanOrEqual(21);
    }
  });

  it('füllt Lücken nur auf Wunsch', () => {
    expect(plan(['tomate']).fillers).toEqual([]);
    const { fillers } = plan(['tomate'], { fillGaps: true });
    expect(fillers.length).toBeGreaterThan(0);
    expect(plantIds(fillers)).not.toContain('tomate');
  });

  it('kommt auch ohne Wünsche aus, wenn nur Lücken zu füllen sind', () => {
    const { wanted, fillers, leftOut } = plan([], { fillGaps: true });
    expect([...wanted, ...leftOut]).toEqual([]);
    expect(fillers.length).toBeGreaterThan(0);
  });

  it('meidet Boden, der eine Pause braucht, und nennt den Grund', () => {
    const garden = aGarden(aPlanting({ plantId: 'kartoffel', area: WHOLE_BED, ...summerOf(2026) }));
    const { wanted, leftOut } = plan(['tomate', 'moehre'], { garden });
    expect(plantIds(wanted)).toEqual(new Set(['moehre']));
    expect(leftOut[0]?.reason).toContain('2026 stand hier Kartoffel');
  });

  it('plant um Vorhandenes herum', () => {
    const next = gardenDay(EXAMPLE_YEAR + 1, 1);
    const [bed = BED] = EXAMPLE_GARDEN.beds;
    const request = { garden: EXAMPLE_GARDEN, bed, from: next, fillGaps: true };
    expectSound(EXAMPLE_GARDEN, plan(['tomate', 'moehre', 'buschbohne'], request));
  });

  it('beginnt mitten im Jahr nicht in der Vergangenheit', () => {
    const { wanted, leftOut } = plan(['tomate', 'feldsalat'], { from: on(1, 8) });
    expect(plantIds(wanted)).toEqual(new Set(['feldsalat']));
    expect(wanted.every(({ from }) => from >= on(1, 8) && yearOf(from) === 2027)).toBe(true);
    expect(leftOut).toMatchObject([
      { plant: { id: 'tomate' }, reason: 'Dafür ist es in diesem Jahr zu spät.' },
    ]);
  });
});
