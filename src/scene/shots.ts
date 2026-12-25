import { Vector3 } from 'three';
import type { Shot } from './cameraRig';

export const DUCKED_HEIGHT = 0.4;
/** Auch ein leeres Beet wird nicht größer gezeigt, als stünden halbhohe Pflanzen darin. */
const LOWEST_PLANTS = 0.8;

/** Was ins Bild soll, in Metern. `plantHeight` ist die größte Höhe im Jahr. */
export interface Subject {
  readonly width: number;
  readonly depth: number;
  readonly soilLevel: number;
  readonly plantHeight: number;
}

/** Blick von schräg vorn auf Beete und Pflanzen. */
export function gardenShot(subject: Subject): Shot {
  const turn = -18;
  const elevation = 24;
  const { width, depth } = extent(subject, turn);
  const top = subject.soilLevel + Math.max(LOWEST_PLANTS, subject.plantHeight);
  return {
    target: new Vector3(0, top * 0.41, 0),
    width: width + 0.8,
    height: top * cos(elevation) + depth * sin(elevation) + 0.55,
    elevation,
    turn,
  };
}

/** Blick auf das angehobene Beet und die Schichten darunter. */
export function soilShot(subject: Subject, lift: number): Shot {
  const turn = -8;
  const elevation = 25;
  const { width, depth } = extent(subject, turn);
  const top = lift + subject.soilLevel + Math.max(LOWEST_PLANTS, subject.plantHeight) * DUCKED_HEIGHT;
  return {
    target: new Vector3(-0.12, top * 0.5, 0),
    width: width + 0.85,
    height: top * cos(elevation) + depth * sin(elevation) + 0.55,
    elevation,
    turn,
  };
}

/** Wie breit und tief es aus der gedrehten Ansicht wirkt. */
function extent({ width, depth }: Subject, turn: number): { width: number; depth: number } {
  const [c, s] = [cos(turn), Math.abs(sin(turn))];
  return { width: width * c + depth * s, depth: depth * c + width * s };
}

function sin(degrees: number): number {
  return Math.sin((degrees * Math.PI) / 180);
}

function cos(degrees: number): number {
  return Math.cos((degrees * Math.PI) / 180);
}
