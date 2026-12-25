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
import { BED_HEIGHT, CELL, noise } from './layout';

const PLANK_COUNT = 3;
const PLANK_THICKNESS = 0.035;
const POST = 0.06;
/** Die Erde endet knapp unter der Brettkante. */
export const SOIL_LEVEL = BED_HEIGHT - 0.04;

/** Hochbeet aus Brettern, gefüllt mit Erde. */
export function createBedModel(bed: Bed): Group {
  const width = bed.cols * CELL;
  const depth = bed.rows * CELL;
  const group = new Group();
  group.add(...createFrame(width, depth), ...createSoil(width, depth));
  return group;
}

function createFrame(width: number, depth: number): Mesh[] {
  const plankHeight = BED_HEIGHT / PLANK_COUNT;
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
        BED_HEIGHT + 0.03,
        POST,
        sideX * (width / 2 + PLANK_THICKNESS),
        (BED_HEIGHT + 0.03) / 2,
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

function createSoil(width: number, depth: number): Mesh[] {
  const body = new Mesh(
    new BoxGeometry(width, SOIL_LEVEL - 0.02, depth),
    new MeshStandardMaterial({ color: '#4d3626', roughness: 1 }),
  );
  body.position.y = (SOIL_LEVEL - 0.02) / 2;

  const surface = new Mesh(
    crumblySurface(width, depth),
    new MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  );
  surface.position.y = SOIL_LEVEL;
  surface.receiveShadow = true;
  return [body, surface];
}

/** Erdoberfläche mit kleinen Unebenheiten und Farbunterschieden. */
function crumblySurface(width: number, depth: number): PlaneGeometry {
  const geometry = new PlaneGeometry(width, depth, 80, 50);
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
