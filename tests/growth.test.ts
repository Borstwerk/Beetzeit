import { describe, expect, it } from 'vitest';
import { plantById } from '../src/domain/catalog';
import { firstHarvestDay, growthAt } from '../src/domain/growth';
import { eventsBetween, seasonEvents } from '../src/domain/season';
import { sunPosition } from '../src/domain/sun';
import { dayOf } from '../src/domain/calendar';
import { aPlanting } from './builders';

describe('Wachstum', () => {
  const tomato = plantById('tomate');
  const planting = aPlanting({ from: 137, to: 283 });

  it('zeigt außerhalb der Standzeit nichts', () => {
    expect(growthAt(tomato, planting, 136)).toBeUndefined();
    expect(growthAt(tomato, planting, 284)).toBeUndefined();
  });

  it('wird mit der Zeit nie kleiner', () => {
    let previous = 0;
    for (let day = planting.from; day <= planting.to; day++) {
      const size = growthAt(tomato, planting, day)?.size ?? 0;
      expect(size).toBeGreaterThanOrEqual(previous);
      previous = size;
    }
    expect(previous).toBe(1);
  });

  it('durchläuft Wachsen, Ernten und Vergehen', () => {
    const phases = [140, 220, 283].map((day) => growthAt(tomato, planting, day)?.phase);
    expect(phases).toEqual(['growing', 'harvest', 'fading']);
  });

  it('lässt Dauerkulturen nach dem Kalender reifen, nicht nach dem Pflanztag', () => {
    const strawberry = plantById('erdbeere');
    const bed = aPlanting({ plantId: 'erdbeere', from: 1, to: 365 });
    const ripeness = [80, dayOf(15, 6), dayOf(15, 9)].map((day) => growthAt(strawberry, bed, day)?.ripeness);
    expect(ripeness).toEqual([0, 1, 0]);
  });

  it('kennt keine Ernte, wenn die Pflanze vorher weicht', () => {
    expect(firstHarvestDay(tomato, planting)).toBe(137 + tomato.growth.daysToHarvest);
    expect(firstHarvestDay(tomato, aPlanting({ from: 137, to: 150 }))).toBeUndefined();
  });
});

describe('Gartenjahr', () => {
  it('ordnet Säen, Ernten und Abräumen nach Datum', () => {
    const events = seasonEvents([aPlanting({ plantId: 'radieschen', from: 80, to: 128 })]);
    expect(events.map((e) => [e.kind, e.day])).toEqual([
      ['sow', 80],
      ['harvest', 110],
      ['clear', 128],
    ]);
    expect(eventsBetween(events, 100, 115)).toHaveLength(1);
  });

  it('lässt Dauerkulturen weder neu pflanzen noch abräumen', () => {
    const events = seasonEvents([aPlanting({ plantId: 'erdbeere', from: 1, to: 365 })]);
    expect(events.map((e) => e.kind)).toEqual(['harvest']);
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
