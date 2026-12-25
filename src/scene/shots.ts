import { Vector3 } from 'three';
import type { Bed } from '../domain/types';
import type { Shot } from './cameraRig';
import { CELL, soilLevel } from './layout';

export const DUCKED_HEIGHT = 0.4;
/** Auch ein leeres Beet wird nicht größer gezeigt, als stünden halbhohe Pflanzen darin. */
const LOWEST_PLANTS = 0.8;

/** Blick von schräg vorn auf Beet und Pflanzen. `plantHeight` ist die größte Höhe im Jahr, in Metern. */
export function gardenShot(bed: Bed, plantHeight: number): Shot {
  const turn = -18;
  const elevation = 24;
  const { width, depth } = extent(bed, turn);
  const top = soilLevel(bed) + Math.max(LOWEST_PLANTS, plantHeight);
  return {
    target: new Vector3(0, top * 0.41, 0),
    width: width + 0.8,
    height: top * cos(elevation) + depth * sin(elevation) + 0.55,
    elevation,
    turn,
  };
}

/** Blick auf das angehobene Beet und die Schichten darunter. */
export function soilShot(bed: Bed, plantHeight: number, lift: number): Shot {
  const turn = -8;
  const elevation = 25;
  const { width, depth } = extent(bed, turn);
  const top = lift + soilLevel(bed) + Math.max(LOWEST_PLANTS, plantHeight) * DUCKED_HEIGHT;
  return {
    target: new Vector3(-0.12, top * 0.5, 0),
    width: width + 0.85,
    height: top * cos(elevation) + depth * sin(elevation) + 0.55,
    elevation,
    turn,
  };
}

/** Wie breit und tief das Beet aus der gedrehten Ansicht wirkt. */
function extent(bed: Bed, turn: number): { width: number; depth: number } {
  const width = bed.cols * CELL;
  const depth = bed.rows * CELL;
  const [c, s] = [cos(turn), Math.abs(sin(turn))];
  return { width: width * c + depth * s, depth: depth * c + width * s };
}

function sin(degrees: number): number {
  return Math.sin((degrees * Math.PI) / 180);
}

function cos(degrees: number): number {
  return Math.cos((degrees * Math.PI) / 180);
}
