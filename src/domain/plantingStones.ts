import { isNearEdge, isSoil, soilCells, type BedGround } from './bedShape';
import { kindOf } from './catalog';
import { soilNeedOf } from './catalog/soilNeeds';
import type { Area, Bed, Plant, StoneFields, StoneKind } from './types';

/** Fläche eines Beets samt den Pflanzsteinen darin. */
type StoneGround = BedGround & Pick<Bed, 'stoneFields' | 'stoneKind'>;

/** Ein Stein auf dem Raster. */
export interface StoneBlock extends Area {
  /** Seiten, hinter denen das Beet aufhört. Leer bei Steinen mitten im Beet. */
  readonly outerSides: readonly Side[];
}

/** Himmelsrichtungen im Uhrzeigersinn, 0 ist Norden. */
export type Side = 0 | 1 | 2 | 3;

type Size = Pick<Area, 'w' | 'h'>;

export const STONE_FIELDS: readonly StoneFields[] = [1, 2, 3, 4];
export const STONE_KINDS: readonly StoneKind[] = ['divided', 'large', 'round', 'halfRound'];
/** Schmale Steine sind meist 50 × 25 cm groß und 20 cm hoch. */
const NARROW_HEIGHT_CM = 20;
/** Große gibt es mit 60 × 40, halbrunde mit 40 × 35 cm, beide 25 cm hoch. Auf dem Raster zählen sie 50 × 50 cm. */
const WIDE_HEIGHT_CM = 25;
const WIDE: Size = { w: 2, h: 2 };
const SINGLE: Size = { w: 1, h: 1 };
const SIDES: readonly { readonly side: Side; readonly dx: number; readonly dy: number }[] = [
  { side: 0, dx: 0, dy: -1 },
  { side: 1, dx: 1, dy: 0 },
  { side: 2, dx: 0, dy: 1 },
  { side: 3, dx: -1, dy: 0 },
];

/** Zwischen runden Steinen bleiben Lücken, eckige schließen dicht. */
export function areStonesRound({ stoneFields, stoneKind }: Pick<Bed, 'stoneFields' | 'stoneKind'>): boolean {
  return stoneFields !== undefined && (stoneKind === 'round' || stoneKind === 'halfRound');
}

export function stoneHeightCm(ground: Pick<Bed, 'stoneKind'>): number {
  return stoneDepth(ground) > 1 ? WIDE_HEIGHT_CM : NARROW_HEIGHT_CM;
}

/** Liegt hier ein Pflanzstein? Sie bilden den Rand und auf Wunsch Reihen quer durchs Beet. */
export function isStone(ground: StoneGround, x: number, y: number): boolean {
  if (ground.stoneFields === undefined || !isSoil(ground, x, y)) return false;
  const depth = stoneDepth(ground);
  const position = isLengthwise(ground) ? y : x;
  return (
    isNearEdge(ground, { x, y }, depth) ||
    crossRows(ground).some((row) => position >= row && position < row + depth)
  );
}

/** Die einzelnen Steine. Geht es nicht auf, füllen kleinere die Reste. */
export function stoneBlocks(ground: StoneGround): StoneBlock[] {
  const key = (x: number, y: number): string => `${x},${y}`;
  const stones = soilCells(ground).filter(({ x, y }) => isStone(ground, x, y));
  const open = new Set(stones.map(({ x, y }) => key(x, y)));
  const blocks: StoneBlock[] = [];
  for (const { x, y } of stones) {
    if (!open.has(key(x, y))) continue;
    const isFree = (size: Size): boolean =>
      cellsOf({ x, y, ...size }).every((cell) => open.has(key(cell.x, cell.y)));
    const block = { x, y, ...(blockSizes(ground).find(isFree) ?? SINGLE) };
    for (const cell of cellsOf(block)) open.delete(key(cell.x, cell.y));
    blocks.push({ ...block, outerSides: outerSides(ground, block) });
  }
  return blocks;
}

/** Womit ein Feld belegt wird, das Größte zuerst. */
function blockSizes(ground: StoneGround): Size[] {
  const [upright, flat] = [
    { w: 1, h: 2 },
    { w: 2, h: 1 },
  ];
  if (areStonesRound(ground)) return [WIDE];
  const pairs = isLengthwise(ground) ? [upright, flat] : [flat, upright];
  return ground.stoneKind === 'large' ? [WIDE, ...pairs] : pairs;
}

function outerSides(ground: BedGround, block: Area): Side[] {
  const isOutside = (dx: number, dy: number): boolean =>
    cellsOf(block).every(({ x, y }) => !isSoil(ground, x + dx * block.w, y + dy * block.h));
  return SIDES.filter(({ dx, dy }) => isOutside(dx, dy)).map(({ side }) => side);
}

function cellsOf({ x, y, w, h }: Area): { x: number; y: number }[] {
  return Array.from({ length: w * h }, (_, i) => ({ x: x + (i % w), y: y + Math.floor(i / w) }));
}

/** Wie viele Felder ein Stein von außen nach innen misst. */
function stoneDepth({ stoneKind }: Pick<Bed, 'stoneKind'>): number {
  return stoneKind === undefined || stoneKind === 'divided' ? 1 : 2;
}

/** Teilen die Reihen quer durchs Beet es in gleich große Stücke? Ohne solche Reihen gibt es nichts zu teilen. */
export function areStoneRowsEven(ground: StoneGround): boolean {
  const { stoneFields = 1 } = ground;
  return (Math.max(ground.cols, ground.rows) - stoneDepth(ground)) % stoneFields === 0;
}

/** Bleibt zwischen den Steinen überall Erde? */
export function hasRoomForStones(ground: StoneGround): boolean {
  const rows = crossRows(ground);
  const isSpread = rows.every((row, i) => i === 0 || row - (rows[i - 1] ?? 0) > stoneDepth(ground));
  return isSpread && soilCells(ground).some(({ x, y }) => !isStone(ground, x, y));
}

/**
 * Warum die Pflanze nicht in einen Stein passt – oder `undefined`, auch wenn dort gar keiner liegt. Gründüngung
 * wüchse im Stein zwar, soll aber die Erde im Beet verbessern.
 */
export function stoneProblem(ground: StoneGround, plant: Plant, area: Area): string | undefined {
  if (!isStone(ground, area.x, area.y) || suitsStone(plant, stoneHeightCm(ground))) return undefined;
  return `${plant.name} braucht mehr Erde, als in einen Pflanzstein passt.`;
}

function suitsStone(plant: Plant, heightCm: number): boolean {
  const isFrugal = plant.demand === 'medium' || plant.demand === 'low';
  return isFrugal && 'perCell' in plant.spacing && soilNeedOf(kindOf(plant)).cm <= heightCm;
}

/** Steinreihen liegen quer zur längeren Seite, die äußeren beiden gehören zum Rand. */
function crossRows(ground: StoneGround): number[] {
  const { stoneFields = 0 } = ground;
  const last = Math.max(ground.cols, ground.rows) - stoneDepth(ground);
  return Array.from({ length: stoneFields + 1 }, (_, i) => Math.round((i * last) / stoneFields));
}

function isLengthwise({ cols, rows }: BedGround): boolean {
  return rows > cols;
}
