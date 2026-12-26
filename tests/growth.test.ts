import { describe, expect, it } from 'vitest';
import { OPEN_END, dayOf } from '../src/domain/calendar';
import { PLANTS, plantById } from '../src/domain/catalog';
import { firstHarvestDay, growthAt } from '../src/domain/growth';
import { GERMANY } from '../src/domain/region';
import { eventsBetween, seasonEvents, standsIn } from '../src/domain/season';
import { sunPosition } from '../src/domain/sun';
import { aPlanting, on } from './builders';

describe('Wachstum', () => {
  const tomato = plantById('tomate');
  const planting = aPlanting();

  it('zeigt außerhalb der Standzeit nichts', () => {
    expect(growthAt(tomato, planting, planting.from - 1, GERMANY)).toBeUndefined();
    expect(growthAt(tomato, planting, planting.to + 1, GERMANY)).toBeUndefined();
  });

  it('wird mit der Zeit nie kleiner', () => {
    let previous = 0;
    for (let day = planting.from; day <= planting.to; day++) {
      const size = growthAt(tomato, planting, day, GERMANY)?.size ?? 0;
      expect(size).toBeGreaterThanOrEqual(previous);
      previous = size;
    }
    expect(previous).toBe(1);
  });

  it('durchläuft Wachsen, Ernten und Vergehen', () => {
    const phases = [on(20, 5), on(8, 8), planting.to].map(
      (day) => growthAt(tomato, planting, day, GERMANY)?.phase,
    );
    expect(phases).toEqual(['growing', 'harvest', 'fading']);
  });

  it('kennt keine Ernte, wenn die Pflanze vorher weicht', () => {
    expect(firstHarvestDay(tomato, planting, 2027, GERMANY)).toBe(
      planting.from + tomato.growth.daysToHarvest,
    );
    expect(firstHarvestDay(tomato, aPlanting({ to: on(30, 5) }), 2027, GERMANY)).toBeUndefined();
  });

  it('erntet Knoblauch erst im Jahr nach dem Stecken', () => {
    const garlic = aPlanting({ plantId: 'knoblauch', from: on(1, 10, 2026), to: on(20, 7) });
    expect(firstHarvestDay(plantById('knoblauch'), garlic, 2026, GERMANY)).toBeUndefined();
    expect(firstHarvestDay(plantById('knoblauch'), garlic, 2027, GERMANY)).toBeDefined();
  });
});

describe('Dauerkulturen', () => {
  const strawberry = plantById('erdbeere');
  const planting = aPlanting({ plantId: 'erdbeere', from: on(20, 7, 2026), to: OPEN_END });

  it('reifen nach dem Kalender, nicht nach dem Pflanztag', () => {
    const days = [on(20, 3), on(15, 6), on(15, 9)];
    expect(days.map((day) => growthAt(strawberry, planting, day, GERMANY)?.ripeness)).toEqual([0, 1, 0]);
  });

  it('tragen im Pflanzjahr nicht mehr, wenn die Erntezeit schon läuft', () => {
    expect(firstHarvestDay(strawberry, planting, 2026, GERMANY)).toBeUndefined();
    expect(growthAt(strawberry, planting, on(25, 7, 2026), GERMANY)?.phase).toBe('growing');
    expect(firstHarvestDay(strawberry, planting, 2027, GERMANY)).toBe(on(15, 5));
  });

  it('werden in Folgejahren weder neu gepflanzt noch abgeräumt', () => {
    const kinds = seasonEvents([planting], 2027, GERMANY).map((event) => event.kind);
    expect(kinds).toContain('harvest');
    expect(kinds.filter((kind) => ['sow', 'plantOut', 'clear'].includes(kind))).toEqual([]);
    expect(standsIn(planting, 2040)).toBe(true);
    expect(standsIn(planting, 2025)).toBe(false);
  });
});

describe('Winterruhe', () => {
  const currant = plantById('johannisbeere');
  const planting = aPlanting({ plantId: 'johannisbeere', from: on(1, 4, 2024), to: OPEN_END });
  const stateOn = (day: number, month: number, plant = currant) =>
    growthAt(plant, { ...planting, plantId: plant.id }, on(day, month), GERMANY);

  it('lässt im Herbst das Laub gelb werden und fallen, im Frühling kommt neues', () => {
    expect(stateOn(1, 9)).toMatchObject({ foliage: 1, fading: 0 });
    expect(stateOn(25, 10)?.fading).toBeGreaterThan(0.5);
    expect(stateOn(10, 1)).toMatchObject({ foliage: 0, phase: 'resting' });
    expect(stateOn(15, 5)).toMatchObject({ foliage: 1, fading: 0, phase: 'growing' });
  });

  it('nimmt immergrünen Pflanzen kein Laub', () => {
    expect(stateOn(10, 1, plantById('rosmarin'))).toMatchObject({ foliage: 1, fading: 0 });
  });

  it('beginnt bei Bärlauch schon im Sommer', () => {
    expect(stateOn(1, 5, plantById('baerlauch'))?.foliage).toBe(1);
    expect(stateOn(10, 8, plantById('baerlauch'))).toMatchObject({ foliage: 0, phase: 'resting' });
  });

  it.each(PLANTS.filter(({ perennial }) => perennial).map((plant) => [plant.name, plant] as const))(
    'verändert %s über den Jahreswechsel nicht sprunghaft',
    (_, plant) => {
      const states = [stateOn(31, 12, plant), growthAt(plant, planting, on(1, 1, 2028), GERMANY)];
      const [before, after] = states.map((state) => (state?.size ?? 0) + (state?.foliage ?? 0));
      expect(after).toBeCloseTo(before ?? NaN, 1);
    },
  );
});

describe('Gartenjahr', () => {
  it('ordnet Säen, Ernten und Abräumen nach Datum', () => {
    const from = on(20, 3);
    const events = seasonEvents([aPlanting({ plantId: 'radieschen', from, to: from + 48 })], 2027, GERMANY);
    expect(events.map((event) => [event.kind, event.day - from])).toEqual([
      ['sow', 0],
      ['harvest', 30],
      ['clear', 48],
    ]);
    expect(eventsBetween(events, from + 20, from + 35)).toHaveLength(1);
  });
});

describe('Sonnenstand', () => {
  it('trifft die Mittagshöhe zur Sonnenwende', () => {
    const summer = sunPosition(dayOf(21, 6), 12, 51);
    expect(summer.altitude).toBeCloseTo(62.4, 0);
    expect(summer.azimuth).toBeCloseTo(180, 0);
    expect(sunPosition(dayOf(21, 12), 12, 51).altitude).toBeCloseTo(15.6, 0);
  });

  it('steht vormittags im Osten und nachmittags im Westen', () => {
    expect(sunPosition(dayOf(21, 3), 9, 51).azimuth).toBeLessThan(180);
    expect(sunPosition(dayOf(21, 3), 15, 51).azimuth).toBeGreaterThan(180);
  });
});
