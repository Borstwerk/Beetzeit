import { describe, expect, it } from 'vitest';
import { FRUIT_TREES } from '../src/domain/catalog/fruitTrees';
import { SOURCES } from '../src/domain/catalog';
import { DAYS_PER_YEAR, formatDay } from '../src/domain/calendar';
import { bedIdsOf, gardenChoresBetween, isChoreDone, overdueGardenChores } from '../src/domain/chores';
import {
  partnerAdvice,
  treeChoresIn,
  withPastTreeChoresDone,
  withTreeChoreDone,
} from '../src/domain/fruitTrees';
import { readGarden, writeGarden } from '../src/domain/gardenFile';
import { GERMANY } from '../src/domain/region';
import { withFruit } from '../src/domain/site';
import type { FruitTreeKind, Garden, GardenDay, SiteThing } from '../src/domain/types';
import { openTasks, tasksByMonth } from '../src/domain/yearPlan';
import { calendarEntry } from '../src/ui/reminderText';
import { taskText } from '../src/ui/wording';
import { BED, aGarden, on } from './builders';

const KINDS = Object.keys(FRUIT_TREES) as FruitTreeKind[];

let nextId = 1;
const aTree = (fruit?: FruitTreeKind): SiteThing => ({
  id: `baum${nextId++}`,
  kind: 'tree',
  area: { x: 0, y: 0, w: 8, h: 8 },
  heightM: 3,
  ...(fruit ? { fruit } : {}),
});
const gardenWith = (...things: readonly SiteThing[]): Garden => ({
  ...aGarden(),
  site: { cols: 40, rows: 40, places: {}, things },
});
const namesOfYear = (garden: Garden): string[] =>
  treeChoresIn(garden, 2027, GERMANY).map((chore) => `${formatDay(chore.day)}: ${taskText(chore)}`);
const overdueOn = (garden: Garden, today: GardenDay): string[] =>
  overdueGardenChores({ garden, beds: [BED], region: GERMANY }, today, today).map(taskText);

describe('Daten der Obstbäume', () => {
  it.each(KINDS)('%s: jede Arbeit hat Schritte, Quellen und endet im selben Jahr', (kind) => {
    const { blossom, jobs } = FRUIT_TREES[kind];
    for (const { steps, sources, start, days } of Object.values(jobs)) {
      expect(steps.length).toBeGreaterThan(0);
      expect(sources.length).toBeGreaterThan(0);
      for (const source of sources) expect(SOURCES).toHaveProperty([source]);
      expect(start + days).toBeLessThanOrEqual(DAYS_PER_YEAR);
    }
    expect(jobs.harvest?.start).toBeGreaterThan(blossom.start + blossom.days);
  });

  it('schneidet Kirschen und Pflaumen erst nach der Ernte', () => {
    for (const kind of ['sweetCherry', 'sourCherry', 'plum', 'apricot'] as const) {
      const { cut, harvest } = FRUIT_TREES[kind].jobs;
      expect(cut?.start).toBeGreaterThan(harvest?.start ?? DAYS_PER_YEAR);
    }
  });
});

describe('Arbeiten am Obstbaum', () => {
  it('gibt es nur für Bäume, deren Art bekannt ist', () => {
    expect(namesOfYear(gardenWith(aTree()))).toEqual([]);
    expect(namesOfYear(aGarden())).toEqual([]);
    expect(namesOfYear(gardenWith(aTree('apple')))).toEqual([
      '20. Februar: Apfelbaum schneiden',
      '28. März: Apfelbaum düngen',
      '1. September: Äpfel ernten',
    ]);
  });

  it('fassen gleiche Bäume zusammen und werden für alle zugleich abgehakt', () => {
    const garden = gardenWith(aTree('apple'), aTree('apple'), aTree('pear'));
    const [cut] = treeChoresIn(garden, 2027, GERMANY);
    if (!cut) throw new Error('Kein Schnitt');
    expect(taskText(cut)).toBe('Apfelbäume schneiden');
    const after = treeChoresIn(withTreeChoreDone(garden, cut, true), 2027, GERMANY);
    expect(after.filter(isChoreDone).map(taskText)).toEqual(['Apfelbäume schneiden']);
    expect(treeChoresIn(withTreeChoreDone(garden, cut, true), 2028, GERMANY).some(isChoreDone)).toBe(false);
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
    expect(overdueOn(withPastTreeChoresDone(garden, on(1, 4), GERMANY), on(1, 4))).toEqual([]);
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

describe('Obstbaum im Gartenplan', () => {
  it('verliert seine Haken, wenn er zu einer anderen Art wird', () => {
    const done: SiteThing = { ...aTree('apple'), done: [{ kind: 'cut', year: 2027 }] };
    expect(withFruit(done, 'apple')).toBe(done);
    expect(withFruit(done, 'pear')).toEqual({ ...aTree('pear'), id: done.id });
    expect(withFruit(done, undefined)).not.toHaveProperty('fruit');
  });

  it('übersteht das Speichern, Unbekanntes wird abgelehnt', () => {
    const garden = gardenWith({ ...aTree('apple'), done: [{ kind: 'cut', year: 2027 }] }, aTree());
    const text = writeGarden(garden);
    expect(readGarden(text)).toEqual(garden);
    expect(() => readGarden(text.replace('"apple"', '"palme"'))).toThrow('beschädigt');
    expect(() => readGarden(text.replace('"kind": "tree"', '"kind": "house"'))).toThrow();
  });
});
