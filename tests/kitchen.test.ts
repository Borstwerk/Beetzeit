import { describe, expect, it } from 'vitest';
import { PLANTS, SOURCES, VARIETIES } from '../src/domain/catalog';
import { DISHES } from '../src/domain/catalog/dishes';
import { FRUIT_TREES } from '../src/domain/catalog/fruitTrees';
import { KEEPING_ENTRIES, NO_JARS } from '../src/domain/catalog/keeping';
import { dishIdeas, ideasWith, nextCrop, ripeCrops } from '../src/domain/kitchen';
import { withOwnPlant } from '../src/domain/ownPlants';
import { GERMANY } from '../src/domain/region';
import type { Garden, GardenDay, SiteThing, WoodyKind } from '../src/domain/types';
import { aGarden, aPlanting, on } from './builders';

const AUGUST = on(20, 8);
const edible = PLANTS.filter(({ category }) => category !== 'companion');
const knownCrops = [...edible.map(({ id }) => id), ...Object.keys(FRUIT_TREES)];

function ripeOn(day: GardenDay, garden: Garden, today = day): string[] {
  return ripeCrops({ garden, day, today, region: GERMANY }).map(({ name }) => name);
}

function withTree(plant: WoodyKind): Garden {
  const tree: SiteThing = { id: 'baum', kind: 'tree', area: { x: 0, y: 0, w: 8, h: 8 }, plant };
  return { ...aGarden(), site: { cols: 40, rows: 40, places: {}, things: [tree] } };
}

describe('Reif ist', () => {
  it('ein Gemüse von der ersten Ernte bis zum Abräumen', () => {
    const garden = aGarden(aPlanting());
    expect(ripeOn(on(1, 6), garden)).toEqual([]);
    expect(ripeOn(AUGUST, garden)).toEqual(['Tomate']);
    expect(ripeOn(on(10, 10), garden)).toEqual(['Tomate']);
    expect(ripeOn(on(11, 10), garden)).toEqual([]);
  });

  it('auch im neuen Jahr, was im alten gesetzt wurde', () => {
    const kale = aPlanting({ plantId: 'gruenkohl', from: on(10, 7), to: on(20, 2, 2028) });
    expect(ripeOn(on(5, 1, 2028), aGarden(kale))).toEqual(['Grünkohl']);
  });

  it('nichts, was schon abgeräumt ist, aber im Rückblick schon', () => {
    const cleared = aGarden(aPlanting({ done: [{ kind: 'clear', year: 2027 }] }));
    expect(ripeOn(AUGUST, cleared)).toEqual([]);
    expect(ripeOn(AUGUST, cleared, on(1, 9))).toEqual(['Tomate']);
  });

  it('keine Blume und kein Dünger für den Boden', () => {
    const flowers = aGarden(aPlanting({ plantId: 'tagetes' }), aPlanting({ plantId: 'phacelia' }));
    expect(ripeOn(AUGUST, flowers)).toEqual([]);
  });

  it('Obst vom Baum und von der Hecke', () => {
    expect(ripeOn(on(20, 9), withTree('apple'))).toEqual(['Äpfel']);
    expect(ripeOn(on(20, 9), withTree('birch'))).toEqual([]);
    const berries = withTree('redCurrant');
    expect(ripeOn(on(25, 6), { ...berries, plantings: [] })).toEqual(['Rote Johannisbeere']);
  });

  it('jede Sorte unter dem Namen ihrer Pflanze, Eigenes unter seinem eigenen', () => {
    const [variety] = VARIETIES.filter(({ basedOn }) => basedOn === 'tomate');
    const own = { id: 'eigen', name: 'Omas Beste', basedOn: 'tomate' };
    const garden = withOwnPlant(
      aGarden(aPlanting(), aPlanting({ plantId: variety?.id ?? '' }), aPlanting({ plantId: 'eigen' })),
      own,
    );
    expect(ripeOn(AUGUST, garden)).toEqual(['Omas Beste', 'Tomate']);
  });
});

describe('Als Nächstes wird reif', () => {
  it('was noch wächst, notfalls im nächsten Jahr', () => {
    const next = (day: GardenDay, garden: Garden): string | undefined =>
      nextCrop({ garden, day, today: day, region: GERMANY })?.crop.name;
    expect(next(on(1, 6), aGarden(aPlanting()))).toBe('Tomate');
    expect(next(AUGUST, aGarden(aPlanting()))).toBeUndefined();
    expect(next(on(1, 12), withTree('apple'))).toBe('Äpfel');
  });
});

describe('Gerichte', () => {
  it('beginnen mit dem, wofür am meisten im eigenen Garten steht', () => {
    const garden = aGarden(
      aPlanting(),
      aPlanting({ plantId: 'basilikum' }),
      aPlanting({ plantId: 'zwiebel', from: on(1, 4), to: on(30, 8) }),
    );
    const [best] = dishIdeas(ripeCrops({ garden, day: AUGUST, today: AUGUST, region: GERMANY }));
    expect(best?.dish.name).toBe('Tomatensalat');
    expect(best?.missing).toEqual([]);
  });

  it('kommen nur vor, wenn die Hauptsache reif ist', () => {
    const ideas = dishIdeas([{ id: 'dill', name: 'Dill', isFruit: false, harvest: [] }]);
    const names = ideas.map(({ dish }) => dish.name);
    expect(names).toContain('Kräuterquark');
    expect(names).not.toContain('Gurkensalat');
  });

  it('zeigen zu einer Ernte zuerst, wo sie die Hauptsache ist', () => {
    const tomato = { id: 'tomate', name: 'Tomate', isFruit: false, harvest: [] };
    const ideas = dishIdeas([tomato, { id: 'petersilie', name: 'Petersilie', isFruit: false, harvest: [] }]);
    const names = ideasWith(tomato, ideas).map(({ dish }) => dish.name);
    expect(names[0]).toBe('Tomatensalat');
    expect(names.at(-1)).toBe('Rührei mit Grün');
    expect(names).not.toContain('Kräuterquark');
  });

  it('gibt es für alles Essbare außer Waldmeister, davon verträgt man zu wenig', () => {
    const mainIngredients = new Set(DISHES.flatMap(({ fromGarden: [main] }) => main.cropIds));
    expect(knownCrops.filter((id) => !mainIngredients.has(id))).toEqual(['waldmeister']);
  });

  it('nennen nur, was Beetzeit kennt, und heißen alle verschieden', () => {
    const used = DISHES.flatMap(({ fromGarden }) => fromGarden.flatMap(({ cropIds }) => cropIds));
    expect(used.filter((id) => !knownCrops.includes(id))).toEqual([]);
    expect(new Set(DISHES.map(({ name }) => name)).size).toBe(DISHES.length);
  });

  it('sagen bei Bohnen immer, dass sie gekocht werden', () => {
    const beans = DISHES.filter(({ fromGarden: [main] }) => main.cropIds.some((id) => id.endsWith('bohne')));
    expect(beans).not.toHaveLength(0);
    for (const { steps } of beans) expect(steps.join(' ')).toMatch(/Koch .*(mindestens|ganz weich)/);
  });
});

describe('Aufheben', () => {
  it('ist immer belegt und gilt nur für Bekanntes', () => {
    expect(KEEPING_ENTRIES.filter(([id]) => !knownCrops.includes(id))).toEqual([]);
    const ways = KEEPING_ENTRIES.map(([, way]) => way);
    for (const { sources } of [...ways, NO_JARS]) {
      expect(sources).not.toHaveLength(0);
      for (const source of sources) expect(SOURCES).toHaveProperty([source]);
    }
  });
});
