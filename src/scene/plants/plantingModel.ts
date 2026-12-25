import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { plantById } from '../../domain/catalog';
import { growthAt, type GrowthState } from '../../domain/growth';
import type { Region } from '../../domain/region';
import type { Bed, GardenDay, Plant, Planting } from '../../domain/types';
import { noise, plantSpots } from '../layout';
import type { PlantBlueprint } from './blueprint';
import { buildPlant } from './builders';

const UP = new Vector3(0, 1, 0);
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const FRESH = new Color(1, 1, 1);
/** Multipliziert mit dem Blattgrün ergibt das Strohgelb. */
const WITHERED = new Color(2.1, 1.25, 0.75);
const UNRIPE = new Color('#7fae4a');

interface Spot {
  readonly position: Vector3;
  readonly rotation: Quaternion;
  readonly scale: number;
  readonly tint: number;
}

/** Alle Pflanzen einer Pflanzung. Zeichnet jede Schicht (Laub, Frucht, Stütze) in einem Aufruf. */
export class PlantingModel {
  readonly group = new Group();
  readonly plant: Plant;
  /** Aktuelle Höhe in Metern, 0 wenn nichts im Beet steht. */
  height = 0;

  private readonly blueprint: PlantBlueprint;
  private readonly spots: readonly Spot[];
  private readonly foliage: InstancedMesh;
  private readonly produce: InstancedMesh | undefined;
  private readonly material = new MeshStandardMaterial({
    vertexColors: true,
    side: DoubleSide,
    roughness: 0.85,
  });

  constructor(
    readonly planting: Planting,
    bed: Bed,
    private readonly region: Region,
  ) {
    this.plant = plantById(planting.plantId);
    const { form, heightCm, spreadCm, foliage, accent } = this.plant.growth;
    this.blueprint = buildPlant(form, { height: heightCm / 100, spread: spreadCm / 100, foliage, accent });
    this.spots = plantSpots(bed, planting.area, this.plant.spacing).map(toSpot);

    this.foliage = this.addMesh(this.blueprint.foliage, this.spots.length);
    this.produce = this.blueprint.produce
      ? this.addMesh(
          this.blueprint.produce.geometry,
          this.spots.length * this.blueprint.produce.positions.length,
        )
      : undefined;
    this.addSupport();
  }

  update(day: GardenDay): void {
    const state = growthAt(this.plant, this.planting, day, this.region);
    this.group.visible = state !== undefined;
    this.height = state ? (this.plant.growth.heightCm / 100) * state.size : 0;
    if (!state) return;
    this.updateFoliage(state);
    this.updateProduce(state);
  }

  dispose(): void {
    this.group.traverse((object) => {
      if (!(object instanceof InstancedMesh)) return;
      (object.geometry as BufferGeometry).dispose();
      object.dispose();
    });
    this.material.dispose();
  }

  private updateFoliage(state: GrowthState): void {
    const color = new Color();
    this.spots.forEach((spot, index) => {
      this.foliage.setMatrixAt(index, plantMatrix(spot, state));
      color.copy(FRESH).lerp(WITHERED, state.fading).multiplyScalar(spot.tint);
      this.foliage.setColorAt(index, color);
    });
    markChanged(this.foliage);
  }

  private updateProduce(state: GrowthState): void {
    const { produce } = this.blueprint;
    if (!produce || !this.produce) return;
    const ripe = produce.ripensTo ? new Color(produce.ripensTo) : undefined;
    const color = new Color();
    const scale = Math.cbrt(state.ripeness);
    const local = new Matrix4();
    let index = 0;
    for (const spot of this.spots) {
      const plant = plantMatrix(spot, state);
      for (const [order, position] of produce.positions.entries()) {
        local.makeScale(scale, scale, scale).setPosition(position);
        this.produce.setMatrixAt(index, state.ripeness > 0.02 ? local.premultiply(plant) : HIDDEN);
        if (ripe)
          color.copy(UNRIPE).lerp(ripe, fruitRipeness(state.ripeness, order / produce.positions.length));
        this.produce.setColorAt(index, color);
        index++;
      }
    }
    markChanged(this.produce);
  }

  private addSupport(): void {
    if (!this.blueprint.support) return;
    const mesh = this.addMesh(this.blueprint.support, this.spots.length);
    this.spots.forEach((spot, index) => {
      mesh.setMatrixAt(index, new Matrix4().setPosition(spot.position));
    });
  }

  private addMesh(geometry: BufferGeometry, count: number): InstancedMesh {
    const mesh = new InstancedMesh(geometry, this.material, count);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // Die Pflanzen ändern laufend ihre Größe, eine einmal berechnete Hüllkugel wäre falsch.
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }
}

/** Jede Pflanze steht etwas anders: leicht versetzt, gedreht, unterschiedlich groß. */
function toSpot({ x, z }: { x: number; z: number }, index: number): Spot {
  const seed = index + x * 17 + z * 31;
  return {
    position: new Vector3(x + (noise(seed) - 0.5) * 0.02, 0, z + (noise(seed + 1) - 0.5) * 0.02),
    rotation: new Quaternion().setFromAxisAngle(UP, noise(seed + 2) * Math.PI * 2),
    scale: 0.9 + noise(seed + 3) * 0.2,
    tint: 0.9 + noise(seed + 4) * 0.2,
  };
}

function plantMatrix(spot: Spot, { size, fading }: GrowthState): Matrix4 {
  // Junge Pflanzen gehen erst in die Breite, dann in die Höhe. Welke sacken etwas zusammen.
  const width = spot.scale * Math.pow(size, 0.8);
  const height = spot.scale * size * (1 - 0.18 * fading);
  return new Matrix4().compose(spot.position, spot.rotation, new Vector3(width, height, width));
}

/** Früchte färben sich nacheinander, die untersten zuerst. `order` läuft von 0 bis 1. */
function fruitRipeness(ripeness: number, order: number): number {
  const start = 0.6 + order * 0.32;
  return Math.min(1, Math.max(0, (ripeness - start) / 0.08));
}

function markChanged(mesh: InstancedMesh): void {
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}
