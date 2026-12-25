import { describe, expect, it } from 'vitest';
import { PLANTS, plantById } from '../src/domain/catalog';
import { toDate } from '../src/domain/calendar';
import { plantingProblem } from '../src/domain/garden';
import { GERMANY } from '../src/domain/region';
import { gapAround, schedulePlant } from '../src/domain/schedule';
import { suggestPlants } from '../src/domain/suggestions';
import type { Garden, GardenDay } from '../src/domain/types';
import { BED, aGarden, aPlanting, on, startMonths, summerOf } from './builders';

const FIELD = { x: 3, y: 1, w: 1, h: 1 };

function suggestionFor(plantId: string, garden: Garden, day: GardenDay, area = FIELD) {
  const suggestion = suggestPlants({ garden, bed: BED, area, day, region: GERMANY }).find(
    ({ plant }) => plant.id === plantId,
  );
  if (!suggestion) throw new Error(`Kein Vorschlag für ${plantId}`);
  return suggestion;
}

describe('Zeitraum finden', () => {
  it('kennt die Lücke zwischen zwei Pflanzungen', () => {
    const early = aPlanting({ from: on(1, 3), to: on(30, 4) });
    const late = aPlanting({ from: on(1, 9), to: on(30, 11) });
    expect(gapAround(on(1, 6), [early, late])).toEqual({ from: on(1, 5), to: on(31, 8) });
    expect(gapAround(on(1, 4), [early, late])).toBeUndefined();
  });

  it('pflanzt später, wenn der Platz erst später frei wird', () => {
    const gap = { from: on(1, 6), to: Infinity };
    expect(schedulePlant(plantById('tomate'), on(15, 6), gap, { region: GERMANY })).toMatchObject({
      period: { from: on(1, 6) },
    });
  });

  it('nennt den Grund, wenn die Zeit nicht reicht', () => {
    const gap = { from: -Infinity, to: on(1, 7) };
    expect(schedulePlant(plantById('tomate'), on(15, 6), gap, { region: GERMANY })).toEqual({
      reason: 'Die Zeit reicht hier nicht bis zur Ernte.',
    });
  });

  it('nimmt die zweite Saatzeit, wenn die erste vorbei ist', () => {
    const always = { from: -Infinity, to: Infinity };
    const spinach = plantById('spinat');
    expect(schedulePlant(spinach, on(1, 4), always, { region: GERMANY })).toMatchObject({
      period: { from: on(15, 3) },
    });
    expect(schedulePlant(spinach, on(1, 7), always, { region: GERMANY })).toMatchObject({
      period: { from: on(15, 8) },
    });
  });

  it('beginnt am betrachteten Tag, wenn die Pflanze sonst längst abgeräumt wäre', () => {
    const always = { from: -Infinity, to: Infinity };
    expect(schedulePlant(plantById('radieschen'), on(20, 6), always, { region: GERMANY })).toMatchObject({
      period: { from: on(20, 6) },
    });
  });
});

describe('Pflanzvorschläge', () => {
  it.each(PLANTS.map((plant) => [plant.name, plant] as const))(
    '%s bekommt im leeren Beet einen gültigen Platz zur richtigen Zeit',
    (_, plant) => {
      const { planting } = suggestionFor(plant.id, aGarden(), on(15, 6));
      if (!planting) throw new Error('Kein Platz gefunden');
      expect(plantingProblem(aGarden(), planting)).toBeUndefined();

      expect(startMonths(plant)).toContain(toDate(planting.from).month);
      expect(planting.to - planting.from).toBeGreaterThanOrEqual(plant.growth.daysToHarvest);
      const { x, y, w, h } = planting.area;
      expect(FIELD.x >= x && FIELD.x < x + w && FIELD.y >= y && FIELD.y < y + h).toBe(true);
    },
  );

  it('stellt gute Nachbarn nach vorn und nennt den Grund', () => {
    const tomato = aPlanting({ area: { x: 1, y: 0, w: 2, h: 2 } });
    const basil = suggestionFor('basilikum', aGarden(tomato), on(15, 6));
    expect(basil.rating).toBe('good');
    expect(basil.reason).not.toBe('');
    const [first] = suggestPlants({
      garden: aGarden(tomato),
      bed: BED,
      area: FIELD,
      day: on(15, 6),
      region: GERMANY,
    });
    expect(first?.rating).toBe('good');
  });

  it('warnt, wenn der Boden eine Pause braucht', () => {
    const wholeBed = { x: 0, y: 0, w: BED.cols, h: BED.rows };
    const potato = aPlanting({ plantId: 'kartoffel', area: wholeBed, ...summerOf(2026) });
    const tomato = suggestionFor('tomate', aGarden(potato), on(15, 6));
    expect(tomato.rating).toBe('unfavourable');
    expect(tomato.reason).toContain('2026 stand hier Kartoffel');
  });

  it('rückt große Pflanzen so, dass sie zwischen die anderen passen', () => {
    const right = aPlanting({ plantId: 'mangold', area: { x: 4, y: 0, w: 4, h: 4 } });
    const { planting } = suggestionFor('tomate', aGarden(right), on(15, 6));
    expect(planting?.area.x).toBe(2);
  });

  it('füllt eine aufgezogene Fläche mit ganzen Pflanzen', () => {
    const { planting } = suggestionFor('tomate', aGarden(), on(15, 6), { x: 0, y: 0, w: 5, h: 2 });
    expect(planting?.area).toEqual({ x: 0, y: 0, w: 4, h: 2 });
  });
});
