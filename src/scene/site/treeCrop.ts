import { Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { BufferGeometry, Object3D } from 'three';
import type { WoodyPlant } from '../../domain/catalog/woodyPlant';
import type { DayOfYear } from '../../domain/types';
import { ball, blossom } from '../plants/geometryKit';
import type { Sprig } from './leaves';
import { blossomAt, ripenessAt } from './treeSeason';

interface Crop {
  readonly object: Object3D;
  readonly setDay: (day: DayOfYear) => void;
}

const UP = new Vector3(0, 1, 0);
const UNRIPE = new Color('#8fae4c');
/** Auf so viele Blattbüschel kommt eine Frucht. */
const SPRIGS_PER_FRUIT = 7;

/**
 * Blüten und Früchte sitzen an den Blattbüscheln. Größer als in echt, sonst wären sie von Weitem nicht zu sehen.
 * `undefined`, wenn beides fehlt oder unscheinbar ist.
 */
export function createCrop(
  { blossom: bloom, fruitColor, jobs }: WoodyPlant,
  sprigs: readonly Sprig[],
  height: number,
): Crop | undefined {
  const blossoms = bloom?.color
    ? scatter(blossom(0.08 + height * 0.012, bloom.color, '#e8c65a', 5), sprigs, 1.03)
    : undefined;
  const fruits = fruitColor
    ? scatter(
        ball(0.035 + height * 0.007, '#ffffff'),
        sprigs.filter((_, index) => index % SPRIGS_PER_FRUIT === 0),
        1.02,
      )
    : undefined;
  if (!blossoms && !fruits) return undefined;
  const ripe = new Color(fruitColor);
  const object = new Group();
  object.add(...[blossoms, fruits].filter((mesh) => mesh !== undefined));
  return {
    object,
    setDay: (day) => {
      if (blossoms && bloom) show(blossoms, blossomAt(day, bloom));
      if (!fruits) return;
      const ripeness = jobs.harvest && ripenessAt(day, jobs.harvest);
      show(fruits, ripeness === undefined ? 0 : 1);
      (fruits.material as MeshStandardMaterial).color.copy(UNRIPE).lerp(ripe, ripeness ?? 0);
    },
  };
}

function show(mesh: InstancedMesh, share: number): void {
  mesh.count = Math.round(mesh.instanceMatrix.count * share);
  mesh.visible = mesh.count > 0;
}

/** Setzt an jedes Büschel eines, ein wenig weiter außen, damit das Laub es nicht verdeckt. */
function scatter(shape: BufferGeometry, sprigs: readonly Sprig[], outside: number): InstancedMesh {
  const mesh = new InstancedMesh(
    shape,
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    sprigs.length,
  );
  sprigs.forEach(({ position, outward }, index) => {
    const spot = position.clone().addScaledVector(outward, (outside - 1) * 3);
    const rotation = new Quaternion().setFromUnitVectors(UP, outward);
    mesh.setMatrixAt(index, new Matrix4().compose(spot, rotation, new Vector3(1, 1, 1)));
  });
  mesh.castShadow = true;
  return mesh;
}
