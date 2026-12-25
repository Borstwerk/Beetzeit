import { describe, expect, it } from 'vitest';
import { PLANTS, SOURCES } from '../src/domain/catalog';
import { HANDLING } from '../src/domain/catalog/handling';

describe('Handgriffe', () => {
  it('gibt es für jede Pflanze im Katalog und für keine andere', () => {
    expect(Object.keys(HANDLING).sort()).toEqual(PLANTS.map((plant) => plant.id).sort());
  });

  it.each(PLANTS.map((plant) => [plant.name, plant] as const))('passen bei %s zum Kalender', (_, plant) => {
    const handling = HANDLING[plant.id];
    // Was laut Kalender gepflanzt wird, darf keine Anleitung zum Säen bekommen, und umgekehrt.
    expect(handling?.start.kind === 'seed').toBe(plant.calendar.plantOut === undefined);
    expect(handling?.ready).not.toHaveLength(0);
    for (const source of handling?.sources ?? []) expect(SOURCES).toHaveProperty([source]);
  });
});
