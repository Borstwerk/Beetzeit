import { describe, expect, it } from 'vitest';
import { dayOf } from '../src/domain/calendar';
import { followNature } from '../src/domain/followNature';
import { plantingProblem, replacePlanting } from '../src/domain/garden';
import { GERMANY, NATURE_SEASONS, type NatureSeason, type Region } from '../src/domain/region';
import {
  addReport,
  currentQuestion,
  readReports,
  regionInYear,
  writeReports,
  type SeasonReport,
} from '../src/domain/seasonReports';
import type { Garden, GardenDay, Planting } from '../src/domain/types';
import { aGarden, aPlanting, on } from './builders';

const FORSYTHIA = seasonNamed('Erstfrühling');
const APPLE = seasonNamed('Vollfrühling');
const ELDER = seasonNamed('Frühsommer');

function seasonNamed(name: string): NatureSeason {
  const season = NATURE_SEASONS.find((candidate) => candidate.name === name);
  if (!season) throw new Error(name);
  return season;
}

function yearWith(...reports: readonly SeasonReport[]): Region {
  return regionInYear(GERMANY, reports, 2027);
}

describe('Jahreszeiten eines Jahres', () => {
  it('bleiben ohne Beobachtung im langjährigen Mittel', () => {
    expect(yearWith()).toBe(GERMANY);
    expect(yearWith({ season: FORSYTHIA, day: on(1, 3, 2026) })).toBe(GERMANY);
  });

  it('übernehmen die Beobachtung ganz und danach nur den gemessenen Anteil', () => {
    const { starts, usual } = yearWith({ season: FORSYTHIA, day: on(11, 3) });
    // 10 Tage früher, davon kommen 37 % beim Apfel an und davon 55 % beim Holunder.
    expect(starts.slice(0, 4)).toEqual([dayOf(2, 2), dayOf(11, 3), dayOf(22, 4) - 4, dayOf(23, 5) - 2]);
    expect(usual).toBe(GERMANY);
  });

  it('richten sich nach der jüngsten Beobachtung', () => {
    const { starts } = yearWith({ season: FORSYTHIA, day: on(1, 3) }, { season: APPLE, day: on(22, 4) });
    expect(starts.slice(2)).toEqual(GERMANY.starts.slice(2));
  });

  it('behalten auch in extremen Jahren ihre Reihenfolge', () => {
    for (const season of [FORSYTHIA, APPLE, ELDER]) {
      for (let shift = -50; shift <= 50; shift++) {
        const day = on(1, 1) + season.averageStart - 1 + shift;
        const { starts } = yearWith({ season, day });
        expect(starts, `${season.name} ${shift}`).toEqual([...new Set(starts)].sort((a, b) => a - b));
      }
    }
  });
});

describe('Frage zur Jahreszeit', () => {
  const askedOn = (day: GardenDay, ...reports: readonly SeasonReport[]): string | undefined =>
    currentQuestion(GERMANY, reports, day)?.name;

  it('kommt nur rund um die übliche Zeit', () => {
    expect(askedOn(on(10, 2))).toBeUndefined();
    expect(askedOn(on(15, 3))).toBe('Erstfrühling');
    expect(askedOn(on(20, 4))).toBe('Vollfrühling');
    expect(askedOn(on(1, 7))).toBeUndefined();
    expect(askedOn(on(25, 12))).toBeUndefined();
  });

  it('kommt nach der Antwort nicht noch einmal', () => {
    expect(askedOn(on(15, 3), { season: FORSYTHIA, day: on(12, 3) })).toBeUndefined();
    expect(askedOn(on(25, 3), { season: APPLE, day: on(20, 3) })).toBeUndefined();
  });

  it('braucht keine Pflanzennamen, die man kennen muss', () => {
    const questions = NATURE_SEASONS.flatMap(({ question }) => question ?? []);
    expect(questions).toHaveLength(3);
    expect(questions.filter((question) => /Forsythie|Holunder|Hasel/.test(question))).toEqual([]);
  });
});

