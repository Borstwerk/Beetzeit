import { isSoil, soilCells, type BedGround } from './bedShape';
import { kindOf } from './catalog';
import { soilNeedOf } from './catalog/soilNeeds';
import type { Area, Bed, Plant, StoneFields } from './types';

/** Fläche eines Beets samt den Pflanzsteinen darin. */
export type StoneGround = BedGround & Pick<Bed, 'stoneFields'>;

export const STONE_FIELDS: readonly StoneFields[] = [1, 2, 3, 4];
/** Übliche Pflanzsteine sind 50 × 25 cm groß und 20 cm hoch. */
export const STONE_HEIGHT_CM = 20;
const NEIGHBOURS = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ dx, dy })));

/** Liegt hier ein Pflanzstein? Sie bilden den Rand und auf Wunsch Reihen quer durchs Beet. */
export function isStone(ground: StoneGround, x: number, y: number): boolean {
  if (ground.stoneFields === undefined || !isSoil(ground, x, y)) return false;
  const isAtEdge = NEIGHBOURS.some(({ dx, dy }) => !isSoil(ground, x + dx, y + dy));
  return isAtEdge || crossRows(ground).includes(isLengthwise(ground) ? y : x);
}

/** Die einzelnen Steine, je zwei Felder lang. Geht es nicht auf, liegt am Ende ein halber. */
export function stoneBlocks(ground: StoneGround): Area[] {
  const open = new Set(
    soilCells(ground)
      .filter(({ x, y }) => isStone(ground, x, y))
      .map(({ x, y }) => y * ground.cols + x),
  );
  const [along, across] = isLengthwise(ground) ? [ground.cols, 1] : [1, ground.cols];
  const blocks: Area[] = [];
  for (const cell of open) {
    const step = [along, across].find(
      (offset) => open.has(cell + offset) && isSameLine(ground, cell, offset),
    );
    open.delete(cell);
    if (step) open.delete(cell + step);
    const [w, h] = [step === 1 ? 2 : 1, step === ground.cols ? 2 : 1];
    blocks.push({ x: cell % ground.cols, y: Math.floor(cell / ground.cols), w, h });
  }
  return blocks;
}

/** Bleibt zwischen den Steinen überall Erde? */
export function hasRoomForStones(ground: StoneGround): boolean {
  const rows = crossRows(ground);
  const isSpread = rows.every((row, i) => i === 0 || row - (rows[i - 1] ?? 0) > 1);
  return isSpread && soilCells(ground).some(({ x, y }) => !isStone(ground, x, y));
}

/**
 * Warum die Pflanze nicht in einen Stein passt – oder `undefined`, auch wenn dort gar keiner liegt. Gründüngung
 * wüchse im Stein zwar, soll aber die Erde im Beet verbessern.
 */
export function stoneProblem(ground: StoneGround, plant: Plant, area: Area): string | undefined {
  if (!isStone(ground, area.x, area.y) || suitsStone(plant)) return undefined;
  return `${plant.name} braucht mehr Erde, als in einen Pflanzstein passt.`;
}

function suitsStone(plant: Plant): boolean {
  const isFrugal = plant.demand === 'medium' || plant.demand === 'low';
  return isFrugal && 'perCell' in plant.spacing && soilNeedOf(kindOf(plant)).cm <= STONE_HEIGHT_CM;
}

/** Steinreihen liegen quer zur längeren Seite, die äußeren beiden gehören zum Rand. */
function crossRows(ground: StoneGround): number[] {
  const { stoneFields = 0 } = ground;
  const last = Math.max(ground.cols, ground.rows) - 1;
  return Array.from({ length: stoneFields + 1 }, (_, i) => Math.round((i * last) / stoneFields));
}

function isLengthwise({ cols, rows }: BedGround): boolean {
  return rows > cols;
}

/** Das letzte Feld einer Reihe hat rechts keinen Nachbarn, auch wenn die Nummern aufeinander folgen. */
function isSameLine({ cols }: BedGround, cell: number, offset: number): boolean {
  return offset !== 1 || cols === 1 || (cell + 1) % cols !== 0;
}
