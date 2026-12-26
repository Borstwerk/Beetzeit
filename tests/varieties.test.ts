import { describe, expect, it } from 'vitest';
import { PLANTS, SOURCES, VARIETIES, plantById } from '../src/domain/catalog';
import { gardenDay } from '../src/domain/calendar';
import { readGarden, writeGarden } from '../src/domain/gardenFile';
import { plantsFor, withOwnPlant } from '../src/domain/ownPlants';
import { GERMANY } from '../src/domain/region';
import { schedulePlant } from '../src/domain/schedule';
import { seasonEvents } from '../src/domain/season';
import { seedSupply } from '../src/domain/seeds';
import { suggestPlants } from '../src/domain/suggestions';
import { varietyChoice, withVariety } from '../src/domain/varieties';
import { BED, aGarden, aPlanting, on } from './builders';

const ANY_TIME = { from: -Infinity, to: Infinity };

describe('Bekannte Sorten', () => {
  it('haben eindeutige Namen und Kennungen, eine Beschreibung und eine Quelle', () => {
    const all = [...PLANTS, ...VARIETIES];
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
    expect(new Set(all.map(({ name }) => name)).size).toBe(all.length);
    for (const { about, sources } of VARIETIES) {
      expect(about).toMatch(/\.$/);
      expect(sources.length).toBeGreaterThan(0);
      for (const source of sources) expect(SOURCES).toHaveProperty([source]);
    }
  });

  it.each(VARIETIES.map(({ name, id }) => [name, id]))('%s wird rechtzeitig reif', (_, id) => {
    const plant = plantById(id);
    const schedule = schedulePlant(plant, gardenDay(2027, 1), ANY_TIME, { region: GERMANY });
    expect(schedule).toHaveProperty('period');
  });

  it('erben alles von ihrer Pflanze, was nicht anders ist', () => {
    const [potato, linda] = [plantById('kartoffel'), plantById('kartoffel-linda')];
    expect(linda.calendar).toEqual({ ...potato.calendar, harvest: [9, 10] });
    expect(linda.spacing).toEqual(potato.spacing);
    expect(linda.tip).toBe(potato.tip);
  });

  it('stehen bei den Vorschlägen, aber nicht in der Wunschliste des Planers', () => {
    const garden = aGarden();
    const area = { x: 0, y: 0, w: 2, h: 2 };
    const found = suggestPlants({ garden, bed: BED, area, day: on(20, 5), region: GERMANY });
    expect(found.map(({ plant }) => plant.id)).toContain('tomate-phantasia');
    expect(plantsFor(garden).map(({ id }) => id)).not.toContain('tomate-phantasia');
  });

  it('stehen bei ihrer Pflanze zur Wahl, zusammen mit eigenen', () => {
    const own = { id: 'eigen-1', name: 'Omas Tomate', basedOn: 'tomate' };
    const garden = withOwnPlant(aGarden(), own);
    const choice = varietyChoice(garden, aPlanting({ plantId: 'tomate-agro' })).map(({ id }) => id);
    expect(choice.slice(0, 2)).toEqual(['tomate', 'eigen-1']);
    expect(choice).toContain('tomate-agro');
    expect(varietyChoice(garden, aPlanting({ plantId: 'spinat' }))).toEqual([]);
  });

  it('bleiben so lange stehen, bis sie reif sind', () => {
    const potato = aPlanting({ plantId: 'kartoffel', from: on(20, 4), to: on(31, 7) });
    expect(withVariety(potato, 'kartoffel-annabelle').to).toBe(potato.to);
    const linda = withVariety(potato, 'kartoffel-linda');
    expect(linda.to).toBe(on(20, 4) + 130);
    expect(seasonEvents([linda], 2027, GERMANY).some(({ kind }) => kind === 'harvest')).toBe(true);
  });

  it('lassen sich sichern und wieder laden', () => {
    const garden = aGarden(aPlanting({ plantId: 'moehre-rodelika' }));
    expect(readGarden(writeGarden(garden)).plantings[0]?.plantId).toBe('moehre-rodelika');
  });

  it('passen als Samen auch dann, wenn im Beet keine Sorte genannt ist, aber nicht umgekehrt', () => {
    const packets = [{ id: 's', plantId: 'moehre-rodelika', year: 2026 }];
    const covered = (plantId: string) => seedSupply(packets, { plantId, count: 5, year: 2027 }).covered;
    expect(['moehre', 'moehre-rodelika', 'moehre-rotin'].map(covered)).toEqual([5, 5, 0]);
  });
});
