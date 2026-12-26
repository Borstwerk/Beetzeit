import { bedOutline } from '../../domain/bedOutline';
import { familyOf, plantById, shortName } from '../../domain/catalog';
import { plantGrid } from '../../domain/garden';
import { standsOn } from '../../domain/season';
import type { Bed, GardenDay, Planting } from '../../domain/types';
import { bedShapes } from '../bedDrawing';
import { svg } from '../dom';

interface PictureStyle {
  /** Mit Nummern, die zu einer Liste führen. */
  readonly isNumbered: boolean;
  /** Größte Breite in Millimetern. */
  readonly width: number;
}

const ON_PAPER: PictureStyle = { isNumbered: true, width: 178 };
/** Lange Beete, die von Nord nach Süd liegen, dürfen höher sein. Sonst würden die Felder winzig. */
const LARGEST_HEIGHT = { wide: 80, upright: 150 } as const;
const LARGEST_CELL = 22;
const FONT = 3.4;
const LETTER_WIDTH = 0.56;
/** Platz für den gezeichneten Rand, in Millimetern. */
const EDGE = 1;

/**
 * Beet von oben im Maßstab. Jeder Punkt ist eine Pflanze. Der Name steht dabei, wo er hineinpasst. Auf Papier
 * führt außerdem eine Nummer zur Liste darunter. Alle Maße in Millimetern auf dem Papier.
 */
export function bedPicture(
  bed: Bed,
  plantings: readonly Planting[],
  day: GardenDay,
  { isNumbered, width: pageWidth }: PictureStyle = ON_PAPER,
): SVGSVGElement {
  const largestHeight = LARGEST_HEIGHT[bed.rows > bed.cols ? 'upright' : 'wide'];
  const cell = Math.min(LARGEST_CELL, pageWidth / bed.cols, largestHeight / bed.rows);
  // Runde Töpfe ragen über ihr Raster hinaus.
  const corners = bedOutline(bed).flat();
  const [xs, ys] = [corners.map(({ x }) => x * cell), corners.map(({ y }) => y * cell)];
  const [left, top] = [Math.min(...xs) - EDGE, Math.min(...ys) - EDGE];
  const [width, height] = [Math.max(...xs) + EDGE - left, Math.max(...ys) + EDGE - top];
  const ground = svg('g', { class: 'print-soil', transform: `scale(${cell})` }, ...bedShapes(bed));
  return svg(
    'svg',
    {
      class: 'print-picture',
      viewBox: [left, top, width, height].join(' '),
      width: `${width}mm`,
      height: `${height}mm`,
      'aria-hidden': 'true',
    },
    ground,
    ...plantings.flatMap((planting, index) =>
      standsOn(planting, day) ? [patch(planting, isNumbered ? `${index + 1}` : '', cell)] : [],
    ),
  );
}

function patch(planting: Planting, number: string, cell: number): SVGGElement {
  const plant = plantById(planting.plantId);
  const { color } = familyOf(plant);
  const { x, y, w, h } = planting.area;
  const [left, top, width, height] = [x * cell, y * cell, w * cell, h * cell];
  const [columns, rows] = plantGrid(planting.area, plant.spacing);
  const radius = Math.min(1.1, (width / columns) * 0.2, (height / rows) * 0.2);
  // Zwischen zwei Reihen oder, bei nur einer, darüber: So bleiben die Punkte zählbar.
  const labelY = top + (rows > 1 ? (Math.floor(rows / 2) * height) / rows : Math.min(height / 2, FONT + 0.6));
  const dots = Array.from({ length: columns * rows }, (_, i) =>
    svg('circle', {
      cx: String(left + (((i % columns) + 0.5) * width) / columns),
      cy: String(top + ((Math.floor(i / columns) + 0.5) * height) / rows),
      r: String(radius),
      fill: color,
    }),
  );
  return svg(
    'g',
    {},
    svg('rect', {
      x: String(left + 0.4),
      y: String(top + 0.4),
      width: String(width - 0.8),
      height: String(height - 0.8),
      rx: '1',
      fill: color,
      'fill-opacity': '0.2',
      stroke: color,
      'stroke-width': '0.5',
    }),
    ...dots,
    ...label(number, shortName(plant), left + width / 2, labelY, width),
  );
}

/** Schrift auf weißem Grund, damit sie auch auf einem Schwarz-Weiß-Drucker lesbar bleibt. */
function label(number: string, name: string, x: number, y: number, space: number): SVGElement[] {
  const full = `${number} ${name}`.trim();
  const widthOf = (text: string): number => text.length * FONT * LETTER_WIDTH + 1.6;
  const text = widthOf(full) <= space - 1.5 ? full : number;
  if (!text) return [];
  const element = svg('text', {
    x: String(x),
    y: String(y + FONT * 0.35),
    'font-size': String(FONT),
    'text-anchor': 'middle',
  });
  element.textContent = text;
  const width = widthOf(text);
  return [
    svg('rect', {
      x: String(x - width / 2),
      y: String(y - FONT * 0.72),
      width: String(width),
      height: String(FONT * 1.44),
      rx: '0.8',
      fill: '#fff',
    }),
    element,
  ];
}
