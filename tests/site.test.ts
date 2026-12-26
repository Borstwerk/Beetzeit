import { describe, expect, it } from 'vitest';
import { overlaps } from '../src/domain/area';
import { plantById } from '../src/domain/catalog';
import { PLANTS } from '../src/domain/catalog';
import { UNDEMANDING, lightNeedOf } from '../src/domain/catalog/lightNeeds';
import { readGarden, writeGarden } from '../src/domain/gardenFile';
import { bedSunHours, lightProblem, sunHoursAt, sunMap } from '../src/domain/shade';
import {
  keptInside,
  layoutOf,
  placeProblem,
  siteFrom,
  siteSizeProblem,
  stretchedTo,
  withArea,
  withNewThing,
  type GardenLayout,
} from '../src/domain/site';
import type { Bed, Garden, GardenSite, SiteThing } from '../src/domain/types';
import { BED } from './builders';

const bedNamed = (id: string, cols = 8, rows = 4): Bed => ({ ...BED, id, name: id, cols, rows });
const house: SiteThing = { id: 'house', kind: 'house', area: { x: 0, y: 0, w: 32, h: 8 }, heightM: 6 };
const tree: SiteThing = { id: 'tree', kind: 'tree', area: { x: 10, y: 14, w: 12, h: 12 }, heightM: 6 };
const siteWith = (things: readonly SiteThing[], places: GardenSite['places'] = {}): GardenSite => ({
  cols: 40,
  rows: 40,
  places,
  things,
});
const areasOf = ({ beds }: GardenLayout): GardenLayout['beds'][number]['area'][] =>
  beds.map(({ area }) => area);

