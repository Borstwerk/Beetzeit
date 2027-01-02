import { Vector3 } from 'three';
import type { GardenLayout } from '../domain/site';
import type { Shot } from './framing';
import { PLOT_THICKNESS, plotSize, type PlotSize } from './gardenPlot';
import { CELL } from './layout';

export const DUCKED_HEIGHT = 0.4;
/** Auch ein leeres Beet wird nicht größer gezeigt, als stünden halbhohe Pflanzen darin. */
const LOWEST_PLANTS = 0.8;

/** Was ins Bild soll, in Metern. `plantHeight` ist die größte Höhe im Jahr. */
export interface Subject {
  /** Fläche aller Beete zusammen. */
  readonly beds: PlotSize;
  readonly soilLevel: number;
  readonly plantHeight: number;
}

/** Blick von schräg vorn auf Beete und Pflanzen. */
export function gardenShot({ beds, soilLevel, plantHeight }: Subject): Shot {
  const top = soilLevel + Math.max(LOWEST_PLANTS, plantHeight);
  return { corners: cornersOf(beds, top), turn: -18, elevation: 24 };
}

/** Nur das Beet ohne den Rasen ringsum, näher und aus frei wählbarer Richtung. Für den Film. */
export function bedShot({ beds, soilLevel, plantHeight }: Subject, turn: number, elevation: number): Shot {
  const top = soilLevel + Math.max(LOWEST_PLANTS, plantHeight);
  return { corners: [...rectangleAt(beds, 0), ...rectangleAt(beds, top)], turn, elevation };
}

/** Blick auf das angehobene Beet und die Schichten darunter. */
export function soilShot({ beds, soilLevel, plantHeight }: Subject, lift: number): Shot {
  const top = lift + soilLevel + Math.max(LOWEST_PLANTS, plantHeight) * DUCKED_HEIGHT;
  return { corners: cornersOf(beds, top), turn: -8, elevation: 25 };
}

/** Blick auf den ganzen Garten, steil genug, um hinter Hecken und Bäume zu sehen. */
export function siteShot({ cols, rows, things }: GardenLayout): Shot {
  const tops = things.flatMap(({ area: { x, y, w, h }, heightM = 0 }) =>
    [x, x + w].flatMap((column) =>
      [y, y + h].map((row) => new Vector3((column - cols / 2) * CELL, heightM, (row - rows / 2) * CELL)),
    ),
  );
  const plot = rectangleAt({ width: cols * CELL, depth: rows * CELL }, -PLOT_THICKNESS);
  return { corners: [...plot, ...tops], turn: -18, elevation: 38 };
}

/** Ecken des Gartenstücks unten und der Beete ganz oben. */
function cornersOf(beds: PlotSize, top: number): Vector3[] {
  return [...rectangleAt(plotSize(beds), -PLOT_THICKNESS), ...rectangleAt(beds, top)];
}

function rectangleAt({ width, depth }: PlotSize, y: number): Vector3[] {
  const [x, z] = [width / 2, depth / 2];
  return [new Vector3(-x, y, -z), new Vector3(x, y, -z), new Vector3(x, y, z), new Vector3(-x, y, z)];
}
