import { describe, expect, it } from 'vitest';
import { PLANTS, SOURCES, plantById } from '../src/domain/catalog';
import { SEED_LIFE } from '../src/domain/catalog/seedLife';
import { readGarden, writeGarden } from '../src/domain/gardenFile';
import { isInUse, withOwnPlant } from '../src/domain/ownPlants';
import {
  growsFromSeed,
  seedPacketsOf,
  seedState,
  withSeedPacket,
  withoutSeedPacket,
} from '../src/domain/seeds';
import type { SeedPacket } from '../src/domain/types';
import { packetAdvice, packetText } from '../src/ui/seedText';
import { aGarden } from './builders';

const carrots: SeedPacket = { id: 's', plantId: 'moehre', year: 2024, plants: 200 };

describe('Samenvorrat', () => {
  it('kennt Haltbarkeiten nur mit Quelle und nur für Pflanzen, von denen es Samen gibt', () => {
    for (const [id, { years, source }] of SEED_LIFE) {
      expect(growsFromSeed(plantById(id)), id).toBe(true);
      expect(years[0], id).toBeLessThanOrEqual(years[1]);
      expect(SOURCES).toHaveProperty([source]);
    }
    const missing = PLANTS.filter((plant) => growsFromSeed(plant) && !SEED_LIFE.has(plant.id));
    expect(missing.length).toBeLessThan(30);
  });

  it('bietet nur an, was aus Samen wächst', () => {
    const fromSeed = ['moehre', 'tomate', 'kartoffel', 'suesskartoffel', 'erdbeere'].filter((id) =>
      growsFromSeed(plantById(id)),
    );
    expect(fromSeed).toEqual(['moehre', 'tomate']);
  });

  it('hält Samen erst für gut, dann für fraglich, dann für zu alt', () => {
    expect([2027, 2028, 2029].map((year) => seedState(carrots, year))).toEqual(['good', 'test', 'old']);
  });

  it('rät ohne Angabe zur Pflanze ab dem zweiten Jahr zum Test, aber nie zum Wegwerfen', () => {
    const unknown = { ...carrots, plantId: 'phacelia' };
    expect([2025, 2026, 2060].map((year) => seedState(unknown, year))).toEqual(['good', 'test', 'test']);
    expect(packetAdvice(unknown, 2030)).toBe('Lieber vorher testen.');
  });

  it('sagt, von wann die Samen sind und was zu tun ist', () => {
    expect(packetText(carrots)).toBe('von 2024, für 200 Pflanzen');
    expect(packetAdvice(carrots, 2028)).toBe('Lieber vorher testen. Halten höchstens bis 2028.');
  });

  it('lässt sich ändern, löschen, sichern und wieder laden', () => {
    const garden = withSeedPacket(withSeedPacket(aGarden(), carrots), { ...carrots, year: 2025 });
    expect(seedPacketsOf(garden)).toEqual([{ ...carrots, year: 2025 }]);
    expect(seedPacketsOf(readGarden(writeGarden(garden)))).toEqual(seedPacketsOf(garden));
    expect(seedPacketsOf(withoutSeedPacket(garden, 's'))).toEqual([]);
    const broken = writeGarden(garden).replace('2025', '"gestern"');
    expect(() => readGarden(broken)).toThrow('beschädigt');
  });

  it('hält eigene Sorten fest, solange Samen davon da sind', () => {
    const own = { id: 'eigen-1', name: 'Harzfeuer', basedOn: 'tomate' };
    const garden = withSeedPacket(withOwnPlant(aGarden(), own), { ...carrots, plantId: own.id });
    expect(isInUse(garden, own.id)).toBe(true);
    expect(seedState({ ...carrots, plantId: own.id }, 2027)).toBe('good');
    const renamed = withOwnPlant(garden, { ...own, id: 'eigen-2' }, own.id);
    expect(seedPacketsOf(renamed)[0]?.plantId).toBe('eigen-2');
  });
});
