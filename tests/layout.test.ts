import { describe, expect, it } from 'vitest';
import { CELL, cellAt, groundRect } from '../src/scene/layout';
import { BED, drawnBed } from './builders';

describe('Antippen im 3D-Bild', () => {
  it('findet zu jedem Feld sein eigenes Feld zurück', () => {
    for (let x = 0; x < BED.cols; x++) {
      for (let y = 0; y < BED.rows; y++) {
        const { centerX, centerZ } = groundRect(BED, { x, y, w: 1, h: 1 });
        expect(cellAt(BED, centerX, centerZ)).toEqual({ x, y });
      }
    }
  });

  it('trifft in einer Aussparung nichts, an ihrem Rand das nächste Feld', () => {
    const bed = drawnBed('#...', '#...', '####');
    const middleOf = (x: number, y: number) => groundRect(bed, { x, y, w: 1, h: 1 });
    const gap = middleOf(2, 0);
    const besideSoil = middleOf(1, 0);
    expect(cellAt(bed, gap.centerX, gap.centerZ)).toBeUndefined();
    expect(cellAt(bed, besideSoil.centerX, besideSoil.centerZ)).toEqual({ x: 0, y: 0 });
  });

  it('nimmt am Rand das nächste Feld und weit daneben keines', () => {
    const southEdge = (BED.rows / 2) * CELL;
    expect(cellAt(BED, 0.01, southEdge + 0.1)).toEqual({ x: 4, y: 3 });
    expect(cellAt(BED, 0.01, southEdge + 0.4)).toBeUndefined();
  });
});
