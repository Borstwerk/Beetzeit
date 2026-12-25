import { describe, expect, it } from 'vitest';
import { OPEN_END, toDate } from '../src/domain/calendar';
import { PLANTS } from '../src/domain/catalog';
import { catchUpFor, missedTasks, restarted, type CatchUp } from '../src/domain/catchUp';
import { plantingProblem } from '../src/domain/garden';
import { overdueEvents } from '../src/domain/progress';
import { GERMANY } from '../src/domain/region';
import { schedulePlant } from '../src/domain/schedule';
import type { GardenDay, Planting } from '../src/domain/types';
import { aGarden, aPlanting, on, startMonths } from './builders';

/** Tomate: am 17. Mai ins Beet, ab 21. Juli zu ernten, am 10. Oktober abzuräumen. */
const tomato = aPlanting();

function situation(today: GardenDay, ...plantings: readonly Planting[]) {
  return { garden: aGarden(...plantings), today, region: GERMANY };
}

/** Auskunft zu allem, was bei der ersten Pflanzung verpasst ist. */
function answers(today: GardenDay, planting: Planting, ...others: readonly Planting[]): CatchUp[] {
  const events = overdueEvents([planting], today, today, GERMANY);
  return missedTasks(events, situation(today, planting, ...others)).map(({ catchUp }) => catchUp);
}

describe('Verpasstes Säen und Pflanzen', () => {
  it('geht noch, solange die Pflanzzeit läuft, und nennt die neue Erntezeit', () => {
    const [answer] = answers(on(10, 6), tomato);
    expect(answer).toMatchObject({ kind: 'start', from: on(10, 6), until: on(30, 6) });
    const day = on(10, 6) + (on(21, 7) - on(17, 5));
    expect(answer).toHaveProperty('reward', { day, kind: 'harvest' });
  });

  it('gilt am letzten Tag noch und am Tag danach nicht mehr', () => {
    expect(answers(on(30, 6), tomato)).toMatchObject([{ kind: 'start', until: on(30, 6) }]);
    expect(answers(on(1, 7), tomato)).toEqual([{ kind: 'tooLate' }]);
  });

  it('wartet auf die zweite Saatzeit im Herbst', () => {
    const spinach = aPlanting({ plantId: 'spinat', from: on(15, 3), to: on(20, 7) });
    const [answer] = answers(on(1, 7), spinach);
    expect(answer).toMatchObject({ kind: 'start', from: on(1, 8) });
  });

  it('nennt die nächste Pflanze, wenn nur sie im Weg ist', () => {
    const cabbage = aPlanting({ plantId: 'gruenkohl', from: on(1, 8), to: on(30, 11) });
    const early = { ...tomato, to: on(31, 7) };
    expect(answers(on(10, 6), early, cabbage)).toEqual([{ kind: 'tooLate', nextUp: cabbage }]);
    expect(restarted(early, situation(on(10, 6), early, cabbage))).toBeUndefined();
  });
});

describe('Verpasste Ernte und verpasstes Abräumen', () => {
  const planted = { ...tomato, done: [{ kind: 'plantOut' as const, year: 2027 }] };

  it('lässt sich ernten, bis abgeräumt wird', () => {
    expect(answers(on(1, 9), planted)).toEqual([{ kind: 'harvest', until: on(10, 10) }]);
  });

  it('ist bei Erdbeeren mit dem Sommer vorbei', () => {
    const strawberry = aPlanting({
      plantId: 'erdbeere',
      from: on(20, 7, 2025),
      to: OPEN_END,
      done: [{ kind: 'plantOut', year: 2025 }],
    });
    expect(answers(on(20, 6), strawberry)).toMatchObject([{ kind: 'harvest' }]);
    expect(answers(on(1, 11), strawberry)).toEqual([{ kind: 'harvestOver' }]);
  });

  it('eilt beim Abräumen nur, wenn in diesem Jahr noch etwas folgt', () => {
    const salad = aPlanting({ plantId: 'feldsalat', from: on(20, 10), to: on(30, 12) });
    const nextYear = aPlanting({ plantId: 'spinat', from: on(15, 3, 2028), to: on(1, 6, 2028) });
    expect(answers(on(15, 10), planted, salad, nextYear)).toEqual([{ kind: 'clear', nextUp: salad }]);
    expect(answers(on(15, 10), planted, nextYear)).toEqual([{ kind: 'clear' }]);
  });
});

describe('Mehrere Stellen', () => {
  const second = aPlanting({ area: { x: 4, y: 0, w: 2, h: 2 }, to: on(31, 7) });
  const follower = aPlanting({
    plantId: 'gruenkohl',
    area: second.area,
    from: on(1, 8),
    to: on(30, 11),
  });
  const today = on(10, 6);

  it('stehen nur zusammen, wenn für alle dasselbe gilt', () => {
    const events = overdueEvents([tomato, second], today, today, GERMANY);
    const kinds = (...plantings: Planting[]) =>
      missedTasks(events, situation(today, ...plantings)).map(({ catchUp }) => catchUp.kind);
    expect(kinds(tomato, second)).toEqual(['start']);
    expect(kinds(tomato, second, follower)).toEqual(['start', 'tooLate']);
  });

  it('bekommen keine gemeinsame Auskunft, wenn sie sich unterscheiden oder nichts verpasst ist', () => {
    const task = { day: tomato.from, kind: 'plantOut', plantings: [tomato, second] } as const;
    expect(catchUpFor(task, situation(today, tomato, second))?.kind).toBe('start');
    expect(catchUpFor(task, situation(today, tomato, second, follower))).toBeUndefined();
    expect(catchUpFor(task, situation(on(1, 5), tomato, second))).toBeUndefined();
  });
});

describe('Neuer Termin', () => {
  it.each(PLANTS.map((plant) => [plant.name, plant] as const))(
    'liegt bei %s zu jeder Zeit des Jahres in der Saison und reicht bis zur Ernte',
    (_, plant) => {
      const schedule = schedulePlant(plant, on(1, 1), { from: -Infinity, to: Infinity }, { region: GERMANY });
      if (!('period' in schedule)) throw new Error('Kein Termin gefunden');
      const area = { x: 0, y: 0, w: 4, h: 4 };
      const planned = aPlanting({ plantId: plant.id, area, ...schedule.period });
      for (let today = planned.from + 1; today <= on(31, 12); today += 9) {
        const next = restarted(planned, situation(today, planned));
        if (!next) continue;
        expect(next.from).toBeGreaterThanOrEqual(today);
        expect(startMonths(plant)).toContain(toDate(next.from).month);
        expect(next.to - next.from).toBeGreaterThanOrEqual(plant.growth.daysToHarvest);
        expect(plantingProblem(aGarden(planned), next)).toBeUndefined();
      }
    },
  );
});
