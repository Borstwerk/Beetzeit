import { bedOutline } from '../domain/bedOutline';
import type { BedGround } from '../domain/bedShape';
import { svg } from './dom';

/** Umriss des Beets von oben: Erde mit Holzrand. Ein Feld ist eine Längeneinheit. */
export function bedDrawing(ground: BedGround): SVGSVGElement {
  const path = bedOutline(ground)
    .map((loop) => `M${loop.map(({ x, y }) => `${round(x)} ${round(y)}`).join('L')}Z`)
    .join('');
  return svg(
    'svg',
    { class: 'bed-drawing', viewBox: `0 0 ${ground.cols} ${ground.rows}`, 'aria-hidden': 'true' },
    svg('path', { d: path }),
  );
}

function round(value: number): string {
  return String(Math.round(value * 100) / 100);
}
