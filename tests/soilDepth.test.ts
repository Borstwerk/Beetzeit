import { describe, expect, it } from 'vitest';
import { PLANTS, SOURCES, kindOf, plantById } from '../src/domain/catalog';
import { SOIL_NEEDS, soilNeedOf } from '../src/domain/catalog/soilNeeds';
import { plantingProblem } from '../src/domain/garden';
import { planBed } from '../src/domain/planner';
import { GERMANY } from '../src/domain/region';
import { DEEP_ENOUGH_CM, SHALLOW_DEPTHS, depthProblem } from '../src/domain/soilDepth';
import { suggestPlants } from '../src/domain/suggestions';
import type { Bed, Garden } from '../src/domain/types';
import { BED, aPlanting, on, summerOf } from './builders';
import { DEPTH_REFERENCES } from './depthReferences';

const CHECKED = PLANTS.filter((plant) => soilNeedOf(plant.id).sources.length > 0);
const POT: Bed = { id: 'bed', name: 'Eimer', kind: 'pot', cols: 2, rows: 2 };

function gardenWith(bed: Bed, ...plantings: Garden['plantings']): Garden {
  return { beds: [bed], plantings };
}

function suggestionsFor(bed: Bed, garden = gardenWith(bed)) {
  return suggestPlants({
    garden,
    bed,
    area: { x: 0, y: 0, w: 1, h: 1 },
    day: on(20, 5),
    region: GERMANY,
  });
}

describe('Erdtiefe im Katalog', () => {
  it('ist für jede Pflanze angegeben und für keine andere', () => {
    expect(Object.keys(SOIL_NEEDS).sort()).toEqual(PLANTS.map((plant) => plant.id).sort());
  });

  it('nennt nur Tiefen, die sich im Beet auch einstellen lassen', () => {
    const allowed: readonly number[] = [...SHALLOW_DEPTHS, DEEP_ENOUGH_CM];
    expect(Object.values(SOIL_NEEDS).filter(({ cm }) => !allowed.includes(cm))).toEqual([]);
  });

  it('führt genau die Quellen auf, die zu einer Pflanze etwas sagen', () => {
    for (const { id } of PLANTS) {
      const naming = DEPTH_REFERENCES.filter(({ plants }) => plants.includes(id)).map(({ source }) => source);
      expect([...soilNeedOf(id).sources].sort(), id).toEqual([...new Set(naming)].sort());
      for (const source of naming) expect(SOURCES).toHaveProperty([source]);
    }
  });

  it.each(CHECKED.map((plant) => [plant.name, plant.id] as const))(
    'liegt bei %s im Rahmen der Quellen',
    (_, id) => {
      const ranges = DEPTH_REFERENCES.filter(({ plants }) => plants.includes(id)).map(({ cm }) => cm);
      // Aus Zoll umgerechnete Untergrenzen wie 41 cm gelten als volle 40.
      const lowest = Math.floor(Math.min(...ranges.map(([min]) => min)) / 10) * 10;
      const highest = Math.max(...ranges.map(([, max]) => max));
      expect(soilNeedOf(id).cm).toBeGreaterThanOrEqual(lowest);
      expect(soilNeedOf(id).cm).toBeLessThanOrEqual(highest);
    },
  );
});

describe('Flache Erde', () => {
  const windowBox: Bed = { ...POT, cols: 4, rows: 1, depthCm: 15 };

  it('schließt aus, was dort nicht wächst, und nennt beide Tiefen', () => {
    const carrot = suggestionsFor(windowBox).find(({ plant }) => plant.id === 'moehre');
    expect(carrot).toMatchObject({
      rating: 'impossible',
      reason: 'Braucht etwa 30 cm tiefe Erde, hier sind es 15 cm.',
    });
    expect(carrot?.planting).toBeUndefined();
  });

  it.each(SHALLOW_DEPTHS)('lässt bei %i cm immer noch etwas zur Wahl, das wirklich passt', (depthCm) => {
    const bed = { ...windowBox, depthCm };
    const possible = suggestionsFor(bed).filter(({ planting }) => planting);
    expect(possible.length).toBeGreaterThan(2);
    for (const { plant } of possible) expect(soilNeedOf(kindOf(plant)).cm).toBeLessThanOrEqual(depthCm);
  });

  it('gilt auch für den fertigen Plan samt Lückenfüllern', () => {
    const bed: Bed = { ...BED, depthCm: 15 };
    const { wanted, fillers, leftOut } = planBed({
      garden: gardenWith(bed),
      bed,
      region: GERMANY,
      from: on(1, 1),
      wishes: ['tomate', 'kopfsalat'],
      fillGaps: true,
    });
    const planned = [...wanted, ...fillers];
    expect(wanted.map(({ plantId }) => plantId)).toContain('kopfsalat');
    expect(planned.filter(({ plantId }) => depthProblem(bed, plantById(plantId)))).toEqual([]);
    expect(leftOut).toEqual([
      { plant: plantById('tomate'), reason: 'Braucht etwa 40 cm tiefe Erde, hier sind es 15 cm.' },
    ]);
  });

  it('gibt es ohne Angabe nicht', () => {
    expect(PLANTS.filter((plant) => depthProblem(BED, plant))).toEqual([]);
  });
});

describe('Töpfe', () => {
  it('fassen eine große Pflanze, die im Beet mehr Platz bekäme', () => {
    const zucchini = suggestionsFor(POT).find(({ plant }) => plant.id === 'zucchini')?.planting;
    expect(zucchini?.area).toEqual({ x: 0, y: 0, w: 2, h: 2 });
    expect(zucchini && plantingProblem(gardenWith(POT), zucchini)).toBeUndefined();
    const inBed = { ...POT, kind: 'raised' as const };
    expect(suggestionsFor(inBed).find(({ plant }) => plant.id === 'zucchini')?.planting).toBeUndefined();
  });

  it('sind für eine Tomate zu klein, wenn sie nur 25 cm messen', () => {
    const tomato = suggestionsFor({ ...POT, cols: 1, rows: 1 }).find(({ plant }) => plant.id === 'tomate');
    expect(tomato?.reason).toBe('Der Topf ist dafür zu klein.');
  });

  it('brauchen keine Pause, denn die Erde ist jedes Jahr frisch', () => {
    const lastYear = aPlanting({ plantId: 'kartoffel', ...summerOf(2026) });
    const ratingIn = (bed: Bed) =>
      suggestionsFor(bed, gardenWith(bed, lastYear)).find(({ plant }) => plant.id === 'tomate')?.rating;
    expect(ratingIn(POT)).toBe('possible');
    expect(ratingIn({ ...POT, kind: 'raised' })).toBe('unfavourable');
  });
});
