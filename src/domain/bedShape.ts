import type { Bed } from './types';

/** Vorlagen für die Form. Gerundetes wird beim Planen in Feldern angenähert. */
export const BED_SHAPES = ['rectangle', 'l', 'u', 'round', 'keyhole', 'split'] as const;
export type BedShape = (typeof BED_SHAPES)[number];

export interface ShapeChoice {
  readonly shape: BedShape;
  /** Vierteldrehungen im Uhrzeigersinn, 0 bis 3. */
  readonly turns: number;
}

/** Größe und Form eines Beets, ohne Name und Art. */
export type BedGround = Pick<Bed, 'cols' | 'rows' | 'soil'>;
type Size = Pick<Bed, 'cols' | 'rows'>;
type CellTest = (x: number, y: number) => boolean;

export const SOIL = '#';
const NO_SOIL = '.';
/** Ein Meter: So breite Streifen lassen sich von einer Seite noch bearbeiten. */
const MAX_ARM = 4;
/** So viele Felder weit reicht ein Arm vom Rand aus, also 75 cm. */
const REACH = 3;
/** Kleiner bliebe neben dem Weg kaum Erde übrig. Dann ist das Beet einfach rund. */
const MIN_KEYHOLE = 5;
/** So weit ragt der Rand eines runden Beets über das Raster, damit mehr ganze Felder hineinpassen. In Feldern. */
export const ROUND_MARGIN = 0.42;

/** Ist hier Erde? Außerhalb des Beets nie. */
export function isSoil({ cols, rows, soil }: BedGround, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
  return soil === undefined || soil[y]?.[x] === SOIL;
}

/** Hört die Erde höchstens `reach` Felder entfernt auf, auch schräg? */
export function isNearEdge(ground: BedGround, { x, y }: { x: number; y: number }, reach: number): boolean {
  const steps = Array.from({ length: 2 * reach + 1 }, (_, i) => i - reach);
  return steps.some((dx) => steps.some((dy) => !isSoil(ground, x + dx, y + dy)));
}

export function soilCells(ground: BedGround): { readonly x: number; readonly y: number }[] {
  return Array.from({ length: ground.cols * ground.rows }, (_, i) => ({
    x: i % ground.cols,
    y: Math.floor(i / ground.cols),
  })).filter(({ x, y }) => isSoil(ground, x, y));
}

/** Baut die Fläche Feld für Feld auf. Ist überall Erde, braucht es keine eigene Angabe. */
export function createGround({ cols, rows }: Size, hasSoil: CellTest): BedGround {
  const soil = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => (hasSoil(x, y) ? SOIL : NO_SOIL)).join(''),
  );
  const isFull = soil.every((row) => !row.includes(NO_SOIL));
  return isFull ? { cols, rows } : { cols, rows, soil };
}

export function shapedGround(size: Size, { shape, turns }: ShapeChoice): BedGround {
  const isTurned = turns % 2 === 1;
  const upright = isTurned ? { cols: size.rows, rows: size.cols } : size;
  const hasSoil = SHAPES[shape](upright);
  return createGround(size, (x, y) => {
    let cell = { x, y, cols: size.cols, rows: size.rows };
    for (let turn = 0; turn < turns; turn++) {
      cell = { x: cell.y, y: cell.cols - 1 - cell.x, cols: cell.rows, rows: cell.cols };
    }
    return hasSoil(cell.x, cell.y);
  });
}

/** Neue Größe für eine selbst angetippte Form: Was dazukommt, ist Erde. */
export function resizedGround(ground: BedGround, size: Size): BedGround {
  return createGround(size, (x, y) => x >= ground.cols || y >= ground.rows || isSoil(ground, x, y));
}

export function withCell(ground: BedGround, cell: { x: number; y: number }, hasSoil: boolean): BedGround {
  return createGround(ground, (x, y) => (x === cell.x && y === cell.y ? hasSoil : isSoil(ground, x, y)));
}

/** Welche Vorlage ergibt genau diese Fläche? `undefined` bei einer selbst angetippten Form. */
export function recognizeShape(ground: BedGround): ShapeChoice | undefined {
  if (!ground.soil) return { shape: 'rectangle', turns: 0 };
  const wanted = ground.soil.join();
  return BED_SHAPES.flatMap((shape) => [0, 1, 2, 3].map((turns) => ({ shape, turns }))).find(
    (choice) => shapedGround(ground, choice).soil?.join() === wanted,
  );
}

/** Gibt es Stellen, die von jedem Rand zu weit weg sind? */
export function isHardToReach(ground: BedGround): boolean {
  const nearby = Array.from({ length: 2 * REACH + 1 }, (_, i) => i - REACH);
  return soilCells(ground).some(({ x, y }) =>
    nearby.every((dx) => nearby.every((dy) => isSoil(ground, x + dx, y + dy))),
  );
}

/** Breite des Wegs in einem Schlüssellochbeet. Gerade oder ungerade wie das Beet, damit er in der Mitte liegt. */
export function keyholePath(cols: number): number {
  if (cols % 2 === 0) return 2;
  return cols >= 9 ? 3 : 1;
}

const SHAPES: Readonly<Record<BedShape, (size: Size) => CellTest>> = {
  rectangle: () => () => true,
  l: ({ cols, rows }) => {
    const [upright, foot] = [arm(cols, 2), arm(rows, 2)];
    return (x, y) => x < upright || y >= rows - foot;
  },
  u: ({ cols, rows }) => {
    const [side, foot] = [arm(cols, 3), arm(rows, 2)];
    return (x, y) => x < side || x >= cols - side || y >= rows - foot;
  },
  round: isInEllipse,
  keyhole: (size) => {
    const isRound = isInEllipse(size);
    if (Math.min(size.cols, size.rows) < MIN_KEYHOLE) return isRound;
    const half = keyholePath(size.cols) / 2;
    const isPath: CellTest = (x, y) =>
      Math.abs(x + 0.5 - size.cols / 2) < half && y + 0.5 > size.rows / 2 - half;
    return (x, y) => isRound(x, y) && !isPath(x, y);
  },
  split:
    ({ rows }) =>
    (_, y) =>
      rows < 3 || y !== Math.floor(rows / 2),
};

function arm(length: number, parts: number): number {
  return Math.max(1, Math.min(MAX_ARM, Math.floor(length / parts)));
}

/** Ein Feld zählt, wenn es ganz innerhalb des Rands liegt. */
function isInEllipse({ cols, rows }: Size): CellTest {
  const reach = (cell: number, count: number): number =>
    (Math.abs(cell + 0.5 - count / 2) + 0.5) / (count / 2 + ROUND_MARGIN);
  return (x, y) => reach(x, cols) ** 2 + reach(y, rows) ** 2 <= 1;
}
