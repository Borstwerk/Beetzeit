import {
  Color,
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Path,
  Shape,
  type Vector2,
} from 'three';
import { areStonesRound, stoneBlocks, stoneHeightCm, type StoneBlock } from '../domain/plantingStones';
import type { Bed, StoneKind } from '../domain/types';
import { CELL, groundRect, noise } from './layout';

const JOINT = 0.004;
const NARROW_WALL = 0.035;
const WIDE_WALL = 0.055;
const BEVEL = 0.005;
const CORNER = 0.03;
const CURVE_POINTS = 24;

/** Maße eines Steins in Metern, die längere Seite zuerst. */
interface StoneSize {
  readonly length: number;
  readonly width: number;
}

/** Hohle Pflanzsteine in einer oder mehreren Lagen, von oben offen. */
export function createStones(bed: Bed, height: number): InstancedMesh[] {
  const courses = Math.max(1, Math.round((height * 100) / stoneHeightCm(bed)));
  const blocksBySize = new Map<string, StoneBlock[]>();
  for (const block of stoneBlocks(bed)) {
    const size = [block.w, block.h].sort().join();
    blocksBySize.set(size, [...(blocksBySize.get(size) ?? []), block]);
  }
  return [...blocksBySize.values()].map((blocks) => createCourses(bed, blocks, height / courses, courses));
}

/** Alle Steine einer Größe. */
function createCourses(
  bed: Bed,
  blocks: readonly StoneBlock[],
  height: number,
  courses: number,
): InstancedMesh {
  const { w = 1, h = 1 } = blocks[0] ?? {};
  const size = { length: Math.max(w, h) * CELL, width: Math.min(w, h) * CELL };
  const material = new MeshStandardMaterial({ roughness: 0.95 });
  const mesh = new InstancedMesh(
    hollowStone(outlinesOf(bed.stoneKind, size), height),
    material,
    blocks.length * courses,
  );
  for (let i = 0; i < mesh.count; i++) {
    const block = blocks[i % blocks.length];
    if (!block) continue;
    const { centerX, centerZ } = groundRect(bed, block);
    const placed = new Matrix4().makeRotationY(turnOf(bed, block));
    mesh.setMatrixAt(i, placed.setPosition(centerX, Math.floor(i / blocks.length) * height, centerZ));
    mesh.setColorAt(i, new Color('#a9a69f').multiplyScalar(0.88 + noise(i + size.length * 1.2) * 0.2));
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Eckige Steine liegen längs, runde zeigen mit der Rundung nach außen. */
function turnOf(bed: Bed, { w, h, outerSides: [front = 0] }: StoneBlock): number {
  if (areStonesRound(bed)) return (-front * Math.PI) / 2;
  return h > w ? Math.PI / 2 : 0;
}

interface StoneOutlines {
  readonly outer: readonly Vector2[];
  readonly openings: readonly (readonly Vector2[])[];
}

/** Der Stein von oben, die lange Seite entlang x und die Rundung nach Norden. */
function outlinesOf(kind: StoneKind | undefined, { length, width }: StoneSize): StoneOutlines {
  const inset = JOINT + 2 * BEVEL;
  const wall = width > CELL ? WIDE_WALL : NARROW_WALL;
  const [outside, inside] = [width - inset, width - 2 * wall];
  if (kind === 'round' || kind === 'halfRound') {
    const outline = kind === 'round' ? circle : arch;
    return { outer: outline(outside), openings: [outline(inside)] };
  }
  const outer = roundedRectangle(length - inset, outside);
  if (kind !== 'divided' || length === width) {
    return { outer, openings: [roundedRectangle(length - 2 * wall, inside)] };
  }
  // Die Strebe ist so dick wie die Wand.
  const opening = (length - 3 * wall) / 2;
  const middle = (opening + wall) / 2;
  return {
    outer,
    openings: [-middle, middle].map((x) => roundedRectangle(opening, inside, x)),
  };
}

/** Steht auf dem Boden. */
function hollowStone({ outer, openings }: StoneOutlines, height: number): ExtrudeGeometry {
  const shape = new Shape([...outer]);
  shape.holes.push(...openings.map((opening) => new Path([...opening].reverse())));
  const geometry = new ExtrudeGeometry(shape, {
    depth: height - 2 * BEVEL - JOINT,
    bevelSize: BEVEL,
    bevelThickness: BEVEL,
    bevelSegments: 1,
  });
  return geometry.translate(0, 0, BEVEL).rotateX(-Math.PI / 2);
}

function circle(diameter: number): Vector2[] {
  return new Shape()
    .absarc(0, 0, diameter / 2, 0, 2 * Math.PI)
    .getSpacedPoints(2 * CURVE_POINTS)
    .slice(0, -1);
}

/** Hinten gerade, vorn ein Halbkreis. */
function arch(width: number): Vector2[] {
  const radius = width / 2;
  return new Shape()
    .moveTo(-radius, -radius)
    .lineTo(radius, -radius)
    .lineTo(radius, 0)
    .absarc(0, 0, radius, 0, Math.PI)
    .getPoints(CURVE_POINTS);
}

function roundedRectangle(width: number, depth: number, centerX = 0): Vector2[] {
  const [left, right, y] = [centerX - width / 2, centerX + width / 2, depth / 2];
  return new Shape()
    .moveTo(left + CORNER, -y)
    .lineTo(right - CORNER, -y)
    .quadraticCurveTo(right, -y, right, -y + CORNER)
    .lineTo(right, y - CORNER)
    .quadraticCurveTo(right, y, right - CORNER, y)
    .lineTo(left + CORNER, y)
    .quadraticCurveTo(left, y, left, y - CORNER)
    .lineTo(left, -y + CORNER)
    .quadraticCurveTo(left, -y, left + CORNER, -y)
    .getPoints(3);
}
