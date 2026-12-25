import { bedOutline } from '../domain/bedOutline';
import type { BedGround } from '../domain/bedShape';
import type { BedKind } from '../domain/types';
import { svg } from './dom';

/** Umriss des Beets von oben: Erde mit Rand aus Holz oder Ton. Ein Feld ist eine Längeneinheit. */
export function bedDrawing(ground: BedGround & { readonly kind?: BedKind }): SVGSVGElement {
  return svg(
    'svg',
    {
      class: `bed-drawing ${ground.kind ?? ''}`.trim(),
      viewBox: `0 0 ${ground.cols} ${ground.rows}`,
      'aria-hidden': 'true',
    },
    bedPath(ground),
  );
}

/** Nur der Umriss, für andere Zeichnungen. */
export function bedPath(ground: BedGround & { readonly kind?: BedKind }): SVGPathElement {
  const path = bedOutline(ground)
    .map((loop) => `M${loop.map(({ x, y }) => `${round(x)} ${round(y)}`).join('L')}Z`)
    .join('');
  return svg('path', { d: path });
}

function round(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}
