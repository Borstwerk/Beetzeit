import { describe, expect, it } from 'vitest';
import { CELL, cellAt, groundRect } from '../src/scene/layout';
import { BED } from './builders';

describe('Antippen im 3D-Bild', () => {
  it('findet zu jedem Feld sein eigenes Feld zurück', () => {
    for (let x = 0; x < BED.cols; x++) {
      for (let y = 0; y < BED.rows; y++) {
        const { centerX, centerZ } = groundRect(BED, { x, y, w: 1, h: 1 });
        expect(cellAt(BED, centerX, centerZ)).toEqual({ x, y });
      }
    }
  });

  it('nimmt am Rand das nächste Feld und weit daneben keines', () => {
    const southEdge = (BED.rows / 2) * CELL;
    expect(cellAt(BED, 0.01, southEdge + 0.1)).toEqual({ x: 4, y: 3 });
    expect(cellAt(BED, 0.01, southEdge + 0.4)).toBeUndefined();
  });
});
