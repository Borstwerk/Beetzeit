import { Group, type Camera, type Object3D } from 'three';
import { FRUIT_TREES } from '../../domain/catalog/fruitTrees';
import type { GardenLayout } from '../../domain/site';
import type { Area, DayOfYear, SiteThing } from '../../domain/types';
import type { Arrangement, Place } from '../arrangement';
import { disposeTree } from '../dispose';
import { CELL } from '../layout';
import { createSign } from '../sign';
import { HOUSE, SHED, createBuilding } from './building';
import { PATH_HEIGHT, createFence, createHedge, createPath } from './flatThings';
import { createTree, type SeasonalModel } from './tree';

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
      const { area } = thing;
      model.object.position.set(
        (area.x + area.w / 2 - layout.cols / 2) * CELL,
        0,
        (area.y + area.h / 2 - layout.rows / 2) * CELL,
      );
      return model;
    });
    this.group.add(...this.models.map(({ object }) => object), this.signs);
    for (const place of places) this.signs.add(createBedSign(place));
  }

  /** Höchster Punkt von allem, was hier steht, in Metern. */
  get height(): number {
    return Math.max(0, ...this.layout.things.map(({ heightM = 0 }) => heightM));
  }

  get signObjects(): readonly Object3D[] {
    return this.signs.children;
  }

  setDay(day: DayOfYear): void {
    for (const { setDay } of this.models) setDay?.(day);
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

  private isOn(x: number, z: number, isMeant: (thing: SiteThing) => boolean): boolean {
    const { cols, rows, things } = this.layout;
    const [column, row] = [x / CELL + cols / 2, z / CELL + rows / 2];
    return things.some((thing) => isMeant(thing) && contains(thing.area, column, row));
  }
}

function createModel({ kind, area, heightM = 0, fruit }: SiteThing): SeasonalModel {
  const extent = { width: area.w * CELL, depth: area.h * CELL, height: heightM };
  switch (kind) {
    case 'tree':
      return createTree(extent, fruit && FRUIT_TREES[fruit]);
    case 'house':
      return { object: createBuilding(extent, HOUSE) };
    case 'shed':
      return { object: createBuilding(extent, SHED) };
    case 'hedge':
      return { object: createHedge(extent) };
    case 'fence':
      return { object: createFence(extent) };
    case 'path':
      return { object: createPath(extent) };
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
