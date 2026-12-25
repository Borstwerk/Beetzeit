import { describe, expect, it } from 'vitest';
import { bedOutline, isInside, signedArea } from '../src/domain/bedOutline';
import {
  BED_SHAPES,
  isHardToReach,
  recognizeShape,
  resizedGround,
  shapedGround,
  soilCells,
  withCell,
  type BedShape,
} from '../src/domain/bedShape';
import { MAX_BED, plantingProblem } from '../src/domain/garden';
import { neighboursOf } from '../src/domain/neighbours';
import { planBed } from '../src/domain/planner';
import { GERMANY } from '../src/domain/region';
import { suggestPlants } from '../src/domain/suggestions';
import { BED, aPlanting, drawnBed, on } from './builders';

const draw = (shape: BedShape, cols: number, rows: number, turns = 0): readonly string[] | undefined =>
  shapedGround({ cols, rows }, { shape, turns }).soil;

describe('Vorlagen für die Beetform', () => {
  it('zeichnet L, U, rund, Schlüsselloch und zwei Hälften', () => {
    expect(draw('l', 6, 4)).toEqual(['###...', '###...', '######', '######']);
    expect(draw('u', 6, 4)).toEqual(['##..##', '##..##', '######', '######']);
    expect(draw('round', 4, 4)).toEqual(['.##.', '####', '####', '.##.']);
    expect(draw('keyhole', 6, 6)).toEqual(['..##..', '.####.', '##..##', '##..##', '.#..#.', '......']);
    expect(draw('split', 4, 3)).toEqual(['####', '....', '####']);
  });

  it('dreht im Uhrzeigersinn', () => {
    expect(draw('l', 4, 4, 1)).toEqual(['####', '####', '##..', '##..']);
    expect(draw('l', 4, 4, 2)).toEqual(['####', '####', '..##', '..##']);
    expect(draw('split', 3, 4, 1)).toEqual(['#.#', '#.#', '#.#', '#.#']);
  });

  it('lässt in jeder Größe Erde übrig', () => {
    for (const shape of BED_SHAPES) {
      for (let cols = 1; cols <= MAX_BED.cols; cols++) {
        for (let rows = 1; rows <= MAX_BED.rows; rows++) {
          expect(soilCells(shapedGround({ cols, rows }, { shape, turns: 0 })).length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('erkennt eine Vorlage wieder, eine eigene Form nicht', () => {
    const ground = shapedGround({ cols: 8, rows: 6 }, { shape: 'u', turns: 3 });
    expect(recognizeShape(ground)).toEqual({ shape: 'u', turns: 3 });
    expect(recognizeShape(withCell(ground, { x: 0, y: 0 }, false))).toBeUndefined();
    expect(recognizeShape(BED)).toEqual({ shape: 'rectangle', turns: 0 });
  });
});

describe('Eigene Beetform', () => {
  it('behält beim Vergrößern die gemalte Form', () => {
    const { soil } = resizedGround(drawnBed('#.', '##'), { cols: 3, rows: 2 });
    expect(soil).toEqual(['#.#', '###']);
  });

  it('ist wieder ein Rechteck, sobald alle Felder Erde sind', () => {
    expect(withCell(drawnBed('#.', '##'), { x: 1, y: 0 }, true)).toEqual({ cols: 2, rows: 2 });
  });

  it('warnt nur, wenn die Mitte von keiner Seite erreichbar ist', () => {
    expect(isHardToReach({ cols: 12, rows: 6 })).toBe(false);
    expect(isHardToReach({ cols: 12, rows: 7 })).toBe(true);
    expect(isHardToReach(shapedGround({ cols: 12, rows: 8 }, { shape: 'l', turns: 0 }))).toBe(false);
    expect(isHardToReach(shapedGround({ cols: 12, rows: 9 }, { shape: 'split', turns: 0 }))).toBe(false);
  });
});

describe('Rand des Beets', () => {
  it('läuft um alle Felder und um Löcher andersherum', () => {
    const [outer, hole, ...rest] = bedOutline(drawnBed('###', '#.#', '###'));
    expect(rest).toEqual([]);
    expect(outer).toHaveLength(4);
    expect(signedArea(outer ?? [])).toBe(9);
    expect(signedArea(hole ?? [])).toBe(-1);
  });

  it('trennt Felder, die sich nur an der Ecke berühren', () => {
    expect(bedOutline(drawnBed('#.', '.#')).map(signedArea)).toEqual([1, 1]);
  });

  it.each(BED_SHAPES)('schließt bei jeder Vorlage genau ihre Felder ein: %s', (shape) => {
    for (const turns of [0, 1, 2, 3]) {
      const ground = shapedGround({ cols: 9, rows: 7 }, { shape, turns });
      const outline = bedOutline(ground);
      for (const { x, y } of soilCells(ground)) {
        for (const [dx, dy] of [
          [0.01, 0.01],
          [0.99, 0.01],
          [0.01, 0.99],
          [0.99, 0.99],
        ] as const) {
          expect(isInside(outline, x + dx, y + dy), `${turns}: ${x}/${y}`).toBe(true);
        }
      }
      expect(outline.every((loop) => signedArea(loop) > 0)).toBe(true);
    }
  });
});

describe('Planen in einem Beet mit Form', () => {
  const bed = drawnBed('####....', '####....', '########', '########');
  const garden = { beds: [bed], plantings: [] };

  it('pflanzt nur auf Erde', () => {
    const area = { x: 3, y: 0, w: 2, h: 2 };
    expect(plantingProblem(garden, aPlanting({ area }))).toContain('passt dort nicht');
    expect(plantingProblem(garden, aPlanting({ area: { ...area, y: 2 } }))).toBeUndefined();
  });

  it('schlägt nur Plätze auf Erde vor', () => {
    const area = { x: 4, y: 2, w: 1, h: 1 };
    const suggestions = suggestPlants({ garden, bed, area, day: on(15, 5), region: GERMANY });
    const possible = suggestions.flatMap(({ planting }) => planting ?? []);
    expect(possible.length).toBeGreaterThan(0);
    for (const planting of possible) expect(plantingProblem(garden, planting)).toBeUndefined();
  });

  it.each(BED_SHAPES)('füllt jede Vorlage, ohne daneben zu pflanzen: %s', (shape) => {
    const shaped = { ...BED, ...shapedGround({ cols: 10, rows: 6 }, { shape, turns: 0 }) };
    const request = {
      garden: { beds: [shaped], plantings: [] },
      bed: shaped,
      region: GERMANY,
      from: on(1, 1),
    };
    const { wanted, fillers } = planBed({ ...request, wishes: ['tomate', 'moehre'], fillGaps: true });
    expect(new Set(wanted.map(({ plantId }) => plantId)).size).toBe(2);
    const result = { beds: [shaped], plantings: [...wanted, ...fillers] };
    for (const planting of result.plantings) expect(plantingProblem(result, planting)).toBeUndefined();
  });

  it('kennt über einen Weg hinweg keine Nachbarn', () => {
    const tomato = aPlanting({ area: { x: 0, y: 0, w: 2, h: 2 } });
    const beside = (x: number) => aPlanting({ plantId: 'kartoffel', area: { x, y: 0, w: 2, h: 2 } });
    expect(neighboursOf(tomato, [beside(2)])).toHaveLength(1);
    expect(neighboursOf(tomato, [beside(3)])).toEqual([]);
  });
});