describe('Geplantes rückt mit', () => {
  const early = yearWith({ season: APPLE, day: on(12, 4) });
  const late = yearWith({ season: APPLE, day: on(2, 5) });
  const lettuce = (overrides: Partial<Planting> = {}): Planting =>
    aPlanting({ plantId: 'kopfsalat', from: on(22, 4), to: on(3, 7), ...overrides });
  const follow = (garden: Garden, after: Region, today = on(12, 4)): (readonly [GardenDay, GardenDay])[] =>
    followNature(garden, GERMANY, after, today).map((move) => [move.after.from, move.after.to]);

  it('um so viele Tage, wie die Natur vor- oder nachgeht', () => {
    expect(follow(aGarden(lettuce()), early, on(5, 4))).toEqual([[on(12, 4), on(23, 6)]]);
    expect(follow(aGarden(lettuce()), late)).toEqual([[on(2, 5), on(13, 7)]]);
  });

  it('aber nie auf einen vergangenen Tag', () => {
    expect(follow(aGarden(lettuce()), early, on(18, 4))).toEqual([[on(18, 4), on(29, 6)]]);
  });

  it('nicht, wenn es schon im Beet ist, im Sommer beginnt oder zu einem anderen Jahr gehört', () => {
    const garden = aGarden(
      lettuce({ from: on(10, 4) }),
      lettuce({ from: on(5, 7), to: on(1, 9) }),
      lettuce({ from: on(22, 4, 2028), to: on(3, 7, 2028) }),
    );
    expect(follow(garden, early)).toEqual([]);
  });

  it('bei Frostempfindlichem nicht vor Mitte Mai', () => {
    expect(follow(aGarden(aPlanting({ from: on(17, 5) })), early)).toEqual([[on(15, 5), on(8, 10)]]);
    expect(follow(aGarden(aPlanting({ from: on(10, 5) })), early)).toEqual([]);
  });

  it('nur so weit, wie im Beet Platz ist', () => {
    const before = lettuce({ from: on(1, 3), to: on(18, 4) });
    expect(follow(aGarden(before, lettuce()), early, on(5, 4))).toEqual([[on(19, 4), on(30, 6)]]);
    const next = aPlanting({ plantId: 'feldsalat', from: on(6, 7), to: on(1, 12) });
    expect(follow(aGarden(lettuce(), next), late)).toEqual([[on(24, 4), on(5, 7)]]);
  });

  it('gemeinsam mit dem Nachfolger, ohne dass sich etwas überschneidet', () => {
    const first = aPlanting({ plantId: 'radieschen', from: on(20, 4), to: on(31, 5) });
    const second = aPlanting({ plantId: 'buschbohne', from: on(1, 6), to: on(20, 8) });
    for (const after of [early, late]) {
      const garden = aGarden(first, second);
      const moved = followNature(garden, GERMANY, after, on(1, 4)).map((move) => move.after);
      const result = moved.reduce(replacePlanting, garden);
      expect(moved).toHaveLength(2);
      expect(result.plantings.map((planting) => plantingProblem(result, planting))).toEqual([
        undefined,
        undefined,
      ]);
    }
  });
});

describe('Gespeicherte Beobachtungen', () => {
  it('überstehen Schreiben und Lesen, je Jahreszeit gilt die letzte', () => {
    const reports = addReport([{ season: APPLE, day: on(20, 4) }], { season: APPLE, day: on(18, 4) });
    expect(reports).toHaveLength(1);
    expect(readReports(writeReports(reports))).toEqual(reports);
  });

  it.each([
    '',
    '{}',
    '[1]',
    '[{"season":"Sommerloch","day":"2027-04-01"}]',
    '[{"season":"Vollfrühling","day":5}]',
  ])('verwerfen Unlesbares: %s', (text) => {
    expect(readReports(text)).toEqual([]);
  });
});
