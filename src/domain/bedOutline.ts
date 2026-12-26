import { areStonesRound } from './plantingStones';
import type { Bed } from './types';
import { ROUND_MARGIN, isNearEdge, keyholePath, recognizeShape, soilCells, type BedGround } from './bedShape';

/** Was über den Umriss entscheidet. */
export type OutlinedBed = BedGround & Partial<Pick<Bed, 'kind' | 'stoneFields' | 'stoneKind'>>;

/** Punkt auf dem Beetraster, in Feldern ab der Nordwestecke. */
export interface Corner {
  readonly x: number;
  readonly y: number;
}

/** Geschlossener Linienzug. Die Erde liegt immer rechts der Laufrichtung, auch bei Löchern in der Mitte. */
export type Loop = readonly Corner[];

const CURVE_POINTS = 64;
/** Bis 75 cm sind quadratische Gefäße runde Kübel, größere eher Kisten. In Feldern. */
const LARGEST_ROUND_POT = 3;
/** So viel Rand je Feld, dass auch die Pflanzen in den Ecken des Rasters noch in der Erde stehen. */
const POT_MARGIN_PER_CELL = 0.135;

/** Der Rand des Beets zum Zeichnen: Rundes wirklich rund, alles andere und eckige Steine entlang der Felder. */
export function bedOutline(ground: OutlinedBed): Loop[] {
  if (ground.stoneFields) return traceCells(soilCells(ground));
  if (isRoundPot(ground)) return [roundLoop(ground, ground.cols * POT_MARGIN_PER_CELL)];
  const { shape, turns } = recognizeShape(ground) ?? {};
  if (turns === undefined || (shape !== 'round' && shape !== 'keyhole')) return traceCells(soilCells(ground));
  const isTurned = turns % 2 === 1;
  let size = isTurned ? { cols: ground.rows, rows: ground.cols } : { cols: ground.cols, rows: ground.rows };
  let loop = shape === 'round' ? roundLoop(size) : keyholeLoop(size);
  for (let turn = 0; turn < turns; turn++) {
    const height = size.rows;
    loop = loop.map(({ x, y }) => ({ x: height - y, y: x }));
    size = { cols: size.rows, rows: size.cols };
  }
  return [loop];
}

/**
 * Wie weit die Erde am Stück reicht. Zwischen runden Steinen endet sie auf halber Tiefe, dort berühren sie sich. Was in
 * den Steinen selbst liegt, kommt dazu.
 */
export function soilOutline(ground: OutlinedBed): Loop[] {
  if (!areStonesRound(ground)) return bedOutline(ground);
  return traceCells(soilCells(ground).filter((cell) => !isNearEdge(ground, cell, 1)));
}

export function isRoundPot({ kind, cols, rows }: OutlinedBed): boolean {
  return kind === 'pot' && cols === rows && cols <= LARGEST_ROUND_POT;
}

/** Löcher laufen andersherum und haben deshalb eine negative Fläche. */
export function signedArea(loop: Loop): number {
  return loop.reduce((sum, { x, y }, i) => {
    const next = loop[(i + 1) % loop.length] ?? { x, y };
    return sum + (x * next.y - next.x * y) / 2;
  }, 0);
}

/** Liegt der Punkt in der Erde? Zählt, wie oft ein Strahl nach Osten den Rand kreuzt. */
export function isInside(loops: readonly Loop[], x: number, y: number): boolean {
  let crossings = 0;
  for (const loop of loops) {
    let previous = loop.at(-1);
    for (const corner of loop) {
      if (previous && previous.y > y !== corner.y > y) {
        const share = (y - corner.y) / (previous.y - corner.y);
        if (x < corner.x + share * (previous.x - corner.x)) crossings++;
      }
      previous = corner;
    }
  }
  return crossings % 2 === 1;
}

function roundLoop(size: { cols: number; rows: number }, margin = ROUND_MARGIN): Loop {
  return arc(size, 0, 2 * Math.PI, margin).slice(0, -1);
}

/** Runder Rand mit einem Weg von Süden bis zur Mitte. */
function keyholeLoop(size: { cols: number; rows: number }): Loop {
  const half = keyholePath(size.cols) / 2;
  const opening = Math.asin(half / (size.cols / 2 + ROUND_MARGIN));
  const top = size.rows / 2 - half;
  return [
    ...arc(size, Math.PI / 2 + opening, (5 / 2) * Math.PI - opening),
    { x: size.cols / 2 + half, y: top },
    { x: size.cols / 2 - half, y: top },
  ];
}

/** Bogen im Uhrzeigersinn, 0 ist Osten. */
function arc(
  { cols, rows }: { cols: number; rows: number },
  from: number,
  to: number,
  margin = ROUND_MARGIN,
): Corner[] {
  return Array.from({ length: CURVE_POINTS + 1 }, (_, i) => {
    const angle = from + ((to - from) * i) / CURVE_POINTS;
    return {
      x: cols / 2 + (cols / 2 + margin) * Math.cos(angle),
      y: rows / 2 + (rows / 2 + margin) * Math.sin(angle),
    };
  });
}

type Cell = Corner;

interface Edge {
  readonly from: Corner;
  readonly dx: number;
  readonly dy: number;
}

/** Läuft am Rand der Felder entlang. */
function traceCells(cells: readonly Cell[]): Loop[] {
  const open = new Map(cellEdges(cells).map((edge) => [edgeKey(edge.from, edge), edge]));
  const loops: Loop[] = [];
  for (const start of open.values()) {
    const loop: Corner[] = [];
    let edge: Edge | undefined = start;
    while (edge) {
      open.delete(edgeKey(edge.from, edge));
      const end: Corner = { x: edge.from.x + edge.dx, y: edge.from.y + edge.dy };
      const next: Edge | undefined = turnsFrom(edge)
        .map((turn) => open.get(edgeKey(end, turn)))
        .find((candidate) => candidate !== undefined);
      // Nur Ecken zählen, nicht jedes Feld dazwischen.
      if ((next ?? start).dx !== edge.dx || (next ?? start).dy !== edge.dy) loop.push(end);
      edge = next;
    }
    loops.push(loop);
  }
  return loops;
}

function cellEdges(cells: readonly Cell[]): Edge[] {
  const known = new Set(cells.map(({ x, y }) => `${x},${y}`));
  const isOutside = (x: number, y: number): boolean => !known.has(`${x},${y}`);
  return cells.flatMap(({ x, y }) =>
    [
      { from: { x, y }, dx: 1, dy: 0, isOuter: isOutside(x, y - 1) },
      { from: { x: x + 1, y }, dx: 0, dy: 1, isOuter: isOutside(x + 1, y) },
      { from: { x: x + 1, y: y + 1 }, dx: -1, dy: 0, isOuter: isOutside(x, y + 1) },
      { from: { x, y: y + 1 }, dx: 0, dy: -1, isOuter: isOutside(x - 1, y) },
    ].filter(({ isOuter }) => isOuter),
  );
}

/** Zuerst nach rechts: So bleiben Felder getrennt, die sich nur an einer Ecke berühren. */
function turnsFrom({ dx, dy }: Edge): Pick<Edge, 'dx' | 'dy'>[] {
  return [
    { dx: -dy, dy: dx },
    { dx, dy },
    { dx: dy, dy: -dx },
  ];
}

function edgeKey({ x, y }: Corner, { dx, dy }: Pick<Edge, 'dx' | 'dy'>): string {
  // `+ 0` macht aus -0 eine 0.
  return [x, y, dx + 0, dy + 0].join();
}
