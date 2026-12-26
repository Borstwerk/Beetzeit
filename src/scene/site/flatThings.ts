import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { noise } from '../layout';
import { createLeaves, type Sprig } from './leaves';
import type { Extent } from './tree';

/** So hoch liegen Gehwegplatten über dem Rasen. */
export const PATH_HEIGHT = 0.03;
const SLAB = 0.5;
const JOINT = 0.02;
const BOARD = { width: 0.09, gap: 0.035, thickness: 0.02 } as const;
const POST = { spacing: 1.6, thickness: 0.08 } as const;
const HEDGE_SPRIGS_PER_SQUARE_METRE = 30;
const MOST_HEDGE_SPRIGS = 2500;

interface Box {
  readonly center: Vector3;
  readonly size: Vector3;
}

/** Gehwegplatten von 50 cm, am Rand passend geschnitten. */
export function createPath({ width, depth }: Pick<Extent, 'width' | 'depth'>): InstancedMesh {
  const [across, down] = [Math.ceil(width / SLAB), Math.ceil(depth / SLAB)];
  const slabs = Array.from({ length: across * down }, (_, i): Box => {
    const [x, z] = [(i % across) * SLAB, Math.floor(i / across) * SLAB];
    const [w, d] = [Math.min(SLAB, width - x), Math.min(SLAB, depth - z)];
    return {
      center: new Vector3(x + (w - width) / 2, PATH_HEIGHT / 2, z + (d - depth) / 2),
      size: new Vector3(w - JOINT, PATH_HEIGHT, d - JOINT),
    };
  });
  return boxes(slabs, '#c9c0b0');
}

/** Bretterzaun mit Pfosten. Eine Mauer ist ebenso dicht, für den Schatten macht das keinen Unterschied. */
export function createFence({ width, depth, height }: Extent): Group {
  const isAcross = width >= depth;
  const long = Math.max(width, depth);
  const step = BOARD.width + BOARD.gap;
  const count = Math.max(1, Math.floor(long / step));
  const boards = Array.from({ length: count }, (_, i): Box => ({
    center: new Vector3((i + 0.5) * (long / count) - long / 2, height / 2 + 0.03, 0),
    size: new Vector3(BOARD.width, height - 0.06, BOARD.thickness),
  }));
  const posts = Math.max(2, Math.round(long / POST.spacing) + 1);
  const frame = Array.from({ length: posts }, (_, i): Box => ({
    center: new Vector3(
      (i / (posts - 1) - 0.5) * (long - POST.thickness),
      height / 2,
      -POST.thickness / 2 - BOARD.thickness / 2,
    ),
    size: new Vector3(POST.thickness, height, POST.thickness),
  }));
  const fence = new Group();
  fence.add(boxes(boards, '#a48863'), boxes(frame, '#7d6549'));
  if (!isAcross) fence.rotation.y = Math.PI / 2;
  return fence;
}

/** Immergrüne Hecke: ein dunkler Kern, rundherum Laub. */
export function createHedge({ width, depth, height }: Extent): Group {
  const core = new Mesh(
    new BoxGeometry(width * 0.94, height * 0.95, depth * 0.8),
    new MeshStandardMaterial({ color: '#2f5a30', roughness: 1 }),
  );
  core.position.y = (height * 0.95) / 2;
  core.castShadow = true;
  const leaves = createLeaves(hedgeSprigs({ width, depth, height }), 0.13);
  (leaves.material as MeshStandardMaterial).color.set('#4c8446');
  const hedge = new Group();
  hedge.add(core, leaves);
  return hedge;
}

function hedgeSprigs({ width, depth, height }: Extent): Sprig[] {
  const faces = [
    { area: width * depth, at: (u: number, v: number) => [u * width, height, v * depth], out: [0, 1, 0] },
    {
      area: width * height,
      at: (u: number, v: number) => [u * width, (v + 0.5) * height, depth / 2],
      out: [0, 0, 1],
    },
    {
      area: width * height,
      at: (u: number, v: number) => [u * width, (v + 0.5) * height, -depth / 2],
      out: [0, 0, -1],
    },
    {
      area: depth * height,
      at: (u: number, v: number) => [width / 2, (v + 0.5) * height, u * depth],
      out: [1, 0, 0],
    },
    {
      area: depth * height,
      at: (u: number, v: number) => [-width / 2, (v + 0.5) * height, u * depth],
      out: [-1, 0, 0],
    },
  ] as const;
  const surface = faces.reduce((sum, { area }) => sum + area, 0);
  const density = Math.min(HEDGE_SPRIGS_PER_SQUARE_METRE, MOST_HEDGE_SPRIGS / surface);
  return faces.flatMap(({ area, at, out }, face) =>
    Array.from({ length: Math.round(area * density) }, (_, i) => ({
      position: new Vector3(
        ...at(noise(i + face * 0.17) - 0.5, noise(i + 0.5 + face * 0.17) - 0.5),
      ).multiplyScalar(0.97),
      outward: new Vector3(...out),
    })),
  );
}

function boxes(list: readonly Box[], color: string): InstancedMesh {
  const mesh = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new MeshStandardMaterial({ roughness: 0.95 }),
    list.length,
  );
  const upright = new Quaternion();
  list.forEach(({ center, size }, i) => {
    mesh.setMatrixAt(i, new Matrix4().compose(center, upright, size));
    mesh.setColorAt(i, new Color(color).multiplyScalar(0.9 + noise(i + 0.2) * 0.18));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
