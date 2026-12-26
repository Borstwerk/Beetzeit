import { Group, type Camera, type Object3D } from 'three';
import { WOODY_PLANTS } from '../../domain/catalog/woodyPlants';
import type { GardenLayout } from '../../domain/site';
import type { Area, DayOfYear, SiteThing } from '../../domain/types';
import type { Arrangement, Place } from '../arrangement';
import { disposeTree } from '../dispose';
import { CELL } from '../layout';
import type { Canopy } from '../life/surroundings';
import { createSign } from '../sign';
import { HOUSE, SHED, createBuilding } from './building';
import { PATH_HEIGHT, createFence, createPath } from './flatThings';
import { createHedge } from './hedge';
import { createTree, type SeasonalModel } from './tree';
import { treeLookOf } from './woodyLook';

/** Schilder bleiben im Bild immer gleich groß, egal wie weit der Garten weg ist. */
const SIGN_HEIGHT_PER_DISTANCE = 0.024;
const SIGN_LEVEL = 0.15;

/** Was außer den Beeten im Garten steht, und über jedem Beet ein Schild mit seinem Namen. */
export class SiteModel {
  readonly group = new Group();
  private readonly signs = new Group();
  private readonly models: readonly SeasonalModel[];

  constructor(
    private readonly layout: GardenLayout,
    { places }: Arrangement,
  ) {
    this.models = layout.things.map((thing) => {
      const model = createModel(thing);
      const { x, z } = this.middleOf(thing);
      model.object.position.set(x, 0, z);
      return model;
    });
    this.group.add(...this.models.map(({ object }) => object), this.signs);
    for (const place of places) this.signs.add(createBedSign(place));
  }

  /** Höchster Punkt von allem, was hier steht, in Metern. */
  get height(): number {
    return Math.max(0, ...this.layout.things.map(({ heightM = 0 }) => heightM));
  }

  get canopies(): readonly Canopy[] {
    return this.layout.things
      .filter(({ kind }) => kind === 'tree')
      .map((tree) => ({
        ...this.middleOf(tree),
        reach: (Math.min(tree.area.w, tree.area.h) / 2) * CELL,
        height: tree.heightM ?? 0,
        shedsLeaves: 'autumn' in treeLookOf(tree.plant).foliage,
        shedsPetals: tree.plant !== undefined && WOODY_PLANTS[tree.plant].blossom?.color !== undefined,
      }));
  }

  get signObjects(): readonly Object3D[] {
    return this.signs.children;
  }

  setDay(day: DayOfYear): void {
    for (const { setDay } of this.models) setDay?.(day);
  }

  /** Von 0 (kein Schnee) bis 1. */
  setSnow(cover: number): void {
    for (const { setSnow } of this.models) setSnow?.(cover);
  }

  /** Höhe von allem, worauf etwas liegen bleibt. Durch Baumkronen fällt es hindurch. */
  topAt(x: number, z: number): number {
    const tops = this.models.map(
      ({ object: { position }, topAt }) => topAt?.(x - position.x, z - position.z) ?? 0,
    );
    return Math.max(this.groundUnder({ x, z }), ...tops);
  }

  /** Dreht die Schilder zur Kamera. */
  face({ position, quaternion }: Camera): void {
    for (const sign of this.signs.children) {
      sign.quaternion.copy(quaternion);
      sign.scale.setScalar(position.distanceTo(sign.position) * SIGN_HEIGHT_PER_DISTANCE);
    }
  }

  /** Oberfläche unter einem Beet: Töpfe stehen auch auf der Terrasse. */
  groundUnder({ x, z }: Pick<Place, 'x' | 'z'>): number {
    return this.isOn(x, z, ({ kind }) => kind === 'path') ? PATH_HEIGHT : 0;
  }

  /** Wächst hier kein Gras, weil ein Weg oder ein Haus im Weg ist? Unter Bäumen wächst es weiter. */
  isPaved(x: number, z: number): boolean {
    return this.isOn(x, z, ({ kind }) => kind !== 'tree');
  }

  dispose(): void {
    disposeTree(this.group);
  }

  private middleOf({ area }: SiteThing): Pick<Place, 'x' | 'z'> {
    const { cols, rows } = this.layout;
    return { x: (area.x + area.w / 2 - cols / 2) * CELL, z: (area.y + area.h / 2 - rows / 2) * CELL };
  }

  private isOn(x: number, z: number, isMeant: (thing: SiteThing) => boolean): boolean {
    const { cols, rows, things } = this.layout;
    const [column, row] = [x / CELL + cols / 2, z / CELL + rows / 2];
    return things.some((thing) => isMeant(thing) && contains(thing.area, column, row));
  }
}

function createModel({ kind, area, heightM = 0, plant }: SiteThing): SeasonalModel {
  const extent = { width: area.w * CELL, depth: area.h * CELL, height: heightM };
  switch (kind) {
    case 'tree':
      return createTree(extent, plant);
    case 'house':
      return createBuilding(extent, HOUSE);
    case 'shed':
      return createBuilding(extent, SHED);
    case 'hedge':
      return createHedge(extent, plant);
    case 'fence':
      return { object: createFence(extent) };
    case 'path':
      return createPath(extent);
  }
}

/** Es hängt vorn am Beet, damit es keine Pflanzen verdeckt, und liegt vor allem anderen, auch vor Bäumen. */
function createBedSign({ bed, x, z }: Place): ReturnType<typeof createSign> {
  const sign = createSign(bed.name, 1);
  for (const material of [sign.material].flat()) material.depthTest = false;
  sign.renderOrder = 1;
  sign.name = bed.id;
  sign.position.set(x, SIGN_LEVEL, z + (bed.rows * CELL) / 2);
  return sign;
}

function contains(area: Area, x: number, y: number): boolean {
  return x >= area.x && y >= area.y && x <= area.x + area.w && y <= area.y + area.h;
}