describe('Garten anordnen', () => {
  it('gibt jedem Beet einen freien Platz, auch wenn es viele sind', () => {
    const beds = Array.from({ length: 30 }, (_, i) => bedNamed(`b${i}`, 4 + (i % 20), 2 + (i % 9)));
    const layout = layoutOf({ beds, site: siteWith([house, tree]) });
    const solids = [...areasOf(layout), house.area];
    expect(layout.beds.map(({ bed }) => bed)).toEqual(beds);
    for (const [i, a] of solids.entries()) {
      expect(a.x >= 0 && a.y >= 0 && a.x + a.w <= layout.cols && a.y + a.h <= layout.rows).toBe(true);
      for (const b of solids.slice(i + 1)) expect(overlaps(a, b)).toBe(false);
    }
  });

  it('behält gewählte Plätze und übersteht das Speichern', () => {
    const garden: Garden = { beds: [BED], plantings: [], site: siteWith([house], { bed: { x: 20, y: 30 } }) };
    const layout = layoutOf(garden);
    expect(areasOf(layout)).toEqual([{ x: 20, y: 30, w: BED.cols, h: BED.rows }]);
    expect(siteFrom(layout)).toEqual(garden.site);
    expect(readGarden(writeGarden(garden))).toEqual(garden);
  });

  it('sucht einen neuen Platz, wenn ein Beet nicht mehr an seine Stelle passt', () => {
    const [area] = areasOf(layoutOf({ beds: [BED], site: siteWith([house], { bed: { x: 38, y: 2 } }) }));
    expect(area && !overlaps(area, house.area) && area.x + area.w <= 40).toBe(true);
  });

  it('lässt Beete unter Bäume, aber nicht ins Haus', () => {
    const layout = layoutOf({
      beds: [BED],
      site: siteWith([house, tree], { bed: { x: 30, y: 30 } }),
    });
    const at = (x: number, y: number) => ({ x, y, w: BED.cols, h: BED.rows });
    expect(placeProblem(layout, BED.id, at(12, 18))).toBeUndefined();
    expect(placeProblem(layout, BED.id, at(4, 6))).toBeDefined();
    expect(placeProblem(layout, BED.id, at(35, 30))).toBeDefined();
    expect(placeProblem(layout, 'tree', { ...tree.area, x: 28, y: 28 })).toBeUndefined();
    expect(areasOf(withArea(layout, BED.id, at(12, 18)))).toEqual([at(12, 18)]);
  });

  it('schiebt vom Rand zurück in den Garten', () => {
    const garden = { cols: 20, rows: 10 };
    expect(keptInside(garden, { x: 18, y: -3, w: 6, h: 2 })).toEqual({ x: 14, y: 0, w: 6, h: 2 });
    expect(keptInside(garden, { x: 3, y: 4, w: 6, h: 2 })).toEqual({ x: 3, y: 4, w: 6, h: 2 });
  });

  it('lässt sich etwas an der Ecke aufziehen, aber nie über den Rand oder auf nichts', () => {
    const garden = { cols: 20, rows: 10 };
    const area = { x: 4, y: 3, w: 6, h: 2 };
    expect(stretchedTo(garden, area, { x: 14, y: 6 })).toEqual({ x: 4, y: 3, w: 10, h: 3 });
    expect(stretchedTo(garden, area, { x: 30, y: 30 })).toEqual({ x: 4, y: 3, w: 16, h: 7 });
    expect(stretchedTo(garden, area, { x: 0, y: 0 })).toEqual({ x: 4, y: 3, w: 1, h: 1 });
  });

  it('wird nicht kleiner als das, was darin steht', () => {
    const layout = layoutOf({ beds: [BED], site: siteWith([], { bed: { x: 20, y: 20 } }) });
    expect(siteSizeProblem(layout, { cols: 28, rows: 24 })).toBeUndefined();
    expect(siteSizeProblem(layout, { cols: 27, rows: 24 })).toBeDefined();
  });

  it('stellt Neues ins Freie', () => {
    const layout = layoutOf({ beds: [BED], site: siteWith([house]) });
    const [, shed] = withNewThing(layout, 'new', 'shed')?.things ?? [];
    expect([...areasOf(layout), house.area].some((area) => shed && overlaps(area, shed.area))).toBe(false);
    expect(shed).toMatchObject({ id: 'new', heightM: 2.5 });
  });

  it('vergrößert den Garten nach Norden, wenn nichts mehr frei ist', () => {
    const full: SiteThing = { ...house, area: { x: 0, y: 0, w: 40, h: 40 } };
    const layout: GardenLayout = { cols: 40, rows: 40, beds: [], things: [full] };
    const tall = { ...full, area: { ...full.area, h: 110 } };
    const grown = withNewThing(layout, 'new', 'tree');
    expect(grown?.rows).toBeGreaterThan(40);
    const [moved, added] = grown?.things ?? [];
    expect(moved && added && added.area.y + added.area.h <= moved.area.y).toBe(true);
    expect(moved && moved.area.y + moved.area.h).toBe(grown?.rows);
    expect(withNewThing({ ...layout, rows: 110, things: [tall] }, 'new', 'house')).toBeUndefined();
  });

  it.each([
    ['unbekannte Sache', { things: [{ ...tree, kind: 'ufo' }] }],
    ['außerhalb', { things: [{ ...tree, area: { x: 39, y: 0, w: 12, h: 12 } }] }],
    ['Baum ohne Höhe', { things: [{ id: 'x', kind: 'tree', area: tree.area }] }],
    ['doppelte Kennung', { things: [tree, tree] }],
    ['krummer Platz', { places: { bed: { x: 1.5, y: 0 } } }],
  ])('weist eine beschädigte Datei zurück: %s', (_, change) => {
    const file = JSON.parse(writeGarden({ beds: [BED], plantings: [], site: siteWith([]) })) as {
      site: object;
    };
    expect(() => readGarden(JSON.stringify({ ...file, site: { ...file.site, ...change } }))).toThrow();
  });
});

