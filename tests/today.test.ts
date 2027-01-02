import { describe, expect, it } from 'vitest';
import { refreshed } from '../src/domain/chores';
import { GERMANY } from '../src/domain/region';
import { todayChores } from '../src/domain/today';
import type { Garden } from '../src/domain/types';
import { taskText } from '../src/ui/wording';
import { aGarden, aPlanting, on } from './builders';

function choresOn(today: number, garden: Garden): { due: string[]; next: string[] } {
  const { due, next } = todayChores({ garden, today, region: GERMANY });
  return { due: due.map(({ chore }) => taskText(chore)), next: next.map(taskText) };
}

const TOMATO = aPlanting();
const LATER_SALAD = aPlanting({
  plantId: 'kopfsalat',
  area: { x: 4, y: 0, w: 1, h: 1 },
  from: on(20, 5),
  to: on(20, 7),
});

describe('Heute', () => {
  it('nennt, was heute geplant ist, und was in den nächsten Tagen kommt', () => {
    expect(choresOn(on(17, 5), aGarden(TOMATO, LATER_SALAD))).toEqual({
      due: ['Tomate auspflanzen'],
      next: ['Kopfsalat auspflanzen'],
    });
  });

  it('nennt ohne nahe Aufgaben nur die nächste, egal wie weit sie weg ist', () => {
    const { due, next } = choresOn(on(2, 1), aGarden(TOMATO, LATER_SALAD));
    expect(due).toEqual([]);
    expect(next).toEqual(['Tomate auspflanzen']);
  });

  it('zeigt Verpasstes nur, solange es noch geht', () => {
    expect(choresOn(on(25, 5), aGarden(TOMATO)).due).toEqual(['Tomate auspflanzen']);
    expect(choresOn(on(20, 9), aGarden(TOMATO)).due).not.toContain('Tomate auspflanzen');
  });

  it('lässt weg, was schon abgehakt ist', () => {
    const done = { ...TOMATO, done: [{ kind: 'plantOut' as const, year: 2027 }] };
    expect(choresOn(on(17, 5), aGarden(done)).due).toEqual([]);
  });

  it('stellt nach vorn, was bald nicht mehr geht, und danach, was für heute geplant ist', () => {
    const ownTask = { id: 'e1', text: 'Gießkanne füllen', day: on(10, 6) };
    const oldTask = { id: 'e2', text: 'Zaun streichen', day: on(1, 3) };
    const garden = { ...aGarden(TOMATO), ownTasks: [oldTask, ownTask] };
    const { due } = todayChores({ garden, today: on(10, 6), region: GERMANY });
    const names = due.map(({ chore }) => taskText(chore));
    expect(names.indexOf('Gießkanne füllen')).toBeLessThan(names.indexOf('Zaun streichen'));

    const lastChance = due.find(({ catchUp }) => catchUp?.kind === 'start')?.catchUp;
    if (lastChance?.kind !== 'start') throw new Error('Anfang Juni lassen sich Tomaten noch pflanzen.');
    const lateTask = { ...ownTask, day: lastChance.until };
    expect(choresOn(lastChance.until, { ...garden, ownTasks: [lateTask] }).due).toEqual([
      'Tomate auspflanzen',
      'Gießkanne füllen',
    ]);
  });
});

describe('Aufgabe auf den heutigen Stand bringen', () => {
  it('übernimmt, was sich an der Pflanzung inzwischen geändert hat', () => {
    const chore = { day: TOMATO.from, kind: 'plantOut', plantings: [TOMATO] } as const;
    const changed = { ...TOMATO, to: on(1, 9) };
    expect(refreshed(chore, aGarden(changed))).toEqual({ ...chore, plantings: [changed] });
    expect(refreshed(chore, aGarden())).toBeUndefined();
  });
});
