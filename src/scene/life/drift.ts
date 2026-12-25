import {
  Color,
  DoubleSide,
  Euler,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { noise } from '../layout';
import type { Ground } from './surroundings';

export interface DriftKind {
  /** Ein Teilchen, flach in der Waagerechten. Mit Weiß gefärbt, die Farbe kommt aus `colors`. */
  readonly geometry: BufferGeometry;
  readonly colors: readonly string[];
  readonly count: number;
  readonly fallSeconds: number;
  /** So lange bleibt ein Teilchen liegen. */
  readonly restSeconds: number;
  /** Wie weit es beim Fallen hin und her schaukelt, in Metern. */
  readonly sway: number;
  /** Leuchtet unabhängig vom Licht. Helles wirkt sonst von unten gesehen schwarz. */
  readonly isBright: boolean;
}

const FALL_HEIGHT = 1.7;
/** Der Wind trägt alles etwas nach rechts. */
const WIND = 0.35;
const APPEAR_SECONDS = 0.7;

/** Was sacht vom Himmel fällt und kurz liegen bleibt: Blütenblätter, Laub, Schneeflocken. */
export class Drift {
  readonly mesh: InstancedMesh;
  /** Von 0 (nichts) bis 1 (alle Teilchen). */
  amount = 0;
  private landings: readonly Vector3[] = [];

  constructor(private readonly kind: DriftKind) {
    const { geometry, colors, count, isBright } = kind;
    const look = { vertexColors: true, side: DoubleSide };
    const material = isBright ? new MeshBasicMaterial(look) : new MeshStandardMaterial(look);
    this.mesh = new InstancedMesh(geometry, material, count);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) this.mesh.setColorAt(i, new Color(colors[i % colors.length]));
  }

  setGround({ width, depth, heightAt }: Ground): void {
    this.landings = Array.from({ length: this.kind.count }, (_, i) => {
      const x = (noise(i + 0.11) - 0.5) * width * 0.92;
      const z = (noise(i + 0.53) - 0.5) * depth * 0.92;
      return new Vector3(x, heightAt(x, z) + 0.008, z);
    });
  }

  update(time: number): void {
    const { count, fallSeconds, restSeconds, sway } = this.kind;
    const period = fallSeconds + restSeconds;
    this.mesh.visible = this.amount > 0;
    if (!this.mesh.visible) return;
    this.landings.forEach((landing, i) => {
      const phase = noise(i + 0.77);
      const age = (time + phase * period) % period;
      /** 1 beim Start in der Höhe, 0 am Boden. */
      const aloft = 1 - Math.min(1, age / fallSeconds);
      const loose = Math.min(1, aloft * 5);
      const swing = age * 1.9 + phase * 20;
      const position = new Vector3(
        landing.x - aloft * WIND + Math.sin(swing) * sway * loose,
        landing.y + aloft * FALL_HEIGHT,
        landing.z + Math.cos(swing * 0.7) * sway * 0.6 * loose,
      );
      const tilt = new Euler(
        Math.cos(swing) * 0.9 * loose,
        phase * Math.PI * 2 + aloft * 4,
        Math.sin(swing) * 1.1 * loose,
      );
      const isPresent = MathUtils.clamp(this.amount * count - i, 0, 1);
      const size = isPresent * Math.min(1, age / APPEAR_SECONDS, (period - age) / APPEAR_SECONDS);
      this.mesh.setMatrixAt(
        i,
        new Matrix4().compose(
          position,
          new Quaternion().setFromEuler(tilt),
          new Vector3().setScalar(size * (0.75 + phase * 0.5)),
        ),
      );
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
