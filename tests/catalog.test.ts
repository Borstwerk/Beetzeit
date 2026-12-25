import { describe, expect, it } from 'vitest';
import { toDate } from '../src/domain/calendar';
import { FAMILIES, PLANTS, RELATIONS, SOURCES, plantById } from '../src/domain/catalog';
import { monthsIn, on, startMonths } from './builders';

describe('Pflanzenkatalog', () => {
  it('hat eindeutige Kennungen und Namen', () => {
    expect(new Set(PLANTS.map((p) => p.id)).size).toBe(PLANTS.length);
    expect(new Set(PLANTS.map((p) => p.name)).size).toBe(PLANTS.length);
  });

  it.each(PLANTS.map((plant) => [plant.name, plant] as const))('%s ist vollständig', (_, plant) => {
    expect(FAMILIES).toHaveProperty(plant.family);
    expect(plant.calendar.sow ?? plant.calendar.plantOut).toBeDefined();
    expect(plant.growth.heightCm).toBeGreaterThan(0);
    expect(plant.growth.daysToHarvest).toBeGreaterThan(0);
    expect(plant.growth.foliage).toMatch(/^#[0-9a-f]{6}$/);
    for (const month of Object.values(plant.calendar).flat()) {
      expect(month).toBeGreaterThanOrEqual(1);
      expect(month).toBeLessThanOrEqual(12);
    }
    if (plant.perennial) expect(plant.calendar.harvest).toBeDefined();
    if (plant.relationsLike) expect(plantById(plant.relationsLike).family).toBe(plant.family);
  });

  it.each(
    PLANTS.filter((plant) => !plant.perennial && plant.calendar.harvest).map((p) => [p.name, p] as const),
  )('%s reift bei üblichem Beginn in der angegebenen Erntezeit', (_, plant) => {
    const start = on(15, startMonths(plant)[0] ?? 0);
    expect(monthsIn(plant.calendar.harvest ?? [1, 12])).toContain(
      toDate(start + plant.growth.daysToHarvest).month,
    );
  });

  it('nennt für jede Aussage eine bekannte Quelle', () => {
    for (const source of PLANTS.flatMap((plant) => plant.sources)) expect(SOURCES).toHaveProperty(source);
    for (const family of Object.values(FAMILIES)) expect(SOURCES).toHaveProperty(family.source);
    for (const relation of RELATIONS) expect(SOURCES).toHaveProperty(relation.source);
  });

  it('führt jedes Pflanzenpaar nur einmal', () => {
    const pairs = RELATIONS.map((relation) => [...relation.plants].sort().join('|'));
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it('meldet unbekannte Pflanzen sofort', () => {
    expect(() => plantById('gibtsnicht')).toThrow('Unbekannte Pflanze');
  });
});
