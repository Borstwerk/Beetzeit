import { BoxGeometry, Group, Mesh, Plane, Vector3, type Ray } from 'three';
import type { BedYear } from '../domain/bedYear';
import { dayOfYear } from '../domain/calendar';
import { isFriend, type PlantFriend } from '../domain/plantFriend';
import type { GardenDay, Planting } from '../domain/types';
import type { Place } from './arrangement';
import { createBedModel } from './bedModel';
import { createCover, type Cover } from './covers/cover';
import { disposeTree } from './dispose';
import type { VisiblePlants } from './life/surroundings';
import { cellAt, groundRect, soilLevel } from './layout';
import { createNameTag } from './nameTag';
import { PlantingModel } from './plants/plantingModel';

interface CellHit {
  readonly x: number;
  readonly y: number;
  readonly distance: number;
}

/** Ein Beet oder Topf an seinem Platz, mit allem, was darin wächst. */
export class BedStand {
  readonly group = new Group();
  private readonly model: Group;
  private readonly cover: Cover | undefined;
  private readonly plants = new Group();
  private readonly plantModels = new Map<Planting, PlantingModel>();
  private readonly nameTags = new Map<Planting, Group>();

  constructor(
    private bedYear: BedYear,
    private day: GardenDay,
  ) {
    const { bed } = bedYear;
    this.model = createBedModel(bed);
    this.plants.position.y = soilLevel(bed);
    this.group.add(this.model, this.plants);
    this.cover = createCover(bed);
    if (this.cover) this.group.add(this.cover.object);
    this.updatePlantModels(false);
    this.updateCover();
  }

  get bed(): BedYear['bed'] {
    return this.bedYear.bed;
  }

  /** Übernimmt einen geänderten Plan für dasselbe Beet. Baut nur um, was sich ändert. */
  setBedYear(next: BedYear): void {
    const isOtherRegion = next.region !== this.bedYear.region;
    this.bedYear = next;
    this.updatePlantModels(isOtherRegion);
    this.updateCover();
  }

  setDay(day: GardenDay): void {
    this.day = day;
    for (const model of this.plantModels.values()) model.update(day);
    this.updateNameTags();
    this.updateCover();
  }

  placeAt({ x, z }: Place, height: number): void {
    this.group.position.set(x, height, z);
  }

  /** Drückt die Pflanzen auf einen Teil ihrer Höhe zusammen. */
  setPlantScale(scale: number): void {
    this.plants.scale.y = scale;
    this.updateCover();
  }

  /** Alle Pflanzen, die gerade zu sehen sind, an ihrer Stelle im Bild. */
  visiblePlants(): VisiblePlants {
    const { x, y, z } = this.group.position;
    const offset = new Vector3(x, y + soilLevel(this.bed), z);
    const plants = [...this.plantModels.values()].map((model) => model.visiblePlants());
    return {
      tops: plants.flatMap(({ tops }) =>
        tops.map(({ position, reach }) => ({ position: position.add(offset), reach })),
      ),
      blossoms: plants.flatMap(({ blossoms }) => blossoms.map((position) => position.add(offset))),
    };
  }

  /** Gedachte Kiste um jede sichtbare Pflanzung. So lassen sich auch kleine Pflanzen antippen. */
  createHitBoxes(): Mesh[] {
    const origin = this.group.getWorldPosition(new Vector3());
    return [...this.plantModels.values()]
      .filter((model) => model.group.visible)
      .map((model) => {
        const { centerX, centerZ, width, depth } = groundRect(this.bed, model.planting.area);
        const height = Math.max(0.06, model.height * 0.9 * this.plants.scale.y);
        const box = new Mesh(new BoxGeometry(width, height, depth));
        box.name = model.planting.id;
        box.position.set(centerX, soilLevel(this.bed) + height / 2, centerZ).add(origin);
        box.updateMatrixWorld();
        return box;
      });
  }

  /** Feld, auf das ein Blick trifft – oder `undefined`, wenn er die Erde verfehlt. */
  cellUnder(ray: Ray): CellHit | undefined {
    const origin = this.group.getWorldPosition(new Vector3());
    const soil = new Plane(new Vector3(0, 1, 0), -soilLevel(this.bed) - origin.y);
    const point = ray.intersectPlane(soil, new Vector3());
    const cell = point && cellAt(this.bed, point.x - origin.x, point.z - origin.z);
    return cell ? { ...cell, distance: point.distanceTo(ray.origin) } : undefined;
  }

  dispose(): void {
    for (const model of this.plantModels.values()) model.dispose();
    for (const tag of this.nameTags.values()) disposeTree(tag);
    disposeTree(this.model);
    if (this.cover) disposeTree(this.cover.object);
  }

  private updateCover(): void {
    const heights = [...this.plantModels.values()].map((model) => model.height);
    this.cover?.update(dayOfYear(this.day), Math.max(0, ...heights) * this.plants.scale.y);
  }

  private updatePlantModels(rebuildAll: boolean): void {
    const { bed, plantings, region } = this.bedYear;
    const wanted = new Set(plantings);
    for (const [planting, model] of this.plantModels) {
      if (!rebuildAll && wanted.has(planting)) continue;
      this.plants.remove(model.group);
      model.dispose();
      this.plantModels.delete(planting);
    }
    for (const planting of plantings) {
      if (this.plantModels.has(planting)) continue;
      const model = new PlantingModel(planting, bed, region);
      model.update(this.day);
      this.plantModels.set(planting, model);
      this.plants.add(model.group);
    }
    this.updateNameTags();
  }

  /** Ein Schild steht nur da, solange auch seine Pflanze da ist. */
  private updateNameTags(): void {
    for (const [planting, tag] of this.nameTags) {
      if (this.plantModels.has(planting)) continue;
      this.plants.remove(tag);
      disposeTree(tag);
      this.nameTags.delete(planting);
    }
    for (const [planting, model] of this.plantModels) {
      if (!isFriend(planting)) continue;
      const tag = this.nameTags.get(planting) ?? this.addNameTag(planting);
      tag.visible = model.group.visible;
    }
  }

  private addNameTag(planting: PlantFriend): Group {
    const tag = createNameTag(planting, this.bed);
    this.nameTags.set(planting, tag);
    this.plants.add(tag);
    return tag;
  }
}
