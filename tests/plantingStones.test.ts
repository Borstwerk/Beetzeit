import { describe, expect, it } from 'vitest';
import { shapedGround, soilCells } from '../src/domain/bedShape';
import { bedOutline, signedArea, soilOutline } from '../src/domain/bedOutline';
import { PLANTS, plantById } from '../src/domain/catalog';
import { fitsInBed, replaceBed, resizeProblem } from '../src/domain/garden';
import {
  STONE_KINDS,
  hasRoomForStones,
  isStone,
  stoneBlocks,
  stoneProblem,
} from '../src/domain/plantingStones';
import { planBed } from '../src/domain/planner';
import { GERMANY } from '../src/domain/region';
import { suggestPlants } from '../src/domain/suggestions';
import type { Area, Bed, Garden } from '../src/domain/types';
import { BED, aGarden, aPlanting, on } from './builders';

/** 1,50 × 5,25 m, der Rand und eine Reihe in der Mitte aus Pflanzsteinen: von oben eine Acht. */
const EIGHT: Bed = { ...BED, cols: 6, rows: 21, stoneFields: 2 };
const RING: Bed = { ...BED, stoneFields: 1 };

function drawn(bed: Bed): string[] {
  return Array.from({ length: bed.rows }, (_, y) =>
    Array.from({ length: bed.cols }, (_, x) => (isStone(bed, x, y) ? 'S' : '#')).join(''),
  );
}

function cellsOf({ x, y, w, h }: Area): string[] {
  return Array.from({ length: w * h }, (_, i) => `${x + (i % w)},${y + Math.floor(i / w)}`);
}

function suggestionsAt(bed: Bed, x: number, y: number) {
  const garden: Garden = { beds: [bed], plantings: [] };
  const place = { garden, bed, area: { x, y, w: 1, h: 1 }, day: on(20, 5), region: GERMANY };
  return new Map(suggestPlants(place).map((suggestion) => [suggestion.plant.id, suggestion]));
}

describe('Pflanzsteine', () => {
  it('bilden einen Rand und auf Wunsch Reihen quer zur längeren Seite', () => {
    expect(drawn(RING)).toEqual(['SSSSSSSS', 'S######S', 'S######S', 'SSSSSSSS']);
    expect(drawn({ ...BED, cols: 9, stoneFields: 2 })).toEqual([
      'SSSSSSSSS',
      'S###S###S',
      'S###S###S',
      'SSSSSSSSS',
    ]);
    const rowsOfStone = drawn(EIGHT).flatMap((row, y) => (row === 'SSSSSS' ? [y] : []));
    expect(rowsOfStone).toEqual([0, 10, 20]);
  });

  it('folgen jeder Beetform', () => {
    const ground = shapedGround({ cols: 8, rows: 8 }, { shape: 'l', turns: 0 });
    const bed: Bed = { ...BED, ...ground, stoneFields: 1 };
    expect(drawn(bed).slice(0, 5)).toEqual(['SSSS####', 'S##S####', 'S##S####', 'S##S####', 'S##SSSSS']);
  });

  it('sind zwei Felder lang und decken genau die Steinfelder ab', () => {
    const { cols, rows } = EIGHT;
    for (const bed of [EIGHT, { ...EIGHT, cols: rows, rows: cols }, RING, { ...RING, cols: 7, rows: 5 }]) {
      const blocks = stoneBlocks(bed);
      const covered = blocks.flatMap(cellsOf);
      const stones = soilCells(bed).filter(({ x, y }) => isStone(bed, x, y));
      expect(covered.sort()).toEqual(stones.map(({ x, y }) => `${x},${y}`).sort());
      expect(blocks.filter(({ w, h }) => w * h === 1).length).toBeLessThanOrEqual(4);
    }
    expect(stoneBlocks(BED)).toEqual([]);
  });

  it('liegen auch groß und rund lückenlos und ohne sich zu überschneiden', () => {
    for (const stoneKind of STONE_KINDS) {
      for (const size of [{}, { cols: 21, rows: 6 }, { cols: 9, rows: 11 }]) {
        const bed: Bed = { ...EIGHT, ...size, stoneKind };
        const covered = stoneBlocks(bed).flatMap(cellsOf);
        const stones = soilCells(bed).filter(({ x, y }) => isStone(bed, x, y));
        expect(covered.sort(), stoneKind).toEqual(stones.map(({ x, y }) => `${x},${y}`).sort());
      }
    }
  });

  it('messen als große Steine zwei Felder in jede Richtung', () => {
    const wide: Bed = { ...BED, cols: 8, rows: 6, stoneFields: 1, stoneKind: 'large' };
    expect(drawn(wide)).toEqual(['SSSSSSSS', 'SSSSSSSS', 'SS####SS', 'SS####SS', 'SSSSSSSS', 'SSSSSSSS']);
    expect(stoneBlocks(wide).every(({ w, h }) => w === 2 && h === 2)).toBe(true);
    expect(hasRoomForStones({ ...wide, rows: 4 })).toBe(false);
  });

  it('wissen, auf welcher Seite das Beet aufhört', () => {
    const sidesAt = (x: number, y: number) =>
      stoneBlocks({ ...EIGHT, stoneKind: 'halfRound' }).find((block) => block.x === x && block.y === y)
        ?.outerSides;
    expect(sidesAt(0, 0)).toEqual([0, 3]);
    expect(sidesAt(2, 0)).toEqual([0]);
    expect(sidesAt(4, 4)).toEqual([1]);
    expect(sidesAt(2, 10)).toEqual([]);
  });

  it('sind rund erst ab der halben Tiefe dicht', () => {
    const ring: Bed = { ...BED, cols: 8, rows: 6, stoneFields: 1, stoneKind: 'round' };
    expect(soilOutline(ring).map(signedArea)).toEqual([6 * 4]);
    expect(soilOutline(RING)).toEqual(bedOutline(RING));
  });

  it('brauchen genug Platz für Erde dazwischen', () => {
    expect(hasRoomForStones(EIGHT)).toBe(true);
    expect(hasRoomForStones({ ...RING, cols: 2 })).toBe(false);
    expect(hasRoomForStones({ ...RING, cols: 5, stoneFields: 4 })).toBe(false);
  });

  it('bleiben auch am runden Beet eckig', () => {
    const round = { ...BED, ...shapedGround({ cols: 8, rows: 8 }, { shape: 'round', turns: 0 }) };
    const isOnGrid = (bed: Bed) =>
      bedOutline(bed).every((loop) => loop.every(({ x }) => Number.isInteger(x)));
    expect(isOnGrid(round)).toBe(false);
    expect(isOnGrid({ ...round, stoneFields: 1 })).toBe(true);
  });
});

