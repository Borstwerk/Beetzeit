import { describe, expect, it } from 'vitest';
import { soilOutline } from '../src/domain/bedOutline';
import { stoneBlocks } from '../src/domain/plantingStones';
import type { Bed } from '../src/domain/types';
import { CELL, plantSpots } from '../src/scene/layout';
import { keepInRings, soilTest } from '../src/scene/stoneSoil';
import { BED } from './builders';

const RINGS: Bed = { ...BED, cols: 8, rows: 7, stoneFields: 1, stoneKind: 'round' };
const DENSE = { perCell: 16 } as const;

describe('Erde und Pflanzen in runden Pflanzsteinen', () => {
  it('stehen in jedem Ring, auch wenn sie dicht wachsen', () => {
    for (const stone of stoneBlocks(RINGS)) {
      for (const { x, z } of plantSpots(RINGS, stone, DENSE).map(keepInRings(RINGS))) {
        const fromCenter = Math.hypot(
          x / CELL + RINGS.cols / 2 - stone.x - stone.w / 2,
          z / CELL + RINGS.rows / 2 - stone.y - stone.h / 2,
        );
        expect(fromCenter).toBeLessThan((stone.w / 2) * 0.73);
      }
    }
  });

  it('bleiben außen in den Lücken zwischen den Ringen weg', () => {
    const isSoilAt = soilTest(RINGS, soilOutline(RINGS));
    expect(isSoilAt(1, 1)).toBe(true);
    expect(isSoilAt(2, 0.1)).toBe(false);
    expect(isSoilAt(2, 1.8)).toBe(true);
  });

  it('ändern an eckigen Steinen nichts', () => {
    const spot = { x: 0.1, z: 0.2 };
    expect(keepInRings({ ...RINGS, stoneKind: 'large' })(spot)).toBe(spot);
  });
});
