import { soilOutline, type OutlinedBed } from '../domain/bedOutline';
import { areStonesRound, stoneBlocks, type StoneBlock } from '../domain/plantingStones';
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
  return [bedPath(ground), ...stoneBlocks(ground).map((block) => stoneShape(block, ground))];
}

/** Der Strich ist die Wand, dazwischen bleibt die Erde zu sehen. */
function stoneShape(block: StoneBlock, ground: OutlinedBed): SVGElement {
  const { x, y, w, h } = block;
  const isRound = areStonesRound(ground);
  return svg(
    'g',
    {
      class: isRound ? 'stone stone-round' : 'stone',
      'stroke-width': String(STONE_WALL * 0.8),
      transform: `translate(${x + w / 2} ${y + h / 2})`,
    },
    ...(isRound ? [ring(block, ground)] : [box(block)]),
    ...(ground.stoneKind === 'divided' && w !== h ? [strut(block)] : []),
  );
}

function box({ w, h }: StoneBlock): SVGElement {
  const [width, height] = [w - STONE_WALL, h - STONE_WALL];
  return svg('rect', {
    x: String(-width / 2),
    y: String(-height / 2),
    width: String(width),
    height: String(height),
  });
}

/** Halbrunde Steine zeigen mit der Rundung nach außen. */
function ring({ w, outerSides: [front = 0] }: StoneBlock, { stoneKind }: OutlinedBed): SVGElement {
  const radius = (w - STONE_WALL) / 2;
  if (stoneKind === 'round') return svg('circle', { r: String(radius) });
  return svg('path', {
    d: `M${-radius} ${radius}V0A${radius} ${radius} 0 0 1 ${radius} 0V${radius}Z`,
    transform: `rotate(${front * 90})`,
  });
}

function strut({ w, h }: StoneBlock): SVGElement {
  const end = 0.5 - STONE_WALL / 2;
  return svg('path', { d: w > h ? `M0 ${-end}V${end}` : `M${-end} 0H${end}` });
}

function bedPath(ground: OutlinedBed): SVGPathElement {
  const path = soilOutline(ground)
    .map((loop) => `M${loop.map(({ x, y }) => `${round(x)} ${round(y)}`).join('L')}Z`)
    .join('');
  return svg('path', { d: path, class: edgeClass(ground) });
}

/** Zwischen runden Steinen liegt die Erde frei, dort gibt es keinen Rand zu zeichnen. */
function edgeClass(ground: OutlinedBed): string {
  if (areStonesRound(ground)) return 'bed-soil open-edge';
  return ground.stoneFields ? 'bed-soil stone-edge' : 'bed-soil';
}

function round(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}
