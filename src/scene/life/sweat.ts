import { InstancedMesh, MathUtils, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { noise } from '../layout';
import { around, ball } from '../plants/geometryKit';
import type { PlantTop } from './surroundings';

const COUNT = 28;
const PERIOD = 3.4;
const SWELL_SECONDS = 1.1;
const GRAVITY = 0.9;
/** Zwischen kleinen Pflanzen gehen die Tropfen unter. */
const GOOD_REACH = 0.18;

/** Dicke Tropfen perlen an heißen Tagen von den Pflanzen ab. */
export class Sweat {
  readonly mesh = new InstancedMesh(
    ball(0.027, '#5fbdf0', 1.4),
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.1,
      emissive: '#2f86b8',
      emissiveIntensity: 0.5,
    }),
    COUNT,
  );
  /** Von 0 (kühl) bis 1 (heiß). */
  amount = 0;
  scale = 1;
  private plants: readonly PlantTop[] = [];

  constructor() {
    this.mesh.frustumCulled = false;
  }

  setPlants(tops: readonly PlantTop[]): void {
    const large = tops.filter(({ reach }) => reach >= GOOD_REACH);
    this.plants = large.length > 0 ? large : tops;
  }

  update(time: number): void {
    this.mesh.visible = this.amount > 0 && this.plants.length > 0;
    if (!this.mesh.visible) return;
    for (let i = 0; i < COUNT; i++) this.mesh.setMatrixAt(i, this.dropAt(i, time / PERIOD + noise(i + 0.2)));
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private dropAt(index: number, rounds: number): Matrix4 {
    const round = Math.floor(rounds);
    const age = (rounds - round) * PERIOD;
    const choice = noise(index * 3.1 + round * 1.3);
    const plant = this.plants[Math.floor(choice * this.plants.length)];
    if (!plant) return new Matrix4().makeScale(0, 0, 0);
    const { position, reach } = plant;
    const leafHeight = 0.55 + 0.35 * noise(choice * 9);
    const falling = Math.max(0, age - SWELL_SECONDS);
    const outward = around(choice * 50, reach * (0.45 + 0.4 * noise(choice * 7) + falling * 0.3), 0);
    const drop = new Vector3(position.x, position.y * leafHeight - GRAVITY * falling * falling, position.z);
    const isPresent = MathUtils.clamp(this.amount * COUNT - index, 0, 1);
    const size = isPresent * Math.min(1, age / SWELL_SECONDS) * Math.max(0, 1 - falling / 0.9) * this.scale;
    return new Matrix4().compose(drop.add(outward), new Quaternion(), new Vector3().setScalar(size));
  }
}
