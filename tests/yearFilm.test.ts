import { describe, expect, it } from 'vitest';
import { bedGroup } from '../src/domain/bedGroup';
import { GERMANY } from '../src/domain/region';
import type { Planting } from '../src/domain/types';
import { CHAPTER_SECONDS, yearFilm, type YearFilm } from '../src/domain/yearFilm';
import { BED, aPlanting, on } from './builders';

const TOMATO = aPlanting();
const RADISH = aPlanting({
  plantId: 'radieschen',
  area: { x: 4, y: 0, w: 2, h: 1 },
  from: on(20, 3),
  to: on(5, 5),
});

function filmOf(...plantings: readonly Planting[]): YearFilm | undefined {
  return yearFilm(bedGroup({ beds: [BED], plantings }, [BED], 2027, GERMANY));
}

function theFilmOf(...plantings: readonly Planting[]): YearFilm {
  const film = filmOf(...plantings);
  if (!film) throw new Error('Hier wächst etwas, also gibt es einen Film.');
  return film;
}

/** Sekunden, in denen der Film zwischen zwei Tagen läuft. Das Zurückspulen am Ende zählt nicht. */
function secondsBetween(film: YearFilm, from: number, to: number): number {
  const running = film.chapters.length * CHAPTER_SECONDS;
  const steps = Array.from({ length: Math.floor(running * 100) }, (_, step) => step / 100);
  return steps.filter((step) => film.dayAt(step) >= from && film.dayAt(step) < to).length / 100;
}

describe('Film über das Gartenjahr', () => {
  it('beginnt mit der ersten Pflanze und endet am schönsten Tag', () => {
    const film = theFilmOf(TOMATO, RADISH);
    expect(film.opening).toBe(RADISH);
    expect(film.dayAt(0)).toBe(RADISH.from);
    expect(film.dayAt(film.seconds)).toBe(film.finale);
    expect(film.finale).toBeGreaterThan(on(1, 7));
    expect(film.finale).toBeLessThan(on(1, 10));
  });

  it('läuft erst bis zum Jahresende vorwärts und spult dann zurück', () => {
    const film = theFilmOf(TOMATO, RADISH);
    const running = film.chapters.length * CHAPTER_SECONDS;
    const days = Array.from({ length: 200 }, (_, step) => film.dayAt((step / 199) * running));
    expect(days).toEqual(days.toSorted((a, b) => a - b));
    expect(days.at(-1)).toBe(on(31, 12));
    expect(film.dayAt(running + 1)).toBeLessThan(on(31, 12));
  });

  it('verweilt bei der ersten Pflanze und eilt über das leere Beet', () => {
    const film = theFilmOf(TOMATO, RADISH);
    const opening = secondsBetween(film, on(20, 3), on(10, 4));
    const emptyBed = secondsBetween(film, on(20, 11), on(11, 12));
    expect(opening).toBeGreaterThan(5 * emptyBed);
  });

  it('nennt jede Pflanze nur beim ersten Mal', () => {
    const again = aPlanting({ ...RADISH, id: 'again', from: on(10, 5), to: on(20, 6) });
    const starts = theFilmOf(TOMATO, RADISH, again).chapters.flatMap(({ moment }) =>
      moment?.kind === 'start' ? moment.plantIds : [],
    );
    expect(starts.filter((id) => id === 'radieschen').length).toBeLessThanOrEqual(1);
  });

  it('erzählt lieber von der Ernte als vom Säen am selben Tag', () => {
    const film = theFilmOf(TOMATO, RADISH);
    const harvested = film.chapters.flatMap(({ moment }) =>
      moment?.kind === 'harvest' ? moment.plantIds : [],
    );
    expect(harvested).toEqual(['radieschen', 'tomate']);
  });

  it('ist kürzer, wenn nur noch der Herbst übrig ist', () => {
    const late = aPlanting({ plantId: 'feldsalat', from: on(1, 9), to: on(20, 12) });
    expect(theFilmOf(late).seconds).toBeLessThan(theFilmOf(TOMATO, RADISH).seconds);
  });

  it('gibt es nicht für ein leeres Beet', () => {
    expect(filmOf()).toBeUndefined();
  });
});
