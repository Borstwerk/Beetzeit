import { describe, expect, it } from 'vitest';
import data from '../src/data/places.json';
import { DAYS_PER_YEAR, dayOf, yearOf } from '../src/domain/calendar';
import { PLANTS, plantById } from '../src/domain/catalog';
import { firstHarvestDay } from '../src/domain/growth';
import { findPlaces, nearestPlaces } from '../src/domain/places';
import {
  GERMANY,
  NATURE_SEASONS,
  localDay,
  localPlantingDay,
  natureSeasonAt,
  readRegion,
  writeRegion,
  type Region,
} from '../src/domain/region';
import { schedulePlant } from '../src/domain/schedule';
import { aPlanting, on } from './builders';

const ALWAYS = { from: -Infinity, to: Infinity };

/** Eine Region, in der Frühling und Sommer um so viele Tage verschoben sind. Der Spätherbst bleibt. */
function aRegion(shift: number): Region {
  return { name: 'Testort', starts: GERMANY.starts.map((day, index) => (index < 8 ? day + shift : day)) };
}

function startOf(plantId: string, region: Region, month: number): number {
  const schedule = schedulePlant(plantById(plantId), on(1, month), ALWAYS, region);
  if ('reason' in schedule) throw new Error(schedule.reason);
  return schedule.period.from;
}

describe('Ortsliste des Wetterdienstes', () => {
  it('enthält für jeden Ort alle Jahreszeiten in der richtigen Reihenfolge', () => {
    expect(data.places.length).toBeGreaterThan(1000);
    const broken = data.places.filter((place) => !readRegion(writeRegion(place)));
    expect(broken).toEqual([]);
  });

  it('gehört zu den Durchschnittswerten im Programm', () => {
    expect(data.average).toEqual(GERMANY.starts);
  });

  it('zeigt den Frühling am Rhein früher als im Bayerischen Wald', () => {
    const blossom = (name: string) => data.places.find((place) => place.name === name)?.starts[2] ?? NaN;
    expect(blossom('Lahr')).toBeLessThan(blossom('Regen'));
  });
});

describe('Naturuhr', () => {
  it('kennt jeden Beginn und den Winter an beiden Enden des Jahres', () => {
    const names = [on(1, 1), on(2, 2), on(21, 4), on(22, 4), on(31, 12)].map(
      (day) => natureSeasonAt(GERMANY, day).season.name,
    );
    expect(names).toEqual(['Winter', 'Vorfrühling', 'Erstfrühling', 'Vollfrühling', 'Winter']);
    expect(yearOf(natureSeasonAt(GERMANY, on(1, 1)).start)).toBe(2026);
  });

  it('nennt die Abweichung vom deutschen Durchschnitt', () => {
    expect(natureSeasonAt(aRegion(-8), on(14, 4))).toEqual({
      season: NATURE_SEASONS[2],
      start: on(14, 4),
      shift: -8,
    });
  });
});

describe('Termine in der Region', () => {
  it('bleiben im deutschen Durchschnitt, wie der Katalog sie nennt', () => {
    for (let day = 1; day <= DAYS_PER_YEAR; day++) expect(localDay(GERMANY, day)).toBe(day);
  });

  it('behalten für jeden Ort ihre Reihenfolge', () => {
    for (const place of data.places) {
      for (let day = 2; day <= DAYS_PER_YEAR; day++) {
        if (localDay(place, day) < localDay(place, day - 1)) throw new Error(`${place.name}, Tag ${day}`);
      }
    }
  });

  it('gehen im Frühling mit der Natur', () => {
    expect(startOf('kopfsalat', aRegion(-8), 4)).toBe(on(15, 4) - 8);
    expect(startOf('kopfsalat', aRegion(10), 4)).toBe(on(15, 4) + 10);
  });

  it('warten bei Frostempfindlichem auch in milden Gegenden', () => {
    expect(startOf('tomate', aRegion(-10), 5)).toBe(on(15, 5));
    expect(startOf('tomate', aRegion(10), 5)).toBe(on(15, 5) + 10);
    expect(localPlantingDay(aRegion(-10), dayOf(1, 5), 5)).toBe(dayOf(1, 5));
  });

  it('beginnen auch in milden Gegenden nicht vor März', () => {
    const pea = plantById('erbse');
    const february = { from: on(1, 2), to: Infinity };
    expect(schedulePlant(pea, on(1, 2), february, aRegion(-30))).toMatchObject({
      period: { from: on(1, 3) },
    });
  });

  it('bleiben im Herbst gleich', () => {
    expect(startOf('feldsalat', aRegion(10), 8)).toBe(startOf('feldsalat', GERMANY, 8));
  });

  it('verschieben auch die Ernte der Dauerkulturen', () => {
    const strawberry = aPlanting({ plantId: 'erdbeere', from: on(20, 7, 2026), to: on(31, 12) });
    const harvest = (region: Region) => firstHarvestDay(plantById('erdbeere'), strawberry, 2027, region);
    expect(harvest(aRegion(9))).toBe(on(15, 5) + 9);
  });

  it('lassen an jedem Ort jede Pflanze zu', () => {
    const blossom = (region: Region): number => region.starts[2] ?? 0;
    const sorted = [...data.places].sort((a, b) => blossom(a) - blossom(b));
    for (const region of [...sorted.slice(0, 20), ...sorted.slice(-20)]) {
      const failed = PLANTS.filter((plant) => 'reason' in schedulePlant(plant, on(1, 1), ALWAYS, region)).map(
        (plant) => plant.id,
      );
      expect(failed, region.name).toEqual([]);
    }
  });
});

describe('Ort finden', () => {
  it('über den Namen, Treffer am Anfang zuerst', () => {
    const [first] = findPlaces(data.places, ' lüneb', 5);
    expect(first?.name).toMatch(/^Lüneburg/);
    expect(findPlaces(data.places, '', 5)).toEqual([]);
    expect(findPlaces(data.places, 'a', 5)).toHaveLength(5);
  });

  it('über die Lage', () => {
    const [nearest] = nearestPlaces(data.places, { lat: 48.33, lon: 7.88 }, 3);
    expect(nearest?.name).toBe('Lahr');
  });
});

describe('Gespeicherte Region', () => {
  it.each([
    ['nichts', ''],
    ['kein Objekt', '[]'],
    ['ohne Namen', JSON.stringify({ name: '', starts: GERMANY.starts })],
    ['zu wenige Tage', JSON.stringify({ name: 'Ort', starts: [33, 80] })],
    ['falsche Reihenfolge', JSON.stringify({ name: 'Ort', starts: GERMANY.starts.toReversed() })],
    ['kein Datum', JSON.stringify({ name: 'Ort', starts: GERMANY.starts.map(String) })],
  ])('verwirft Unlesbares: %s', (_, text) => {
    expect(readRegion(text)).toBeUndefined();
  });
});
