import { describe, expect, it } from 'vitest';
import { careJobsOf } from '../src/domain/catalog/care';
import { FRUIT_TREES } from '../src/domain/catalog/fruitTrees';
import { WOODY_PLANTS, woodyKindsFor } from '../src/domain/catalog/woodyPlants';
import { SOURCES, plantById } from '../src/domain/catalog';
import { DAYS_PER_YEAR, OPEN_END, formatDay, gardenDay } from '../src/domain/calendar';
import { bedIdsOf, gardenChoresBetween, isChoreDone, overdueGardenChores } from '../src/domain/chores';
import {
  partnerAdvice,
  woodyChoresIn,
  withPastWoodyChoresDone,
  withWoodyChoreDone,
} from '../src/domain/woodyPlants';
import { readGarden, writeGarden } from '../src/domain/gardenFile';
import { firstHarvestDay } from '../src/domain/growth';
import { GERMANY } from '../src/domain/region';
import { withPlant } from '../src/domain/site';
import type { FruitTreeKind, Garden, GardenDay, SiteThing, WoodyKind } from '../src/domain/types';
import { openTasks, tasksByMonth } from '../src/domain/yearPlan';
import { calendarEntry } from '../src/ui/reminderText';
import { taskText } from '../src/ui/wording';
import { BED, aGarden, aPlanting, on } from './builders';

const FRUIT_KINDS = Object.keys(FRUIT_TREES) as FruitTreeKind[];
const KINDS = Object.keys(WOODY_PLANTS) as WoodyKind[];

let nextId = 1;
const aTree = (plant?: WoodyKind): SiteThing => ({
  id: `baum${nextId++}`,
  kind: 'tree',
  area: { x: 0, y: 0, w: 8, h: 8 },
  heightM: 3,
  ...(plant ? { plant } : {}),
});
const aHedge = (plant?: WoodyKind): SiteThing => ({
  id: `hecke${nextId++}`,
  kind: 'hedge',
  area: { x: 0, y: 10, w: 16, h: 2 },
  heightM: 1,
  ...(plant ? { plant } : {}),
});
const gardenWith = (...things: readonly SiteThing[]): Garden => ({
  ...aGarden(),
  site: { cols: 40, rows: 40, places: {}, things },
});
const namesOfYear = (garden: Garden): string[] =>
  woodyChoresIn(garden, 2027, GERMANY).map((chore) => `${formatDay(chore.day)}: ${taskText(chore)}`);
const overdueOn = (garden: Garden, today: GardenDay): string[] =>
  overdueGardenChores({ garden, beds: [BED], region: GERMANY }, today, today).map(taskText);

describe('Daten der Bäume und Hecken', () => {
  it.each(KINDS)('%s: jede Arbeit hat Schritte, Quellen und endet im selben Jahr', (kind) => {
    const { jobs } = WOODY_PLANTS[kind];
    for (const { steps, sources, start, days } of Object.values(jobs)) {
      expect(steps.length).toBeGreaterThan(0);
      expect(sources.length).toBeGreaterThan(0);
      for (const source of sources) expect(SOURCES).toHaveProperty([source]);
      expect(start + days).toBeLessThanOrEqual(DAYS_PER_YEAR);
    }
  });

  it.each(FRUIT_KINDS)('%s: geerntet wird nach der Blüte', (kind) => {
    const { blossom, jobs } = FRUIT_TREES[kind];
    expect(jobs.harvest?.start).toBeGreaterThan(blossom.start + blossom.days);
  });

  it('ist jede Art entweder Baum oder Hecke, und Zäune haben keine', () => {
    expect([...woodyKindsFor('tree'), ...woodyKindsFor('hedge')].sort()).toEqual([...KINDS].sort());
    expect(woodyKindsFor('fence')).toEqual([]);
  });

  it('behandelt eine Beerenhecke wie den Strauch im Beet', () => {
    const { jobs } = WOODY_PLANTS.redCurrant;
    const bush = plantById('johannisbeere');
    const planting = aPlanting({ plantId: bush.id, from: gardenDay(2020, 300), to: OPEN_END });
    const harvest = firstHarvestDay(bush, planting, 2027, GERMANY);
    expect(harvest).toBe(gardenDay(2027, jobs.harvest?.start ?? 0));
    for (const { kind, start } of careJobsOf(bush.id)) expect(jobs[kind]?.start).toBe(start);
  });

  it('schneidet Kirschen und Pflaumen erst nach der Ernte', () => {
    for (const kind of ['sweetCherry', 'sourCherry', 'plum', 'apricot'] as const) {
      const { cut, harvest } = FRUIT_TREES[kind].jobs;
      expect(cut?.start).toBeGreaterThan(harvest?.start ?? DAYS_PER_YEAR);
    }
  });
});

