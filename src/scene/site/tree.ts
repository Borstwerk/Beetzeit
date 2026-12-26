import { Group, Mesh, MeshStandardMaterial, Vector3, type InstancedMesh, type Object3D } from 'three';
import { WOODY_PLANTS } from '../../domain/catalog/woodyPlants';
import { CROWN } from '../../domain/shade';
import type { DayOfYear, WoodyKind } from '../../domain/types';
import { combine } from '../plants/geometryKit';
import { createLeaves } from './leaves';
import { createCrop } from './treeCrop';
import { growTree } from './treeHabits';
import { foliageAt, type Foliage } from './treeSeason';
import { treeLookOf } from './woodyLook';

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

/**
 * Baum mit Laub, Blüten und Früchten, je nach Art. Seine Krone füllt den Raum, mit dem auch der Schatten berechnet
 * wird. Nur Nadelbäume sind schmaler, sie laufen oben spitz zu.
 */
export function createTree({ width, depth, height }: Extent, kind?: WoodyKind): SeasonalModel {
  const { habit, bark, foliage, leafSize, leafWidth, density } = treeLookOf(kind);
  const crown = {
    middle: height * CROWN.middle,
    reach: new Vector3(width / 2, height * CROWN.reach, depth / 2),
  };
  const { wood, sprigs } = growTree(habit, { height, crown, bark, density });
  const leaves = createLeaves(sprigs, (0.16 + height * 0.028) * leafSize, leafWidth);
  const crop = kind && createCrop(WOODY_PLANTS[kind], sprigs, height);
  const timber = new Mesh(combine(wood), new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  timber.castShadow = true;
  const object = new Group();
  object.add(timber, leaves, ...(crop ? [crop.object] : []));
  return {
    object,
    setDay: (day) => {
      setFoliage(leaves, day, foliage);
      crop?.setDay(day);
    },
  };
}

export function setFoliage(leaves: InstancedMesh, day: DayOfYear, foliage: Foliage): void {
  const { amount, color } = foliageAt(day, foliage);
  const most = leaves.instanceMatrix.count;
  leaves.count = Math.round(most * amount);
  leaves.visible = leaves.count > 0;
  (leaves.material as MeshStandardMaterial).color.copy(color);
}
