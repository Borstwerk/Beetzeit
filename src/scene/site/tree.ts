import { Group, Mesh, MeshStandardMaterial, Vector3, type InstancedMesh, type Object3D } from 'three';
import { CROWN } from '../../domain/shade';
import type { DayOfYear } from '../../domain/types';
import { noise } from '../layout';
import { GOLDEN_ANGLE, combine, stem } from '../plants/geometryKit';
import { createLeaves, type Sprig } from './leaves';
import type { FruitTree } from '../../domain/catalog/fruitTrees';
import { createCrop } from './treeCrop';
import { foliageAt } from './treeSeason';

/** Maße in Metern. */
export interface Extent {
  readonly width: number;
  readonly depth: number;
  readonly height: number;
}

export interface SeasonalModel {
  readonly object: Object3D;
  readonly setDay?: (day: DayOfYear) => void;
}

const BARK = '#6f5440';
const BRANCHES = 14;
const SPRIGS_PER_SQUARE_METRE = 16;
const MOST_SPRIGS = 1500;

/** Laubbaum, auf Wunsch mit Blüten und Früchten. Seine Krone füllt den Raum, mit dem auch der Schatten berechnet wird. */
export function createTree(extent: Extent, fruitTree?: FruitTree): SeasonalModel {
  const crown = {
    middle: extent.height * CROWN.middle,
    reach: new Vector3(extent.width / 2, extent.height * CROWN.reach, extent.depth / 2),
  };
  const object = new Group();
  const sprigs = sprigsIn(crown);
  const leaves = createLeaves(sprigs, 0.16 + extent.height * 0.028);
  const crop = fruitTree && createCrop(fruitTree, sprigs, extent.height);
  object.add(createWood(extent.height, crown), leaves, ...(crop ? [crop.object] : []));
  return {
    object,
    setDay: (day) => {
      setFoliage(leaves, day);
      crop?.setDay(day);
    },
  };
}

function setFoliage(leaves: InstancedMesh, day: DayOfYear): void {
  const { amount, color } = foliageAt(day);
  const most = leaves.instanceMatrix.count;
  leaves.count = Math.round(most * amount);
  leaves.visible = leaves.count > 0;
  (leaves.material as MeshStandardMaterial).color.copy(color);
}

interface Crown {
  readonly middle: number;
  readonly reach: Vector3;
}

/** Gleichmäßig über die Krone verteilt, die meisten außen. In bunter Reihe, damit das Laub überall zugleich fällt. */
function sprigsIn({ middle, reach }: Crown): Sprig[] {
  const surface = 4 * Math.PI * ((reach.x + reach.y + reach.z) / 3) ** 2;
  const count = Math.min(MOST_SPRIGS, Math.round(surface * SPRIGS_PER_SQUARE_METRE));
  return Array.from({ length: count }, (_, i) => {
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

function createWood(height: number, { middle, reach }: Crown): Mesh {
  const radius = 0.05 + height * 0.018;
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
    return [stem(from, to, radius * 0.42, BARK), ...twigs(from, to, radius * 0.2, i)];
  }).flat();
  const wood = new Mesh(
    combine([stem(new Vector3(), top, radius, BARK), ...branches]),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  );
  wood.castShadow = true;
  return wood;
}

function twigs(from: Vector3, to: Vector3, radius: number, seed: number): ReturnType<typeof stem>[] {
  const length = from.distanceTo(to) * 0.45;
  return [0.45, 0.65, 0.85].map((share, i) => {
    const start = from.clone().lerp(to, share);
    const turn = noise(seed * 3 + i) * 2 * Math.PI;
    const direction = new Vector3(Math.cos(turn), 0.7, Math.sin(turn)).normalize();
    return stem(start, start.clone().addScaledVector(direction, length * (1.2 - share)), radius, BARK);
  });
}
