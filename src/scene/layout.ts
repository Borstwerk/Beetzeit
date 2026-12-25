import type { Area, Bed, Spacing } from '../domain/types';

/** Umrechnung vom Beetraster in Meter. Osten ist +x, Süden ist +z. */
export const CELL = 0.25;
export const BED_HEIGHT = 0.42;

export interface GroundRect {
  readonly centerX: number;
  readonly centerZ: number;
  readonly width: number;
  readonly depth: number;
}

export function groundRect(bed: Bed, area: Area): GroundRect {
  return {
    centerX: (area.x + area.w / 2 - bed.cols / 2) * CELL,
    centerZ: (area.y + area.h / 2 - bed.rows / 2) * CELL,
    width: area.w * CELL,
    depth: area.h * CELL,
  };
}

/** Gemeinsame Fläche zweier Rechtecke. Setzt voraus, dass sie sich überlappen. */
export function intersection(a: Area, b: Area): Area {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  return { x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y };
}

/** Standorte der einzelnen Pflanzen in Metern, relativ zur Beetmitte. */
export function plantSpots(bed: Bed, area: Area, spacing: Spacing): { x: number; z: number }[] {
  const { centerX, centerZ, width, depth } = groundRect(bed, area);
  const [columns, rows] = plantGrid(area, spacing);
  return Array.from({ length: columns * rows }, (_, i) => ({
    x: centerX - width / 2 + ((i % columns) + 0.5) * (width / columns),
    z: centerZ - depth / 2 + (Math.floor(i / columns) + 0.5) * (depth / rows),
  }));
}

function plantGrid(area: Area, spacing: Spacing): [columns: number, rows: number] {
  if ('side' in spacing) {
    return [Math.max(1, Math.floor(area.w / spacing.side)), Math.max(1, Math.floor(area.h / spacing.side))];
  }
  const perRow = Math.ceil(Math.sqrt(spacing.perCell));
  return [area.w * perRow, area.h * Math.round(spacing.perCell / perRow)];
}

/** Wiederholbare Zufallszahl von 0 bis 1, damit der Garten bei jedem Laden gleich aussieht. */
export function noise(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}
