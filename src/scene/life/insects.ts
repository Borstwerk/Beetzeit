import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { noise } from '../layout';

export interface InsectKind {
  /** Vergrößerung. In echter Größe wären sie kaum zu sehen. */
  readonly size: number;
  /** Schaut nach +x, der Ursprung liegt in der Körpermitte. */
  readonly body: BufferGeometry;
  /** Ein Flügel, der flach nach +z zeigt. */
  readonly wing: BufferGeometry;
  readonly wingColors: readonly string[];
  readonly count: number;
  /** Meter je Sekunde. */
  readonly speed: number;
  readonly restSeconds: number;
  readonly flapsPerSecond: number;
  /** Bewegen sich die Flügel auch im Sitzen? */
  readonly restingFlapsPerSecond: number;
}

interface Insect {
  readonly seed: number;
  readonly position: Vector3;
  target: Vector3;
  heading: number;
  /** Sitzt bis zu diesem Zeitpunkt, `undefined` im Flug. */
  restsUntil: number | undefined;
  /** 0 = nicht da, 1 = ganz da. */
  presence: number;
  trips: number;
}

const UP = new Vector3(0, 1, 0);
const FORWARD = new Vector3(1, 0, 0);
/** So hoch über Start und Ziel fliegen sie, damit sie nicht durch Pflanzen hindurchmüssen. */
const CRUISE_CLEARANCE = 0.16;
const LANDING_DISTANCE = 0.12;

/** Ein Schwarm gleicher Insekten, die von einer Stelle zur nächsten fliegen und dort kurz sitzen. */
export class Insects {
  readonly group = new Group();
  /** Von 0 (keine) bis 1 (alle). */
  amount = 0;
  /** Größer gezeichnet fliegen sie auch entsprechend schneller. */
  scale = 1;
  private spots: readonly Vector3[] = [new Vector3()];
  private readonly insects: readonly Insect[];
  private readonly bodies: InstancedMesh;
  private readonly wings: InstancedMesh;

  constructor(private readonly kind: InsectKind) {
    const { body, wing, wingColors, count } = kind;
    this.bodies = new InstancedMesh(body, new MeshStandardMaterial({ vertexColors: true }), count);
    this.wings = new InstancedMesh(
      wing,
      new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, transparent: true, opacity: 0.88 }),
      count * 2,
    );
    for (const mesh of [this.bodies, this.wings]) {
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    this.insects = Array.from({ length: count }, (_, i) => ({
      seed: i * 7.3 + count,
      position: new Vector3(noise(i) - 0.5, 0.9, noise(i + 0.4) - 0.5),
      target: new Vector3(),
      heading: 0,
      restsUntil: 0,
      presence: 0,
      trips: 0,
    }));
    for (let i = 0; i < count * 2; i++) {
      this.wings.setColorAt(i, new Color(wingColors[Math.floor(i / 2) % wingColors.length]));
    }
  }

  get positions(): readonly Vector3[] {
    return this.insects.map(({ position }) => position);
  }

  /** Stellen, die sie als Nächstes anfliegen. Wer unterwegs ist, fliegt noch zu Ende. */
  setSpots(spots: readonly Vector3[]): void {
    if (spots.length > 0) this.spots = spots;
  }

  /** Verteilt sie sofort auf ihre Stellen. Nach einem Ortswechsel kämen sie sonst alle aus derselben Ecke. */
  scatter(): void {
    this.insects.forEach((insect) => {
      insect.position.copy(this.spots[this.choose(insect)] ?? insect.position);
      insect.restsUntil = 0;
    });
  }

  update(seconds: number, time: number): void {
    const { count } = this.kind;
    this.insects.forEach((insect, i) => {
      const wanted = MathUtils.clamp(this.amount * count - i, 0, 1);
      insect.presence = MathUtils.damp(insect.presence, wanted, 2, seconds);
      if (insect.restsUntil === undefined) this.fly(insect, seconds, time);
      else if (time >= insect.restsUntil) this.takeOff(insect);
      this.draw(insect, i, time);
    });
    this.group.visible = this.insects.some(({ presence }) => presence > 0.01);
    this.bodies.instanceMatrix.needsUpdate = true;
    this.wings.instanceMatrix.needsUpdate = true;
  }

  private takeOff(insect: Insect): void {
    insect.trips++;
    insect.target = this.spots[this.choose(insect)] ?? insect.target;
    insect.restsUntil = undefined;
  }

  private choose({ seed, trips }: Insect): number {
    return Math.floor(noise(seed + trips * 1.7) * this.spots.length);
  }

  private fly(insect: Insect, seconds: number, time: number): void {
    const { position, target } = insect;
    const [dx, dz] = [target.x - position.x, target.z - position.z];
    const distance = Math.hypot(dx, dz);
    const clearance = CRUISE_CLEARANCE * this.scale;
    const isLanding = distance < LANDING_DISTANCE * this.scale;
    const height = isLanding ? target.y : Math.max(target.y, position.y) + clearance * 0.5;
    position.y = MathUtils.damp(position.y, Math.min(height, target.y + clearance), 3, seconds);
    if (distance > 0.004) {
      const speed = this.kind.speed * this.scale * MathUtils.clamp(distance * 5, 0.15, 1);
      const step = Math.min(distance, speed * seconds);
      const course = Math.atan2(-dz, dx) + (isLanding ? 0 : Math.sin(time * 2.3 + insect.seed) * 0.9);
      position.x += Math.cos(course) * step;
      position.z -= Math.sin(course) * step;
      const turn = MathUtils.euclideanModulo(course - insect.heading + Math.PI, 2 * Math.PI) - Math.PI;
      insect.heading += turn * Math.min(1, seconds * 6);
    } else if (Math.abs(position.y - target.y) < 0.01) {
      insect.restsUntil = time + this.kind.restSeconds * (0.5 + noise(insect.seed + insect.trips));
    }
  }

  private draw(insect: Insect, index: number, time: number): void {
    const { flapsPerSecond, restingFlapsPerSecond } = this.kind;
    const isResting = insect.restsUntil !== undefined;
    const hover = isResting ? 0 : Math.sin(time * 5 + insect.seed) * 0.012;
    const place = new Matrix4().compose(
      insect.position.clone().setY(insect.position.y + hover),
      new Quaternion().setFromAxisAngle(UP, insect.heading),
      new Vector3().setScalar(this.kind.size * this.scale * insect.presence),
    );
    this.bodies.setMatrixAt(index, place);
    const beat = time * Math.PI * 2 * (isResting ? restingFlapsPerSecond : flapsPerSecond) + insect.seed;
    const lift = 0.45 + 0.75 * Math.sin(beat);
    for (const side of [1, -1]) {
      const wing = new Matrix4().compose(
        new Vector3(),
        new Quaternion().setFromAxisAngle(FORWARD, -lift * side),
        new Vector3(1, 1, side),
      );
      this.wings.setMatrixAt(index * 2 + (side === 1 ? 0 : 1), wing.premultiply(place));
    }
  }
}
