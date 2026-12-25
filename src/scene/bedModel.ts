import {
  BoxGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
} from 'three';
import type { Bed } from '../domain/types';
import { CELL, noise, soilLevel } from './layout';

const PLANK_COUNT = 3;
const PLANK_THICKNESS = 0.035;
const POST = 0.06;
/** So weit ragen die Bretter über die Erde. */
const RIM = 0.04;

/** Hochbeet aus Brettern oder ein Beet am Boden, jeweils mit Erde. */
export function createBedModel(bed: Bed): Group {
  const width = bed.cols * CELL;
  const depth = bed.rows * CELL;
  const group = new Group();
  const level = soilLevel(bed);
  group.add(...createSoil(width, depth, level));
  if (bed.kind === 'raised') group.add(...createFrame(width, depth, level + RIM));
  return group;
}

function createFrame(width: number, depth: number, frameHeight: number): Mesh[] {
  const plankHeight = frameHeight / PLANK_COUNT;
  const outerWidth = width + 2 * PLANK_THICKNESS;
  const planks = Array.from({ length: PLANK_COUNT }).flatMap((_, level) => {
    const y = plankHeight * (level + 0.5);
    const height = plankHeight - 0.006;
    return [-1, 1].flatMap((side) => [
      box(outerWidth, height, PLANK_THICKNESS, 0, y, side * (depth / 2 + PLANK_THICKNESS / 2), level + side),
      box(PLANK_THICKNESS, height, depth, side * (width / 2 + PLANK_THICKNESS / 2), y, 0, level + side * 3),
    ]);
  });
  const posts = [-1, 1].flatMap((sideX) =>
    [-1, 1].map((sideZ) =>
      box(
        POST,
        frameHeight + 0.03,
        POST,
        sideX * (width / 2 + PLANK_THICKNESS),
        (frameHeight + 0.03) / 2,
        sideZ * (depth / 2 + PLANK_THICKNESS),
        sideX + sideZ * 5,
      ),
    ),
  );
  return [...planks, ...posts];
}

function box(w: number, h: number, d: number, x: number, y: number, z: number, seed: number): Mesh {
  const color = new Color('#a57c52').multiplyScalar(0.86 + noise(seed) * 0.24);
  const mesh = new Mesh(new BoxGeometry(w, h, d), new MeshStandardMaterial({ color, roughness: 0.9 }));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createSoil(width: number, depth: number, level: number): Mesh[] {
  const body = new Mesh(
    new BoxGeometry(width, level - 0.02, depth),
    new MeshStandardMaterial({ color: '#4d3626', roughness: 1 }),
  );
  body.position.y = (level - 0.02) / 2;

  const surface = new Mesh(
    crumblySurface(width, depth),
    new MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  );
  surface.position.y = level;
  surface.receiveShadow = true;
  return [body, surface];
}

/** Erdoberfläche mit kleinen Unebenheiten und Farbunterschieden. */
function crumblySurface(width: number, depth: number): PlaneGeometry {
  const geometry = new PlaneGeometry(width, depth, Math.round(width * 40), Math.round(depth * 40));
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  const colors: number[] = [];
  const base = new Color('#5b4030');
  for (let i = 0; i < position.count; i++) {
    position.setY(i, (noise(i) - 0.5) * 0.016);
    const shade = 0.82 + noise(i + 0.5) * 0.36;
    colors.push(base.r * shade, base.g * shade, base.b * shade);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
