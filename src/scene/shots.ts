import { Vector3 } from 'three';
import type { Shot } from './framing';
import { PLOT_THICKNESS, plotSize, type PlotSize } from './gardenPlot';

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

/** Blick auf das angehobene Beet und die Schichten darunter. */
export function soilShot({ beds, soilLevel, plantHeight }: Subject, lift: number): Shot {
  const top = lift + soilLevel + Math.max(LOWEST_PLANTS, plantHeight) * DUCKED_HEIGHT;
  return { corners: cornersOf(beds, top), turn: -8, elevation: 25 };
}

/** Ecken des Gartenstücks unten und der Beete ganz oben. */
function cornersOf(beds: PlotSize, top: number): Vector3[] {
  return [...rectangleAt(plotSize(beds), -PLOT_THICKNESS), ...rectangleAt(beds, top)];
}

function rectangleAt({ width, depth }: PlotSize, y: number): Vector3[] {
  const [x, z] = [width / 2, depth / 2];
  return [new Vector3(-x, y, -z), new Vector3(x, y, -z), new Vector3(x, y, z), new Vector3(-x, y, z)];
}
