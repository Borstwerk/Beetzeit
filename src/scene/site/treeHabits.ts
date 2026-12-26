import { Vector3, type BufferGeometry } from 'three';
import { noise } from '../layout';
import { GOLDEN_ANGLE, stem } from '../plants/geometryKit';
import type { Sprig } from './leaves';

/** Wie ein Baum wächst: rund, mit gedrehten Ästen, mit hängenden Zweigen oder als Kegel. */
export type Habit = 'round' | 'twisted' | 'weeping' | 'cone';

export interface Crown {
  readonly middle: number;
  readonly reach: Vector3;
}

export interface TreeShape {
  readonly height: number;
  readonly crown: Crown;
  readonly bark: string;
  readonly density: number;
}

/** Holz und die Stellen, an denen Laub sitzt. */
interface Growth {
  readonly wood: readonly BufferGeometry[];
  readonly sprigs: readonly Sprig[];
}

type Limb = (from: Vector3, to: Vector3, radius: number, seed: number) => BufferGeometry[];

const BRANCHES = 14;
const SPRIGS_PER_SQUARE_METRE = 16;
const MOST_SPRIGS = 1500;
/** Ein gedrehter Ast besteht aus so vielen geraden Stücken. */
const CURL_STEPS = 12;
const CURL_TURNS = 2.6;
/** In Metern. Sonst schlängelte sich der lange Stamm quer durch den Garten. */
const WIDEST_CURL = 0.22;
const STRANDS = 70;
const TIERS = 7;
/** So tief hängen die Zweige einer Trauerweide, gemessen an ihrer Höhe. */
const STRANDS_END = 0.14;

const HABITS: Readonly<Record<Habit, (shape: TreeShape) => Growth>> = {
  round: (shape) => ({ wood: branching(shape, straightLimb(shape.bark)), sprigs: crownSprigs(shape) }),
  twisted: (shape) => ({ wood: branching(shape, curledLimb(shape.bark)), sprigs: crownSprigs(shape) }),
  weeping,
  cone,
};

export function growTree(habit: Habit, shape: TreeShape): Growth {
  return HABITS[habit](shape);
}

function sprigCount({ crown: { reach }, density }: TreeShape): number {
  const surface = 4 * Math.PI * ((reach.x + reach.y + reach.z) / 3) ** 2;
  return Math.min(MOST_SPRIGS, Math.round(surface * SPRIGS_PER_SQUARE_METRE * density));
}