describe('Pflanzen in und neben Pflanzsteinen', () => {
  it('stehen ganz im Stein oder ganz daneben', () => {
    expect(fitsInBed(EIGHT, { x: 1, y: 1, w: 4, h: 9 })).toBe(true);
    expect(fitsInBed(EIGHT, { x: 0, y: 0, w: 1, h: 6 })).toBe(true);
    expect(fitsInBed(EIGHT, { x: 0, y: 1, w: 2, h: 2 })).toBe(false);
    expect(fitsInBed(EIGHT, { x: 1, y: 9, w: 2, h: 3 })).toBe(false);
  });

  it('sind im Stein klein und genügsam', () => {
    const inStone = suggestionsAt(EIGHT, 0, 3);
    for (const id of ['thymian', 'schnittlauch', 'pfluecksalat', 'erdbeere', 'tagetes']) {
      expect(stoneProblem(EIGHT, plantById(id), { x: 0, y: 3, w: 1, h: 1 }), id).toBeUndefined();
    }
    for (const id of ['tomate', 'moehre', 'phacelia']) {
      expect(inStone.get(id), id).toMatchObject({ rating: 'impossible' });
      expect(inStone.get(id)?.reason).toContain('mehr Erde, als in einen Pflanzstein passt');
    }
    expect(suggestionsAt(EIGHT, 2, 3).get('tomate')?.planting?.area).toMatchObject({ w: 2, h: 2 });
  });

  it('kommen im fertigen Plan an die passende Stelle', () => {
    const { wanted, fillers, leftOut } = planBed({
      garden: { beds: [EIGHT], plantings: [] },
      bed: EIGHT,
      region: GERMANY,
      from: on(1, 1),
      wishes: ['tomate', 'moehre', 'thymian', 'schnittlauch'],
      fillGaps: true,
    });
    expect(leftOut).toEqual([]);
    for (const { plantId, area } of [...wanted, ...fillers]) {
      expect(fitsInBed(EIGHT, area), plantId).toBe(true);
      expect(stoneProblem(EIGHT, plantById(plantId), area), plantId).toBeUndefined();
    }
    const herbs = wanted.filter(({ plantId }) => plantById(plantId).category === 'herb');
    expect(herbs.length).toBeGreaterThan(0);
    expect(herbs.every(({ area }) => isStone(EIGHT, area.x, area.y))).toBe(true);
  });

  it('gelten ohne Steine wie bisher', () => {
    expect(PLANTS.filter((plant) => stoneProblem(BED, plant, { x: 0, y: 0, w: 1, h: 1 }))).toEqual([]);
  });

  it('verhindern einen neuen Rand, auf dem sie halb stünden', () => {
    const tomato = aPlanting({ area: { x: 0, y: 1, w: 2, h: 2 } });
    expect(resizeProblem(aGarden(tomato), RING)).toContain('halb auf den Pflanzsteinen');
    const inside = aPlanting({ area: { x: 1, y: 1, w: 2, h: 2 } });
    expect(resizeProblem(replaceBed(aGarden(inside), BED), RING)).toBeUndefined();
  });
});
