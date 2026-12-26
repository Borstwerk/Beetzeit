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
import { STONE_HEIGHT_CM, stoneBlocks } from '../domain/plantingStones';
import type { Area, Bed } from '../domain/types';
import { CELL, groundRect, noise } from './layout';

const STONE_HEIGHT = STONE_HEIGHT_CM / 100;
const JOINT = 0.004;
const WALL = 0.035;
const BEVEL = 0.005;
const CORNER = 0.03;

/** Hohle Pflanzsteine in einer oder mehreren Lagen, von oben offen. */
export function createStones(bed: Bed, height: number): InstancedMesh[] {
  const courses = Math.max(1, Math.round(height / STONE_HEIGHT));
  const blocks = stoneBlocks(bed);
  const isLong = ({ w, h }: Area): boolean => w + h > 2;
  return [
    createCourses(bed, blocks.filter(isLong), 2, height / courses, courses),
    createCourses(
      bed,
      blocks.filter((block) => !isLong(block)),
      1,
      height / courses,
      courses,
    ),
  ];
}

function createCourses(
  bed: Bed,
  blocks: readonly Area[],
  cells: number,
  height: number,
  courses: number,
): InstancedMesh {
  const material = new MeshStandardMaterial({ roughness: 0.95 });
  const mesh = new InstancedMesh(hollowBlock(cells * CELL, height), material, blocks.length * courses);
  for (let i = 0; i < mesh.count; i++) {
    const block = blocks[i % blocks.length];
    if (!block) continue;
    const { centerX, centerZ } = groundRect(bed, block);
    const placed = new Matrix4().makeRotationY(block.h > block.w ? Math.PI / 2 : 0);
    mesh.setMatrixAt(i, placed.setPosition(centerX, Math.floor(i / blocks.length) * height, centerZ));
    mesh.setColorAt(i, new Color('#a9a69f').multiplyScalar(0.88 + noise(i + cells * 0.3) * 0.2));
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Steht auf dem Boden, die lange Seite entlang x. */
function hollowBlock(length: number, height: number): ExtrudeGeometry {
  const inset = JOINT + 2 * BEVEL;
  const shape = new Shape(roundedRectangle(length - inset, CELL - inset));
  shape.holes.push(new Path(roundedRectangle(length - 2 * WALL, CELL - 2 * WALL).reverse()));
  const geometry = new ExtrudeGeometry(shape, {
    depth: height - 2 * BEVEL - JOINT,
    bevelSize: BEVEL,
    bevelThickness: BEVEL,
    bevelSegments: 1,
  });
  return geometry.translate(0, 0, BEVEL).rotateX(-Math.PI / 2);
}

function roundedRectangle(width: number, depth: number): Vector2[] {
  const [x, y] = [width / 2, depth / 2];
  return new Shape()
    .moveTo(-x + CORNER, -y)
    .lineTo(x - CORNER, -y)
    .quadraticCurveTo(x, -y, x, -y + CORNER)
    .lineTo(x, y - CORNER)
    .quadraticCurveTo(x, y, x - CORNER, y)
    .lineTo(-x + CORNER, y)
    .quadraticCurveTo(-x, y, -x, y - CORNER)
    .lineTo(-x, -y + CORNER)
    .quadraticCurveTo(-x, -y, -x + CORNER, -y)
    .getPoints(3);
}
