import { describe, expect, it } from 'vitest';
import { OPEN_END, formatDay } from '../src/domain/calendar';
import { careIn } from '../src/domain/care';
import { PLANTS, SOURCES } from '../src/domain/catalog';
import { careJobsOf } from '../src/domain/catalog/care';
import { catchUpFor } from '../src/domain/catchUp';
import { overdueEvents, withDone, withPastDone } from '../src/domain/progress';
import { GERMANY } from '../src/domain/region';
import { eventsBetween, seasonEvents } from '../src/domain/season';
import type { GardenDay, Planting } from '../src/domain/types';
import { catchUpAdvice } from '../src/ui/catchUpText';
import { aGarden, aPlanting, on } from './builders';

const currant = aPlanting({ plantId: 'johannisbeere', from: on(20, 10, 2025), to: OPEN_END });
const kindsIn = (planting: Planting, year: number): string[] =>
  careIn(planting, year, GERMANY).map(({ job }) => job.kind);
const overdue = (planting: Planting, today: GardenDay): string[] =>
  overdueEvents([planting], today, today, GERMANY).map(({ kind }) => kind);

describe('Pflegedaten', () => {
  it('gibt es nur für Pflanzen, die jahrelang stehen bleiben', () => {
    const cared = PLANTS.filter(({ id }) => careJobsOf(id).length > 0);
    expect(cared.length).toBeGreaterThan(20);
    expect(cared.filter(({ perennial }) => !perennial)).toEqual([]);
  });

  it.each(PLANTS.filter(({ id }) => careJobsOf(id).length > 0))(
    '$name: jede Art nur einmal im Jahr und immer mit Quelle',
    ({ id }) => {
      const jobs = careJobsOf(id);
      // Abgehakt wird nach Art und Jahr, zwei gleiche ließen sich nicht unterscheiden.
      expect(new Set(jobs.map(({ kind }) => kind)).size).toBe(jobs.length);
      for (const { sources, steps } of jobs) {
        expect(steps.length).toBeGreaterThan(0);
        expect(sources.length).toBeGreaterThan(0);
        for (const source of sources) expect(SOURCES).toHaveProperty([source]);
      }
    },
  );
});

describe('Pflege', () => {
  it('beginnt erst, wenn die Pflanze angewachsen ist, und wartet beim Schneiden auf alte Äste', () => {
    expect(kindsIn(currant, 2025)).toEqual([]);
    expect(kindsIn(currant, 2026)).toEqual(['feed']);
    expect(kindsIn(currant, 2028)).toEqual(['feed', 'cut']);
  });

  it('schützt gerade frisch Gepflanztes vor Frost', () => {
    const rosemary = aPlanting({ plantId: 'rosmarin', from: on(1, 9), to: OPEN_END });
    expect(kindsIn(rosemary, 2027)).toEqual(['protect']);
  });

  it('endet mit der Zeit im Beet', () => {
    expect(kindsIn({ ...currant, to: on(1, 6, 2028) }, 2028)).toEqual(['feed']);
  });

  it('steht zwischen den übrigen Aufgaben des Jahres', () => {
    const july = eventsBetween(seasonEvents([currant], 2028, GERMANY), on(1, 7, 2028), on(31, 8, 2028));
    expect(july.map(({ kind, day }) => `${kind} ${formatDay(day)}`)).toEqual(['cut 1. August']);
  });
});

describe('Verpasste Pflege', () => {
  const planted = withPastDone(currant, on(1, 1, 2028), GERMANY);

  it('steht noch da, solange sie sich lohnt, und verschwindet danach von selbst', () => {
    expect(overdue(planted, on(10, 4, 2028))).toEqual(['feed']);
    expect(overdue(planted, on(1, 6, 2028))).toEqual([]);
  });

  it('lässt sich abhaken, ohne dass die Ernte als erledigt gilt', () => {
    const fed = withDone(planted, { kind: 'feed', day: on(1, 4, 2028) }, true);
    expect(overdue(fed, on(10, 4, 2028))).toEqual([]);
    expect(overdue(fed, on(1, 7, 2028))).toEqual(['harvest']);
  });

  it('nennt den letzten sinnvollen Tag', () => {
    const today = on(10, 4, 2028);
    const task = { day: on(28, 3, 2028), kind: 'feed', plantings: [planted] } as const;
    const catchUp = catchUpFor(task, { garden: aGarden(planted), today, region: GERMANY });
    expect(catchUp).toEqual({ kind: 'care', until: on(7, 5, 2028) });
    expect(catchUp && catchUpAdvice(catchUp, today)).toContain('noch bis etwa 7. Mai');
  });
});
