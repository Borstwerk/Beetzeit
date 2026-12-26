import type { Bed } from '../domain/types';
import type { GardenLayout } from '../domain/site';
import { plotSize, type PlotSize } from './gardenPlot';
import { CELL, soilLevel } from './layout';

/** Wo ein Beet steht: seine Mitte in Metern, von der Bildmitte aus. */
export interface Place {
  readonly bed: Bed;
  readonly x: number;
  readonly z: number;
}

export interface Arrangement {
  readonly places: readonly Place[];
  readonly width: number;
  readonly depth: number;
  /** Das Gartenstück darunter. */
  readonly plot: PlotSize;
}

const GAP = 0.3;
/** Zwischen den Reihen bleibt Platz für die Namensschilder. */
const ROW_GAP = 0.42;
/** Der Bildschirm ist breiter als hoch, die Reihen dürfen es auch sein. */
const PREFERRED_ASPECT = 2;

/**
 * Stellt Beete in möglichst gleich lange Reihen, Großes nach hinten, damit es nichts verdeckt. Es zählt nur
 * das Gefäß, nicht was darin wächst: So bleibt jeder Topf an seinem Platz, wenn sich der Plan ändert.
 */
export function arrange(beds: readonly Bed[]): Arrangement {
  const rows = evenRows([...beds].sort((a, b) => sizeOf(b) - sizeOf(a)));
  const depths = rows.map((row) => Math.max(...row.map(depthOf)));
  const depth = sum(depths) + ROW_GAP * (rows.length - 1);
  const places = rows.flatMap((row, index) => {
    const rowDepth = depths[index] ?? 0;
    const z = sum(depths.slice(0, index)) + ROW_GAP * index + rowDepth / 2 - depth / 2;
    return row.map((bed, column) => {
      const before = sum(row.slice(0, column).map((other) => widthOf(other) + GAP));
      return { bed, x: before + widthOf(bed) / 2 - rowWidth(row) / 2, z };
    });
  });
  const width = Math.max(...rows.map(rowWidth));
  return { places, width, depth, plot: plotSize({ width, depth }) };
}

/** Jedes Beet dort, wo es im Garten steht. Das Gartenstück ist der ganze Garten. */
export function arrangeOnSite({ cols, rows, beds }: GardenLayout): Arrangement {
  const [width, depth] = [cols * CELL, rows * CELL];
  const places = beds.map(({ bed, area }) => ({
    bed,
    x: (area.x + area.w / 2 - cols / 2) * CELL,
    z: (area.y + area.h / 2 - rows / 2) * CELL,
  }));
  return { places, width, depth, plot: { width, depth } };
}

/** So viele Reihen wie nötig, und keine länger, als sie dafür sein muss. */
function evenRows(beds: readonly Bed[]): Bed[][] {
  const space = sum(beds.map((bed) => (widthOf(bed) + GAP) * (depthOf(bed) + ROW_GAP)));
  const widest = Math.max(...beds.map(widthOf));
  const usual = fillRows(beds, Math.max(widest, Math.sqrt(space) * PREFERRED_ASPECT));
  const limits = beds
    .flatMap((_, from) => beds.slice(from).map((_, length) => rowWidth(beds.slice(from, from + length + 1))))
    .filter((width) => width >= widest)
    .sort((a, b) => a - b);
  return limits.map((limit) => fillRows(beds, limit)).find((rows) => rows.length <= usual.length) ?? usual;
}

function fillRows(beds: readonly Bed[], limit: number): Bed[][] {
  const rows: Bed[][] = [];
  for (const bed of beds) {
    const row = rows.at(-1);
    if (row && rowWidth([...row, bed]) <= limit) row.push(bed);
    else rows.push([bed]);
  }
  return rows;
}

function rowWidth(row: readonly Bed[]): number {
  return sum(row.map(widthOf)) + GAP * (row.length - 1);
}

function sizeOf(bed: Bed): number {
  return soilLevel(bed) + depthOf(bed);
}

function widthOf(bed: Bed): number {
  return bed.cols * CELL;
}

function depthOf(bed: Bed): number {
  return bed.rows * CELL;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