/** Gleichmäßig über die Krone verteilt, die meisten außen. In bunter Reihe, damit das Laub überall zugleich fällt. */
function crownSprigs(shape: TreeShape): Sprig[] {
  const { middle, reach } = shape.crown;
  return Array.from({ length: sprigCount(shape) }, (_, i) => {
    const y = 2 * noise(i + 0.11) - 1;
    const angle = i * GOLDEN_ANGLE;
    const ring = Math.sqrt(1 - y * y);
    const outward = new Vector3(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
    // Leichte Beulen, sonst sähe die Krone wie ein Ei aus.
    const bulge = 0.9 + 0.1 * Math.sin(angle * 3 + y * 5);
    const position = outward
      .clone()
      .multiplyScalar(bulge * (0.72 + 0.28 * Math.sqrt(noise(i + 0.43))))
      .multiply(reach);
    return { position: position.setY(position.y + middle), outward };
  });
}

function trunkRadius(height: number): number {
  return 0.05 + height * 0.018;
}

/** Stamm mit Ästen ringsum. Wie ein einzelner Ast aussieht, bestimmt `limb`. */
function branching({ height, crown: { middle, reach } }: TreeShape, limb: Limb): BufferGeometry[] {
  const radius = trunkRadius(height);
  const top = new Vector3(0, middle + reach.y * 0.55, 0);
  const branches = Array.from({ length: BRANCHES }, (_, i) => {
    const share = i / BRANCHES;
    const from = new Vector3(0, middle - reach.y * 0.75 + share * reach.y * 1.15, 0);
    const angle = i * GOLDEN_ANGLE;
    const length = 0.82 - share * 0.35;
    const to = new Vector3(
      Math.cos(angle) * reach.x * length,
      from.y + reach.y * (0.45 + noise(i + 0.2) * 0.3),
      Math.sin(angle) * reach.z * length,
    );
    return [...limb(from, to, radius * 0.42, i), ...twigs(from, to, radius * 0.2, i, limb)];
  });
  return [...limb(new Vector3(), top, radius, BRANCHES), ...branches.flat()];
}

function twigs(from: Vector3, to: Vector3, radius: number, seed: number, limb: Limb): BufferGeometry[] {
  const length = from.distanceTo(to) * 0.45;
  return [0.45, 0.65, 0.85].flatMap((share, i) => {
    const start = from.clone().lerp(to, share);
    const turn = noise(seed * 3 + i) * 2 * Math.PI;
    const direction = new Vector3(Math.cos(turn), 0.7, Math.sin(turn)).normalize();
    return limb(
      start,
      start.clone().addScaledVector(direction, length * (1.2 - share)),
      radius,
      seed * 3 + i,
    );
  });
}

const straightLimb =
  (bark: string): Limb =>
  (from, to, radius) => [stem(from, to, radius, bark)];

/** Windet sich wie ein Korkenzieher um die gerade Linie. An beiden Enden sitzt der Ast genau auf ihr. */
const curledLimb =
  (bark: string): Limb =>
  (from, to, radius, seed) => {
    const along = to.clone().sub(from);
    const side = new Vector3(along.z, 0, -along.x);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    const other = side.clone().cross(along).normalize();
    const width = Math.min(along.length() * 0.1, WIDEST_CURL);
    const points = Array.from({ length: CURL_STEPS + 1 }, (_, i) => {
      const share = i / CURL_STEPS;
      const angle = share * CURL_TURNS * 2 * Math.PI + noise(seed + 0.6) * 6;
      const away = width * Math.sin(Math.PI * share);
      return from
        .clone()
        .addScaledVector(along, share)
        .addScaledVector(side, Math.cos(angle) * away)
        .addScaledVector(other, Math.sin(angle) * away);
    });
    return points.slice(1).map((point, i) => {
      const start = points[i] ?? from;
      return stem(start, point, radius * (1 - (0.5 * i) / CURL_STEPS), bark);
    });
  };

/** Von der Krone hängen lange Ruten fast bis zum Boden, das Laub sitzt daran. */
function weeping(shape: TreeShape): Growth {
  const { height, bark, crown } = shape;
  const { middle, reach } = crown;
  const strands = Array.from({ length: STRANDS }, (_, i) => {
    const angle = i * GOLDEN_ANGLE;
    const ring = 0.35 + 0.65 * Math.sqrt((i + 0.5) / STRANDS);
    const top = middle + reach.y * Math.sqrt(Math.max(0, 1 - ring * ring)) * 0.95;
    const at = (y: number, spread: number): Vector3 =>
      new Vector3(Math.cos(angle) * reach.x * ring * spread, y, Math.sin(angle) * reach.z * ring * spread);
    return { from: at(top, 0.88), to: at(height * (STRANDS_END + noise(i + 0.3) * 0.2), 1) };
  });
  const perStrand = Math.ceil((sprigCount(shape) * 1.2) / STRANDS);
  const hanging = strands.flatMap(({ from, to }) =>
    Array.from({ length: perStrand }, (_, i): Sprig => ({
      position: from.clone().lerp(to, (i + 0.5) / perStrand),
      // Leicht nach oben, denn von dort kommt das Licht.
      outward: new Vector3(from.x, reach.x * 0.5, from.z).normalize(),
    })),
  );
  return {
    wood: [
      ...branching(shape, straightLimb(bark)),
      ...strands.map(({ from, to }) => stem(from, to, 0.012, '#a39a4e')),
    ],
    sprigs: shuffled(hanging),
  };
}

/** Kegel aus mehreren Stufen, unten am breitesten. */
function cone(shape: TreeShape): Growth {
  const { height, bark, crown } = shape;
  const { reach } = crown;
  const bottom = height * 0.08;
  const sprigs = Array.from({ length: Math.min(MOST_SPRIGS, sprigCount(shape) * 2) }, (_, i): Sprig => {
    // Unten ist mehr Fläche als an der Spitze.
    const share = 1 - Math.sqrt(noise(i + 0.11));
    const angle = i * GOLDEN_ANGLE;
    const tier = 1 - 0.3 * ((share * TIERS) % 1);
    const ring = (1 - share) * tier * (0.75 + 0.25 * noise(i + 0.43));
    return {
      position: new Vector3(
        Math.cos(angle) * reach.x * ring,
        bottom + share * (height - bottom),
        Math.sin(angle) * reach.z * ring,
      ),
      outward: new Vector3(Math.cos(angle), 0.4, Math.sin(angle)).normalize(),
    };
  });
  return { wood: [stem(new Vector3(), new Vector3(0, height * 0.85, 0), trunkRadius(height), bark)], sprigs };
}

/** Bunt gemischt, damit das Laub überall zugleich fällt. */
function shuffled(sprigs: readonly Sprig[]): Sprig[] {
  return sprigs
    .map((sprig, i) => ({ sprig, order: noise(i + 0.9) }))
    .sort((a, b) => a.order - b.order)
    .map(({ sprig }) => sprig);
}
