import { MathUtils, Vector3 } from 'three';

/** Bildausschnitt: was zu sehen sein soll und von wo. */
export interface Shot {
  /** Alle diese Punkte passen ins Bild. */
  readonly corners: readonly Vector3[];
  /** Blickhöhe über der Waagerechten in Grad. */
  readonly elevation: number;
  /** Drehung aus der Südansicht in Grad. */
  readonly turn: number;
}

/** Wo die Kamera steht und wohin sie schaut. */
export interface Pose {
  readonly position: Vector3;
  readonly target: Vector3;
}

/** Senkrechter Blickwinkel der Kamera in Grad. */
export const FIELD_OF_VIEW = 30;
/** Etwas Luft zum Rand. */
const AIR = 1.05;

/**
 * Geht so nah heran, dass alle Ecken gerade noch ins Bild passen. Je näher ein Punkt der Kamera ist, desto mehr
 * Abstand braucht er. Das Ziel liegt so auf der Mittelachse, dass oben und unten gleich viel frei bleibt.
 */
export function frame({ corners, elevation, turn }: Shot, aspect: number): Pose {
  const towards = new Vector3().setFromSphericalCoords(
    1,
    MathUtils.degToRad(90 - elevation),
    MathUtils.degToRad(turn),
  );
  const right = new Vector3(0, 1, 0).cross(towards).normalize();
  const up = towards.clone().cross(right);
  const slope = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2));
  const farthest = (offset: (corner: Vector3) => number): number =>
    Math.max(...corners.map((corner) => corner.dot(towards) + offset(corner)));
  const above = farthest((corner) => corner.dot(up) / slope);
  const below = farthest((corner) => -corner.dot(up) / slope);
  const beside = farthest((corner) => Math.abs(corner.dot(right)) / (slope * aspect));

  const target = new Vector3(0, ((above - below) * slope) / (2 * up.y), 0);
  const distance = Math.max((above + below) / 2, beside) - target.dot(towards);
  return { position: towards.multiplyScalar(distance * AIR).add(target), target };
}
