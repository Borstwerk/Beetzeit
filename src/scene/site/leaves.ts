import { Color, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { noise } from '../layout';
import { GOLDEN_ANGLE, combine, leaf, litFromAbove } from '../plants/geometryKit';

/** Ein Büschel Blätter und wohin es wächst. */
export interface Sprig {
  readonly position: Vector3;
  readonly outward: Vector3;
}

const UP = new Vector3(0, 1, 0);
const LEAVES_PER_SPRIG = 5;

/**
 * Viele gleiche Blattbüschel in einem Zeichenaufruf. Jedes ist etwas anders groß, gedreht und getönt.
 * `widthShare` ist die Breite eines Blatts im Verhältnis zu seiner Länge.
 */
export function createLeaves(sprigs: readonly Sprig[], size: number, widthShare = 0.62): InstancedMesh {
  const cluster = combine(
    Array.from({ length: LEAVES_PER_SPRIG }, (_, i) =>
      leaf({ length: size, width: size * widthShare, droop: 0.35 }, '#ffffff', {
        turn: i * GOLDEN_ANGLE,
        lift: 0.35 + (i % 2) * 0.4,
      }),
    ),
  );
  const mesh = new InstancedMesh(
    litFromAbove(cluster),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    sprigs.length,
  );
  sprigs.forEach(({ position, outward }, i) => {
    const scale = 0.75 + noise(i + 0.31) * 0.5;
    const rotation = new Quaternion()
      .setFromUnitVectors(UP, outward)
      .multiply(new Quaternion().setFromAxisAngle(UP, noise(i + 0.77) * 2 * Math.PI));
    mesh.setMatrixAt(i, new Matrix4().compose(position, rotation, new Vector3(scale, scale, scale)));
    mesh.setColorAt(i, new Color().setScalar(0.78 + noise(i + 0.53) * 0.34));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
