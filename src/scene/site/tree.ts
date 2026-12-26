import { Color, Group, Mesh, MeshStandardMaterial, Vector3, type InstancedMesh, type Object3D } from 'three';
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
  /** Bedeckt es mit Schnee, von 0 (keiner) bis 1. */
  readonly setSnow?: (cover: number) => void;
  /** Höhe der Oberfläche an einer Stelle, von der eigenen Mitte aus. 0, wo der Boden frei ist. */
  readonly topAt?: (x: number, z: number) => number;
}

const SNOW = new Color('#f4f8fa');
/** Zwischen dem Schnee bleibt das Grün zu sehen. */
const SNOW_ON_LEAVES = 0.6;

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
  return { object, ...seasonsOf(leaves, foliage, crop) };
}

/** Wie sich Laub, Blüten und Früchte durchs Jahr verändern. */
export function seasonsOf(
  leaves: InstancedMesh,
  foliage: Foliage,
  crop: Pick<SeasonalModel, 'setDay'> | undefined,
): Pick<SeasonalModel, 'setDay' | 'setSnow'> {
  const most = leaves.instanceMatrix.count;
  const { color: shown } = leaves.material as MeshStandardMaterial;
  let bare = new Color();
  return {
    setDay: (day) => {
      const { amount, color } = foliageAt(day, foliage);
      leaves.count = Math.round(most * amount);
      leaves.visible = leaves.count > 0;
      bare = color;
      shown.copy(color);
      crop?.setDay?.(day);
    },
    setSnow: (cover) => {
      shown.lerpColors(bare, SNOW, cover * SNOW_ON_LEAVES);
    },
  };
}
