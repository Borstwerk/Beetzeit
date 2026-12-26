import { bedOutline, type OutlinedBed } from '../domain/bedOutline';
import { stoneBlocks } from '../domain/plantingStones';
import type { Area } from '../domain/types';
import { svg } from './dom';

/** Wie breit die Wand eines Pflanzsteins gezeichnet wird, in Feldern. */
const STONE_WALL = 0.16;

/** Umriss des Beets von oben: Erde mit Rand aus Holz, Stein oder Ton. Ein Feld ist eine Längeneinheit. */
export function bedDrawing(ground: OutlinedBed): SVGSVGElement {
  return svg(
    'svg',
    {
      class: `bed-drawing ${ground.kind ?? ''}`.trim(),
      viewBox: `0 0 ${ground.cols} ${ground.rows}`,
      'aria-hidden': 'true',
    },
    ...bedShapes(ground),
  );
}

/** Umriss und Pflanzsteine, für andere Zeichnungen. */
export function bedShapes(ground: OutlinedBed): SVGElement[] {
  return [bedPath(ground), ...stoneBlocks(ground).map(stoneShape)];
}

/** Der Strich ist die Wand, dazwischen bleibt die Erde zu sehen. */
function stoneShape({ x, y, w, h }: Area): SVGRectElement {
  return svg('rect', {
    class: 'stone',
    x: String(x + STONE_WALL / 2),
    y: String(y + STONE_WALL / 2),
    width: String(w - STONE_WALL),
    height: String(h - STONE_WALL),
    'stroke-width': String(STONE_WALL * 0.8),
  });
}

function bedPath(ground: OutlinedBed): SVGPathElement {
  const path = bedOutline(ground)
    .map((loop) => `M${loop.map(({ x, y }) => `${round(x)} ${round(y)}`).join('L')}Z`)
    .join('');
  return svg('path', { d: path, ...(ground.stoneFields ? { class: 'stone-edge' } : {}) });
}

function round(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}
