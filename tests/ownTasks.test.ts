import { describe, expect, it } from 'vitest';
import { formatDayIn, weekdayName } from '../src/domain/calendar';
import { isChoreDone } from '../src/domain/chores';
import { removeBed } from '../src/domain/garden';
import { GardenFileError, readGarden, writeGarden } from '../src/domain/gardenFile';
import {
  overdueOwnChores,
  ownChoresBetween,
  ownTasksFor,
  ownTasksOf,
  withOwnTask,
  withOwnTaskDone,
} from '../src/domain/ownTasks';
import { GERMANY } from '../src/domain/region';
import type { Garden, OwnTask } from '../src/domain/types';
import { openTasks, tasksByMonth } from '../src/domain/yearPlan';
import { calendarEntry } from '../src/ui/reminderText';
import { repeatText } from '../src/ui/wording';
import { BED, aGarden, on } from './builders';

const watering: OwnTask = { id: 'w', text: 'Tomaten gießen', day: on(1, 5), repeat: 'weekly' };
const once: OwnTask = { id: 'o', text: 'Zaun streichen', day: on(10, 6) };
const daysOf = (task: OwnTask, from = on(1, 1), to = on(31, 12)): string[] =>
  ownChoresBetween([task], from, to).map(({ day }) => formatDayIn(day, 2027));

describe('Eigene Aufgaben', () => {
  it('kommen einmal oder jede Woche am selben Wochentag, auch über ein Schaltjahr hinweg', () => {
    expect(daysOf(once)).toEqual(['10. Juni']);
    expect(daysOf(watering, on(1, 5), on(20, 5))).toEqual(['1. Mai', '8. Mai', '15. Mai']);
    const later = ownChoresBetween([watering], on(1, 1, 2028), on(31, 12, 2029));
    expect(new Set(later.map(({ day }) => weekdayName(day)))).toEqual(new Set(['Samstag']));
  });

  it('kommen alle zwei Wochen, jeden Monat oder jedes Jahr', () => {
    expect(daysOf({ ...watering, repeat: 'everyTwoWeeks' }, on(1, 5), on(31, 5))).toEqual([
      '1. Mai',
      '15. Mai',
      '29. Mai',
    ]);
    expect(daysOf({ ...watering, day: on(31, 1), repeat: 'monthly' }, on(1, 1), on(30, 4))).toEqual([
      '31. Januar',
      '28. Februar',
      '31. März',
      '30. April',
    ]);
    expect(daysOf({ ...watering, repeat: 'yearly' }, on(1, 1), on(31, 12, 2028))).toEqual([
      '1. Mai',
      '1. Mai 2028',
    ]);
  });

  it('hören am letzten Tag auf', () => {
    expect(daysOf({ ...watering, until: on(8, 5) })).toEqual(['1. Mai', '8. Mai']);
  });

  it('sagen, wie oft sie kommen', () => {
    expect(repeatText(watering)).toBe('jeden Samstag');
    expect(repeatText({ day: on(1, 5), repeat: 'monthly' })).toBe('jeden Monat am 1.');
    expect(repeatText(once)).toBe('');
  });
});

describe('Verpasste eigene Aufgaben', () => {
  const missed = (task: OwnTask, day: number): string[] =>
    overdueOwnChores([task], day, day).map((chore) => formatDayIn(chore.day, 2027));

  it('zählen nur das letzte Mal, damit sich nach dem Urlaub nichts stapelt', () => {
    expect(missed(watering, on(30, 4))).toEqual([]);
    expect(missed(watering, on(20, 6))).toEqual(['19. Juni']);
    // Heute ist es wieder so weit, das vorige Mal ist damit hinfällig.
    expect(missed(watering, on(19, 6))).toEqual([]);
  });

  it('bleiben stehen, bis sie abgehakt sind, wenn sie nur einmal vorkommen', () => {
    expect(missed(once, on(1, 9))).toEqual(['10. Juni']);
    const done = withOwnTaskDone({ kind: 'own', day: once.day, task: once }, true);
    expect(missed(done, on(1, 9))).toEqual([]);
  });

  it('lassen sich für jeden Tag einzeln abhaken', () => {
    const [first, second] = ownChoresBetween([watering], on(1, 5), on(8, 5));
    if (!first || !second) throw new Error('Zwei Termine erwartet');
    const task = withOwnTaskDone(first, true);
    expect(isChoreDone({ ...first, task })).toBe(true);
    expect(isChoreDone({ ...second, task })).toBe(false);
    expect(withOwnTaskDone({ ...first, task }, false).doneDays).toEqual([]);
  });
});

describe('Eigene Aufgaben im Garten', () => {
  const forBed = { ...once, id: 'b', bedId: BED.id };
  const garden: Garden = [watering, once, forBed].reduce(withOwnTask, aGarden());

  it('gehören zu ihrem Beet oder zum ganzen Garten', () => {
    expect(ownTasksFor(garden, [BED])).toHaveLength(3);
    expect(ownTasksFor(garden, [{ id: 'anderes' }]).map(({ id }) => id)).toEqual(['w', 'o']);
  });

  it('gehen mit ihrem Beet, alles Übrige bleibt', () => {
    const own = { id: 'eigene', name: 'Omas Tomate', basedOn: 'tomate' };
    const site = { cols: 20, rows: 20, places: {}, things: [] };
    const remaining = removeBed({ ...garden, ownPlants: [own], site }, BED.id);
    expect(ownTasksOf(remaining).map(({ id }) => id)).toEqual(['w', 'o']);
    expect(remaining).toMatchObject({ ownPlants: [own], site });
  });

  it('stehen im Kalender und im Ausdruck, dort je Monat nur einmal', () => {
    const chores = openTasks(garden, 2027, GERMANY, on(1, 6));
    const saturdays = chores.filter((chore) => chore.kind === 'own' && chore.task.id === 'w');
    expect(saturdays).toHaveLength(30);
    const entries = chores.map((chore) => calendarEntry(chore, [BED]));
    expect(new Set(entries.map(({ id }) => id)).size).toBe(entries.length);
    expect(entries.find(({ id }) => id.startsWith('b-'))).toMatchObject({
      title: 'Zaun streichen',
      description: BED.name,
    });
    const june = tasksByMonth(garden, [BED], 2027, GERMANY).find(({ month }) => month === 6);
    expect(june?.tasks).toHaveLength(3);
  });

  it('überstehen Speichern und Laden', () => {
    const full = withOwnTask(garden, { ...watering, until: on(1, 10), doneDays: [on(1, 5)] });
    expect(readGarden(writeGarden(full))).toEqual(full);
  });

  it.each([{ repeat: 'daily' }, { bedId: 'fehlt' }, { day: 'morgen' }, { text: '' }, { doneDays: [5] }])(
    'werden mit %o nicht geladen',
    (change) => {
      const file = JSON.parse(writeGarden(garden)) as { ownTasks: object[] };
      file.ownTasks[0] = { ...file.ownTasks[0], ...change };
      expect(() => readGarden(JSON.stringify(file))).toThrow(GardenFileError);
    },
  );
});
