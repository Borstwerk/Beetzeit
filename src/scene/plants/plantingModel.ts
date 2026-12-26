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
import { plantById } from '../../domain/catalog';
import { growthAt, type GrowthState } from '../../domain/growth';
import type { Region } from '../../domain/region';
import type { Bed, GardenDay, Plant, Planting } from '../../domain/types';
import { noise, plantSpots } from '../layout';
import type { VisiblePlants } from '../life/surroundings';
import { keepInRings } from '../stoneSoil';
import type { PlantBlueprint } from './blueprint';
import { buildPlant } from './builders';

const UP = new Vector3(0, 1, 0);
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const WITHERED = new Color('#c9a243');
/** Abgestorbenes Laub von Stauden im Winter. */
const DEAD = new Color('#8a6b45');
/** Was von einer Staude im Winter noch zu sehen ist, als Anteil ihrer Höhe und Breite. */
const DIED_BACK = { height: 0.16, width: 0.5 } as const;
/** Ab dieser Reife sind Blüten offen. */
const IN_BLOOM = 0.5;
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
  private state: GrowthState | undefined;

  private readonly blueprint: PlantBlueprint;
  /** Farben des frischen Laubs, drei Werte je Ecke. */
  private readonly freshColors: readonly number[];
  private witheredTo = '';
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
    this.freshColors = Array.from(this.blueprint.foliage.getAttribute('color').array);
    this.spots = plantSpots(bed, planting.area, this.plant.spacing).map(keepInRings(bed)).map(toSpot);

    this.foliage = this.addMesh(this.blueprint.foliage, this.spots.length);
    this.produce = this.blueprint.produce
      ? this.addMesh(
          this.blueprint.produce.geometry,
          this.spots.length * this.blueprint.produce.positions.length,
        )
      : undefined;
    this.addSupport();
    this.addBranches();
  }

  update(day: GardenDay): void {
    const state = growthAt(this.plant, this.planting, day, this.region);
    this.group.visible = state !== undefined;
    this.state = state;
    this.height = state ? (this.plant.growth.heightCm / 100) * state.size * this.remainingHeight(state) : 0;
    if (!state) return;
    this.updateFoliage(state);
    this.updateProduce(state);
  }

  /** Was Insekten anlockt und wo Tropfen abperlen, relativ zur Beetmitte auf Höhe der Erde. */
  visiblePlants(): VisiblePlants {
    const { state, blueprint, height } = this;
    if (!state || state.foliage < IN_BLOOM) return { tops: [], blossoms: [] };
    const reach = (this.plant.growth.spreadCm / 200) * state.size;
    const { produce } = blueprint;
    const isBlooming = produce?.isBlossom === true && state.ripeness > IN_BLOOM;
    return {
      tops: this.spots.map(({ position }) => ({ position: position.clone().setY(height), reach })),
      blossoms: isBlooming
        ? this.spots.flatMap((spot) => {
            const plant = this.plantMatrix(spot, state);
            return produce.positions.map((position) => position.clone().applyMatrix4(plant));
          })
        : [],
    };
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
    this.wither(state);
    this.spots.forEach((spot, index) => {
      this.foliage.setMatrixAt(index, this.plantMatrix(spot, state));
      color.setScalar(spot.tint);
      this.foliage.setColorAt(index, color);
    });
    if (this.blueprint.branches) thinOut(this.blueprint.foliage, state.foliage);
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
      const plant = this.plantMatrix(spot, state);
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

  /** Färbt das Laub um. Jede Ecke behält ihre Helligkeit, so bleiben die Blätter unterscheidbar. */
  private wither({ fading, foliage }: GrowthState): void {
    const wanted = WITHERED.clone().lerp(DEAD, 1 - foliage);
    const key = `${fading.toFixed(2)}|${foliage.toFixed(2)}`;
    if (key === this.witheredTo) return;
    this.witheredTo = key;
    const usual = brightness(new Color(this.plant.growth.foliage));
    const colors = this.blueprint.foliage.getAttribute('color');
    const color = new Color();
    for (let i = 0; i < colors.count; i++) {
      color.fromArray(this.freshColors, i * 3);
      const shade = MathUtils.clamp(brightness(color) / usual, 0.7, 1.3);
      color.lerp(wanted.clone().multiplyScalar(shade), fading);
      colors.setXYZ(i, color.r, color.g, color.b);
    }
    colors.needsUpdate = true;
  }

  private addBranches(): void {
    if (!this.blueprint.branches) return;
    const mesh = this.addMesh(this.blueprint.branches, this.spots.length);
    this.spots.forEach(({ position, rotation, scale }, index) => {
      mesh.setMatrixAt(index, new Matrix4().compose(position, rotation, new Vector3().setScalar(scale)));
    });
  }

  /** Stauden ziehen sich im Winter zurück, Sträucher behalten ihre Höhe. */
  private remainingHeight({ foliage }: GrowthState): number {
    return this.blueprint.branches ? 1 : MathUtils.lerp(DIED_BACK.height, 1, foliage);
  }

  private plantMatrix(spot: Spot, state: GrowthState): Matrix4 {
    const { size, fading, foliage } = state;
    const { branches } = this.blueprint;
    // Junge Pflanzen gehen erst in die Breite, dann in die Höhe. Welke sacken etwas zusammen, Holz nicht.
    const spread = branches ? 1 : MathUtils.lerp(DIED_BACK.width, 1, foliage);
    const sag = branches ? 1 : 1 - 0.18 * fading;
    const width = spot.scale * Math.pow(size, 0.8) * spread;
    const height = spot.scale * size * sag * this.remainingHeight(state);
    return new Matrix4().compose(spot.position, spot.rotation, new Vector3(width, height, width));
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

function brightness({ r, g, b }: Color): number {
  return r + g + b;
}

/** Lässt nur den vorderen Teil der Blätter stehen. */
function thinOut(foliage: BufferGeometry, share: number): void {
  const triangles = foliage.getAttribute('position').count / 3;
  foliage.setDrawRange(0, Math.round(triangles * share) * 3);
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
