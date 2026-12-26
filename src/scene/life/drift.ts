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
import { scaleOn, type Canopy, type Ground } from './surroundings';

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

const LEAST_FALL_HEIGHT = 1.7;
/** Im ganzen Garten ist mehr Platz zu füllen. */
const WHOLE_GARDEN_FACTOR = 5;
/** So weit unten in der Krone lösen sich Blätter, im Verhältnis zur Baumhöhe. */
const LOWEST_BRANCH = 0.35;
/** Der Wind trägt alles etwas nach rechts. */
const WIND = 0.35;
const APPEAR_SECONDS = 0.7;

/** Der Weg eines Teilchens. */
interface Fall {
  readonly landing: Vector3;
  readonly height: number;
}

/** Was sacht vom Himmel fällt und kurz liegen bleibt: Blütenblätter, Laub, Schneeflocken. */
export class Drift {
  readonly mesh: InstancedMesh;
  /** Von 0 (nichts) bis 1 (alle Teilchen). */
  amount = 0;
  private falls: readonly Fall[] = [];
  private scale = 1;

  constructor(private readonly kind: DriftKind) {
    const { geometry, colors, count, isBright } = kind;
    const look = { vertexColors: true, side: DoubleSide };
    const material = isBright ? new MeshBasicMaterial(look) : new MeshStandardMaterial(look);
    this.mesh = new InstancedMesh(geometry, material, count * WHOLE_GARDEN_FACTOR);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < this.mesh.count; i++) {
      this.mesh.setColorAt(i, new Color(colors[i % colors.length]));
    }
  }

  /** Mit `canopies` fällt es nur von diesen Bäumen, sonst überall vom Himmel. */
  setGround(ground: Ground, canopies: readonly Canopy[] = []): void {
    this.scale = scaleOn(ground);
    this.mesh.count = this.kind.count * (ground.isWholeGarden ? WHOLE_GARDEN_FACTOR : 1);
    this.falls = Array.from({ length: this.mesh.count }, (_, i) => {
      const canopy = canopies[i % canopies.length];
      return canopy ? fallFromTree(canopy, ground, i) : fallFromSky(ground, i);
    });
  }

  update(time: number): void {
    const { restSeconds } = this.kind;
    const sway = this.kind.sway * this.scale;
    this.mesh.visible = this.amount > 0;
    if (!this.mesh.visible) return;
    this.falls.forEach(({ landing, height }, i) => {
      const fallSeconds = (this.kind.fallSeconds * height) / (LEAST_FALL_HEIGHT * this.scale);
      const period = fallSeconds + restSeconds;
      const phase = noise(i + 0.77);
      const age = (time + phase * period) % period;
      /** 1 beim Start in der Höhe, 0 am Boden. */
      const aloft = 1 - Math.min(1, age / fallSeconds);
      const loose = Math.min(1, aloft * 5);
      const swing = age * 1.9 + phase * 20;
      const position = new Vector3(
        landing.x - aloft * WIND * this.scale + Math.sin(swing) * sway * loose,
        landing.y + aloft * height,
        landing.z + Math.cos(swing * 0.7) * sway * 0.6 * loose,
      );
      const tilt = new Euler(
        Math.cos(swing) * 0.9 * loose,
        phase * Math.PI * 2 + aloft * 4,
        Math.sin(swing) * 1.1 * loose,
      );
      const isPresent = MathUtils.clamp(this.amount * this.falls.length - i, 0, 1);
      const size = isPresent * Math.min(1, age / APPEAR_SECONDS, (period - age) / APPEAR_SECONDS);
      this.mesh.setMatrixAt(
        i,
        new Matrix4().compose(
          position,
          new Quaternion().setFromEuler(tilt),
          new Vector3().setScalar(size * this.scale * (0.75 + phase * 0.5)),
        ),
      );
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

function fallFromSky(ground: Ground, index: number): Fall {
  const x = (noise(index + 0.11) - 0.5) * ground.width * 0.92;
  const z = (noise(index + 0.53) - 0.5) * ground.depth * 0.92;
  return fallTo(x, z, ground.highest + 1, ground);
}

/** Landet rund um den Stamm, auch etwas neben der Krone, aber nicht jenseits des Gartens. */
function fallFromTree(canopy: Canopy, ground: Ground, index: number): Fall {
  const angle = noise(index + 0.11) * 2 * Math.PI;
  const distance = Math.sqrt(noise(index + 0.53)) * canopy.reach * 1.25;
  const within = (position: number, extent: number): number =>
    MathUtils.clamp(position, -extent * 0.48, extent * 0.48);
  const x = within(canopy.x + Math.cos(angle) * distance, ground.width);
  const z = within(canopy.z + Math.sin(angle) * distance, ground.depth);
  const branch = LOWEST_BRANCH + noise(index + 0.91) * 0.5;
  return fallTo(x, z, canopy.height * branch, ground);
}

function fallTo(x: number, z: number, from: number, { heightAt }: Ground): Fall {
  const y = heightAt(x, z);
  return { landing: new Vector3(x, y + 0.008, z), height: Math.max(LEAST_FALL_HEIGHT, from - y) };
}