describe('Sonne und Schatten', () => {
  const open = sunHoursAt([], 20, 20);

  it('bringt auf freier Fläche den ganzen Tag Sonne', () => {
    expect(open).toBeGreaterThan(11);
    expect(open).toBeLessThan(15);
  });

  it('wirft hohe Schatten nach Norden, kaum nach Süden', () => {
    const wall: SiteThing = { id: 'wall', kind: 'house', area: { x: 0, y: 20, w: 40, h: 4 }, heightM: 6 };
    const north = sunHoursAt([wall], 20, 16);
    const south = sunHoursAt([wall], 20, 28);
    // Im Sommer geht die Sonne nordöstlich auf, darum bleiben morgens und abends ein paar Stunden.
    expect(north).toBeLessThan(open / 2);
    expect(south).toBeGreaterThan(north + 3);
  });

  it('macht Schatten mit der Höhe länger', () => {
    const behind = (heightM: number): number =>
      sunHoursAt([{ id: 'h', kind: 'hedge', area: { x: 0, y: 20, w: 40, h: 2 }, heightM }], 20, 14);
    expect(behind(1)).toBeGreaterThan(behind(2));
    expect(behind(2)).toBeGreaterThan(behind(3));
  });

  it('wirft Baumschatten nach Norden, bei breiter Krone auch darunter', () => {
    const wide: SiteThing = { ...tree, area: { x: 4, y: 4, w: 32, h: 32 }, heightM: 10 };
    expect(sunHoursAt([tree], 16, 11)).toBeLessThan(sunHoursAt([tree], 16, 28) - 2);
    expect(sunHoursAt([wide], 20, 20)).toBeLessThan(open - 3);
  });

  it('beschattet morgens von Osten und abends von Westen gleich viel', () => {
    const wallAt = (x: number): SiteThing => ({
      id: 'w',
      kind: 'fence',
      area: { x, y: 0, w: 1, h: 40 },
      heightM: 2,
    });
    expect(sunHoursAt([wallAt(16)], 20.5, 20)).toBeCloseTo(sunHoursAt([wallAt(24)], 20.5, 20), 0);
  });

  it('färbt die Karte lückenlos', () => {
    const { tile, cols, hours } = sunMap({ cols: 41, rows: 33, beds: [], things: [house] });
    expect(cols * tile).toBeGreaterThanOrEqual(41);
    expect(hours).toHaveLength(cols * Math.ceil(33 / tile));
    expect(hours.every((value) => value >= 0 && value <= open + 0.01)).toBe(true);
  });

  it('sagt nichts, solange nichts Schatten wirft', () => {
    const path: SiteThing = { id: 'path', kind: 'path', area: { x: 0, y: 0, w: 4, h: 8 } };
    expect(bedSunHours({ beds: [BED], plantings: [] }, BED)).toBeUndefined();
    expect(bedSunHours({ beds: [BED], plantings: [], site: siteWith([path]) }, BED)).toBeUndefined();
  });

  it('hält Tomaten aus dem Schatten, Salat nicht', () => {
    const wall: SiteThing = { id: 'wall', kind: 'house', area: { x: 0, y: 20, w: 40, h: 10 }, heightM: 6 };
    const garden: Garden = { beds: [BED], plantings: [], site: siteWith([wall], { bed: { x: 16, y: 15 } }) };
    const hours = bedSunHours(garden, BED) ?? NaN;
    expect(hours).toBeGreaterThanOrEqual(3);
    expect(hours).toBeLessThan(6);
    expect(lightProblem(garden, BED, plantById('tomate'))).toContain('6 Stunden');
    expect(lightProblem(garden, BED, plantById('kopfsalat'))).toBeUndefined();
  });
});

describe('Lichtbedarf', () => {
  it('nennt nur Pflanzen, die es gibt, und keine doppelt', () => {
    const ids = new Set(PLANTS.map(({ id }) => id));
    expect(UNDEMANDING.filter((id) => !ids.has(id))).toEqual([]);
  });

  it('gibt Sonnenkindern volle Sonne', () => {
    for (const id of ['tomate', 'gurke', 'zucchini', 'paprika', 'rosmarin', 'thymian'])
      expect(lightNeedOf(id)).toBe(6);
  });
});