describe('Arbeiten an Baum und Hecke', () => {
  it('gibt es nur für Bäume, deren Art bekannt ist', () => {
    expect(namesOfYear(gardenWith(aTree()))).toEqual([]);
    expect(namesOfYear(aGarden())).toEqual([]);
    expect(namesOfYear(gardenWith(aTree('apple')))).toEqual([
      '20. Februar: Apfelbaum schneiden',
      '28. März: Apfelbaum düngen',
      '1. September: Äpfel ernten',
    ]);
  });

  it('gibt es auch für Hecken und Bäume ohne Ernte', () => {
    expect(namesOfYear(gardenWith(aHedge()))).toEqual([]);
    expect(namesOfYear(gardenWith(aHedge('redCurrant'), aTree('corkscrewWillow')))).toEqual([
      '1. Februar: Korkenzieherweide schneiden',
      '28. März: Johannisbeerhecke düngen',
      '15. Juni: Rote Johannisbeeren ernten',
      '1. August: Johannisbeerhecke schneiden',
    ]);
  });

  it('fassen gleiche Bäume zusammen und werden für alle zugleich abgehakt', () => {
    const garden = gardenWith(aTree('apple'), aTree('apple'), aTree('pear'));
    const [cut] = woodyChoresIn(garden, 2027, GERMANY);
    if (!cut) throw new Error('Kein Schnitt');
    expect(taskText(cut)).toBe('Apfelbäume schneiden');
    const after = woodyChoresIn(withWoodyChoreDone(garden, cut, true), 2027, GERMANY);
    expect(after.filter(isChoreDone).map(taskText)).toEqual(['Apfelbäume schneiden']);
    expect(woodyChoresIn(withWoodyChoreDone(garden, cut, true), 2028, GERMANY).some(isChoreDone)).toBe(false);
  });

  it('stehen bei jedem Beet, weil sie den ganzen Garten betreffen', () => {
    const garden = gardenWith(aTree('apple'));
    const scope = { garden, beds: [BED], region: GERMANY };
    const [chore] = gardenChoresBetween(scope, on(20, 3), on(3, 4));
    expect(chore && taskText(chore)).toBe('Apfelbaum düngen');
    expect(chore && bedIdsOf(chore)).toEqual([]);
  });

  it('gelten als verpasst, solange sie sich noch lohnen', () => {
    const garden = gardenWith(aTree('apple'));
    expect(overdueOn(garden, on(1, 4))).toEqual(['Apfelbaum schneiden', 'Apfelbaum düngen']);
    expect(overdueOn(garden, on(1, 6))).toEqual([]);
    expect(overdueOn(withPastWoodyChoresDone(garden, on(1, 4), GERMANY), on(1, 4))).toEqual([]);
  });

  it('stehen im Jahreskalender und mit Anleitung in der Kalenderdatei', () => {
    const garden = gardenWith(aTree('sweetCherry'));
    expect(tasksByMonth(garden, [BED], 2027, GERMANY).map(({ month }) => month)).toEqual([3, 6, 7]);
    const [first] = openTasks(garden, 2027, GERMANY, on(1, 6));
    const entry = first && calendarEntry(first, garden.beds);
    expect(entry?.title).toBe('Süßkirschen ernten');
    expect(entry?.description).toContain('1. Probier eine Frucht.');
  });
});

describe('Hinweis auf einen zweiten Baum', () => {
  it('hängt von der Obstart ab und davon, was schon im Garten steht', () => {
    const apple = aTree('apple');
    expect(partnerAdvice([apple], 'apple')).toContain('allein trägt meist keine Früchte');
    expect(partnerAdvice([apple, aTree('pear')], 'apple')).toContain('allein trägt meist keine Früchte');
    expect(partnerAdvice([apple, aTree('apple')], 'apple')).toContain('verschiedene Sorten');
    expect(partnerAdvice([aTree('plum')], 'plum')).toContain('tragen auch allein');
    expect(partnerAdvice([aTree('quince')], 'quince')).toBeUndefined();
  });
});

describe('Baum und Hecke im Gartenplan', () => {
  it('verliert seine Haken, wenn er zu einer anderen Art wird', () => {
    const done: SiteThing = { ...aTree('apple'), done: [{ kind: 'cut', year: 2027 }] };
    expect(withPlant(done, 'apple')).toBe(done);
    expect(withPlant(done, 'pear')).toEqual({ ...aTree('pear'), id: done.id });
    expect(withPlant(done, undefined)).not.toHaveProperty('plant');
  });

  it('übersteht das Speichern, Unbekanntes wird abgelehnt', () => {
    const garden = gardenWith({ ...aTree('apple'), done: [{ kind: 'cut', year: 2027 }] }, aTree());
    const text = writeGarden(garden);
    expect(readGarden(text)).toEqual(garden);
    expect(() => readGarden(text.replace('"apple"', '"palme"'))).toThrow('beschädigt');
    expect(() => readGarden(text.replace('"kind": "tree"', '"kind": "house"'))).toThrow();
    expect(() => readGarden(text.replace('"apple"', '"thuja"'))).toThrow('beschädigt');
  });

  it('kommt auch aus Sicherungen, in denen die Art noch `fruit` hieß', () => {
    const garden = gardenWith(aTree('apple'));
    expect(readGarden(writeGarden(garden).replace('"plant"', '"fruit"'))).toEqual(garden);
  });
});
