import type { BufferGeometry } from 'three';
import { ball, combine, leaf } from '../plants/geometryKit';
import type { DriftKind } from './drift';
import type { InsectKind } from './insects';

/** Flügel zeigen nach +z, Blätter aus dem Baukasten nach +x. */
const SIDEWAYS = -Math.PI / 2;
const WHITE = '#ffffff';
const YELLOW = '#f0b429';
const DARK = '#3b2a1c';

/** Rundlich und gestreift. */
export const BEE: InsectKind = {
  size: 1.7,
  body: beads([
    [0.014, 0.0075, DARK],
    [0.005, 0.0105, YELLOW],
    [-0.003, 0.0108, DARK],
    [-0.011, 0.0098, YELLOW],
    [-0.018, 0.0062, DARK],
  ]),
  wing: leaf({ length: 0.024, width: 0.014, droop: 0, widestAt: 0.65 }, WHITE, { turn: SIDEWAYS - 0.35 }),
  wingColors: ['#e8f3fa'],
  count: 6,
  speed: 0.42,
  restSeconds: 2.4,
  flapsPerSecond: 11,
  restingFlapsPerSecond: 0.4,
};

/** Zitronenfalter, Kleiner Fuchs und Kohlweißling. */
export const BUTTERFLY: InsectKind = {
  size: 1.5,
  body: beads([
    [0.012, 0.0042, DARK],
    [0.004, 0.0046, DARK],
    [-0.005, 0.0042, DARK],
    [-0.013, 0.0032, DARK],
  ]),
  wing: combine([
    leaf({ length: 0.044, width: 0.036, droop: 0, widestAt: 0.7 }, WHITE, { turn: SIDEWAYS + 0.45 }),
    leaf({ length: 0.032, width: 0.03, droop: 0, widestAt: 0.65 }, '#f2ece2', { turn: SIDEWAYS - 0.6 }),
  ]),
  wingColors: ['#f7d84a', '#ec7f3c', '#ffffff'],
  count: 3,
  speed: 0.26,
  restSeconds: 4,
  flapsPerSecond: 2.6,
  restingFlapsPerSecond: 0.35,
};

export const PETALS: DriftKind = {
  geometry: leaf({ length: 0.036, width: 0.03, droop: 0.15, widestAt: 0.6 }, WHITE),
  colors: ['#ffffff', '#f08fab', '#f7b6c8'],
  count: 34,
  fallSeconds: 9,
  restSeconds: 9,
  sway: 0.09,
  isBright: true,
};

export const LEAVES: DriftKind = {
  geometry: leaf({ length: 0.065, width: 0.044, droop: 0.2, widestAt: 0.45 }, WHITE),
  colors: ['#d98a2b', '#c4572a', '#e0b13c', '#a8662f'],
  count: 40,
  fallSeconds: 7,
  restSeconds: 16,
  sway: 0.14,
  isBright: false,
};

export const SNOW: DriftKind = {
  geometry: ball(0.013, WHITE, 1, 0),
  colors: [WHITE],
  count: 70,
  fallSeconds: 11,
  restSeconds: 4,
  sway: 0.05,
  isBright: true,
};

/** Körper aus Kugeln entlang der Längsachse: Stelle, Radius, Farbe. */
function beads(parts: readonly (readonly [x: number, radius: number, color: string])[]): BufferGeometry {
  return combine(parts.map(([x, radius, color]) => ball(radius, color).translate(x, 0, 0)));
}
