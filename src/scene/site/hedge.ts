import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { WOODY_PLANTS } from '../../domain/catalog/woodyPlants';
import type { WoodyKind } from '../../domain/types';
import { noise } from '../layout';
import { GOLDEN_ANGLE, combine, stem } from '../plants/geometryKit';
import { createLeaves, type Sprig } from './leaves';
import { seasonsOf, type Extent, type SeasonalModel } from './tree';
import { createCrop } from './treeCrop';
import { hedgeFoliageOf } from './woodyLook';

const SPRIGS_PER_SQUARE_METRE = 30;
const MOST_SPRIGS = 2500;
const LEAF_SIZE = 0.13;
const TWIG_COLOR = '#6b5138';
/** Etwa alle 50 cm steht ein Strauch mit so vielen Trieben. */
const SHRUB_SPACING = 0.5;
const TWIGS_PER_SHRUB = 9;
const MOST_SHRUBS = 120;

/** Immergrüne Hecken sind innen dicht. Bei allen anderen sieht man im Winter die Zweige. */
export function createHedge(extent: Extent, kind?: WoodyKind): SeasonalModel {
  const foliage = hedgeFoliageOf(kind);
  const isEvergreen = 'evergreen' in foliage;
  const sprigs = isEvergreen
    ? surfaceSprigs(extent)
    : [...surfaceSprigs(extent), ...surfaceSprigs(shrunk(extent, 0.7))].sort(
        (a, b) => noise(a.position.x + a.position.y) - noise(b.position.x + b.position.y),
      );
  const leaves = createLeaves(sprigs, LEAF_SIZE);
  const crop = kind && createCrop(WOODY_PLANTS[kind], surfaceSprigs(extent), extent.height);
  const object = new Group();
  object.add(isEvergreen ? denseCore(extent) : twigs(extent), leaves, ...(crop ? [crop.object] : []));
  return {
    object,
    topAt: (x, z) => (Math.abs(x) <= extent.width / 2 && Math.abs(z) <= extent.depth / 2 ? extent.height : 0),
    ...seasonsOf(leaves, foliage, crop),
  };
}

function shrunk({ width, depth, height }: Extent, share: number): Extent {
  return { width: width * share, depth: depth * share, height: height * share };
}

function denseCore({ width, depth, height }: Extent): Mesh {
  const core = new Mesh(
    new BoxGeometry(width * 0.94, height * 0.95, depth * 0.8),
    new MeshStandardMaterial({ color: '#2f5a30', roughness: 1 }),
  );
  core.position.y = (height * 0.95) / 2;
  core.castShadow = true;
  return core;
}

/** Sträucher dicht an dicht, deren Triebe sich nach oben auffächern. */
function twigs({ width, depth, height }: Extent): Mesh {
  const across = Math.max(1, Math.round(width / SHRUB_SPACING));
  const down = Math.max(1, Math.round(depth / SHRUB_SPACING));
  const count = Math.min(MOST_SHRUBS, across * down);
  // Die Triebe ragen in den Strauch daneben, sonst stünden im Winter lauter einzelne Besen da.
  const reach = new Vector3(across > 1 ? width / across : width / 2, 0, down > 1 ? depth / down : depth / 2);
  const parts = Array.from({ length: count * TWIGS_PER_SHRUB }, (_, i) => {
    const shrub = Math.floor(i / TWIGS_PER_SHRUB);
    const foot = new Vector3(
      ((shrub % across) + 0.5) * (width / across) - width / 2,
      0,
      (Math.floor(shrub / across) + 0.5) * (depth / down) - depth / 2,
    );
    const angle = i * GOLDEN_ANGLE;
    const lean = 0.35 + 0.6 * noise(i + 0.4);
    const tip = foot
      .clone()
      .add(new Vector3(Math.cos(angle) * reach.x * lean, 0, Math.sin(angle) * reach.z * lean))
      .clamp(new Vector3(-width / 2, 0, -depth / 2), new Vector3(width / 2, 0, depth / 2))
      .setY(height * (0.7 + 0.25 * noise(i + 0.8)));
    return stem(foot, tip, 0.014, TWIG_COLOR);
  });
  const mesh = new Mesh(combine(parts), new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  mesh.castShadow = true;
  return mesh;
}

/** Laub auf allen Seiten außer unten. */
function surfaceSprigs({ width, depth, height }: Extent): Sprig[] {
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
  const density = Math.min(SPRIGS_PER_SQUARE_METRE, MOST_SPRIGS / surface);
  return faces.flatMap(({ area, at, out }, face) =>
    Array.from({ length: Math.round(area * density) }, (_, i) => ({
      position: new Vector3(
        ...at(noise(i + face * 0.17) - 0.5, noise(i + 0.5 + face * 0.17) - 0.5),
      ).multiplyScalar(0.97),
      outward: new Vector3(...out),
    })),
  );
}
