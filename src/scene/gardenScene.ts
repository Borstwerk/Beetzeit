import {
  BoxGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  Plane,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { BedYear } from '../domain/bedYear';
import { dayOfYear } from '../domain/calendar';
import { plantById } from '../domain/catalog';
import { soilIssues } from '../domain/rotation';
import type { Area, Bed, GardenDay, Planting } from '../domain/types';
import { createBedModel } from './bedModel';
import { CameraRig, type Shot } from './cameraRig';
import { disposeTree } from './dispose';
import { CELL, cellAt, groundRect, soilLevel } from './layout';
import { Meadow } from './meadow';
import { PlantingModel } from './plants/plantingModel';
import { seasonLook } from './seasonLook';
import { DUCKED_HEIGHT, gardenShot, soilShot } from './shots';
import { SoilMemory } from './soilMemory';

export type SceneView = 'garden' | 'soil';

/** Was unter dem Finger liegt: eine Pflanzung, ein freies Feld oder nichts davon. */
export type ScenePick =
  | { readonly kind: 'planting'; readonly id: string }
  | { readonly kind: 'cell'; readonly x: number; readonly y: number }
  | { readonly kind: 'nothing' };

export interface GardenSceneOptions {
  readonly container: HTMLElement;
  readonly latitude: number;
  readonly bedYear: BedYear;
  readonly day: GardenDay;
  readonly onPick: (pick: ScenePick) => void;
}

const UNFOLD_MS = 1100;
/** Stützen ragen etwas über die Pflanzen hinaus. */
const SUPPORT_OVERHANG = 1.06;
/** Weiter als so viele Pixel bewegt: Die Kamera wurde gedreht, nichts angetippt. */
const CLICK_TOLERANCE = 6;

/** Das Beet in 3D. Zeichnet nur, wenn sich etwas ändert, und schont so den Akku. */
export class GardenScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly sun = new DirectionalLight();
  private readonly sky = new HemisphereLight('#dcebf5', '#7a6a4c', 1.5);
  private readonly meadow = new Meadow();
  private readonly plants = new Group();
  /** Alles, was mit dem Beet nach oben fährt. */
  private readonly raised = new Group();
  private readonly marker = createMarker();
  private readonly rig: CameraRig;
  private readonly resizeObserver: ResizeObserver;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  private bedYear: BedYear;
  private day: GardenDay;
  private bedModel: Group;
  private soilMemory: SoilMemory;
  private plantModels = new Map<Planting, PlantingModel>();

  private frame = 0;
  private view: SceneView = 'garden';
  private unfolding: { from: number; to: number; startedAt: number } | undefined;
  private unfolded = 0;
  private pointerStart: Vector2 | undefined;

  /** Wirft einen Fehler, wenn der Browser kein WebGL kann. */
  constructor(private readonly options: GardenSceneOptions) {
    const { container, bedYear, day } = options;
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    container.append(this.renderer.domElement);

    this.bedYear = bedYear;
    this.day = day;
    this.bedModel = createBedModel(bedYear.bed);
    this.soilMemory = new SoilMemory(bedYear.bed, bedYear.soilLayers);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.02;
    this.raised.add(this.bedModel, this.plants, this.marker);
    this.scene.add(this.sky, this.sun, this.meadow.group, this.raised, this.soilMemory.group);
    this.fitSurroundings(bedYear.bed);
    this.updatePlantModels();

    this.rig = new CameraRig(this.renderer.domElement, this.shot(), this.requestRender);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.resizeObserver = new ResizeObserver(this.onResize);
    this.resizeObserver.observe(container);
    this.setDay(day);
  }

  /** Zeigt ein anderes Beet, ein anderes Jahr oder einen geänderten Plan. Baut nur um, was sich ändert. */
  setBedYear(next: BedYear): void {
    const previous = this.bedYear;
    const previousShot = this.shot();
    this.bedYear = next;
    const isOtherBed = next.bed !== previous.bed;
    if (isOtherBed) {
      this.raised.remove(this.bedModel);
      disposeTree(this.bedModel);
      this.bedModel = createBedModel(next.bed);
      this.raised.add(this.bedModel);
      this.fitSurroundings(next.bed);
    }
    this.updatePlantModels(isOtherBed || next.region !== previous.region);
    if (isOtherBed || !haveSameSoil(previous, next)) this.rebuildSoil();

    const shot = this.shot();
    const isSameShot = JSON.stringify(shot) === JSON.stringify(previousShot);
    if (!isSameShot) this.rig.moveTo(shot, performance.now(), !isOtherBed && !this.reducedMotion.matches);
    this.requestRender();
  }

  setDay(day: GardenDay): void {
    this.day = day;
    for (const model of this.plantModels.values()) model.update(day);
    this.applySeason(day);
    this.requestRender();
  }

  setView(view: SceneView): void {
    if (view === this.view) return;
    this.view = view;
    const animate = !this.reducedMotion.matches;
    const now = performance.now();
    this.rig.moveTo(this.shot(), now, animate);
    const to = view === 'soil' ? 1 : 0;
    if (animate) this.unfolding = { from: this.unfolded, to, startedAt: now };
    else this.unfold(to);
    this.requestRender();
  }

  /** Hebt eine Pflanzung hervor und zeigt, was der Boden an ihrer Stelle noch weiß. */
  select(planting: Planting | undefined): void {
    const issues = planting ? soilIssues(this.bedYear.bed, planting, this.bedYear.allPlantings) : [];
    this.soilMemory.select(planting, issues);
    this.mark(planting?.area);
  }

  /** Hellt eine Fläche im Beet auf. */
  mark(area: Area | undefined): void {
    this.marker.visible = area !== undefined;
    if (area) {
      const { bed } = this.bedYear;
      const { centerX, centerZ, width, depth } = groundRect(bed, area);
      this.marker.position.set(centerX, soilLevel(bed) + 0.012, centerZ);
      this.marker.scale.set(width, 1, depth);
    }
    this.requestRender();
  }

  private fitSurroundings(bed: Bed): void {
    const width = bed.cols * CELL;
    const depth = bed.rows * CELL;
    this.meadow.surround(bed);
    this.plants.position.y = soilLevel(bed);

    const reach = Math.hypot(width, depth) / 2;
    const { camera } = this.sun.shadow;
    camera.left = -reach - 1.8;
    camera.right = reach + 1.8;
    camera.top = reach + 2.8;
    camera.bottom = -reach - 1.3;
    camera.near = 1;
    camera.far = 20;
    camera.updateProjectionMatrix();
  }

  private updatePlantModels(rebuildAll = false): void {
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
  }

  private rebuildSoil(): void {
    this.scene.remove(this.soilMemory.group);
    disposeTree(this.soilMemory.group);
    this.soilMemory = new SoilMemory(this.bedYear.bed, this.bedYear.soilLayers);
    this.scene.add(this.soilMemory.group);
    this.unfold(this.unfolded);
  }

  private shot(): Shot {
    const { bed, plantings } = this.bedYear;
    const heights = plantings.map(({ plantId }) => plantById(plantId).growth.heightCm / 100);
    const tallest = Math.max(0, ...heights) * SUPPORT_OVERHANG;
    return this.view === 'garden' ? gardenShot(bed, tallest) : soilShot(bed, tallest, this.soilMemory.lift);
  }

  private applySeason(day: GardenDay): void {
    const look = seasonLook(dayOfYear(day), this.options.latitude);
    this.sun.color.copy(look.sunColor);
    this.sun.intensity = look.sunIntensity;
    this.sky.intensity = look.skyIntensity;
    this.sun.position.copy(look.sunDirection).multiplyScalar(9);
    this.meadow.setColor(look.meadow);
    const { style } = this.options.container;
    style.setProperty('--sky-top', `#${look.skyTop.getHexString()}`);
    style.setProperty('--sky-bottom', `#${look.skyBottom.getHexString()}`);
  }

  private unfold(amount: number): void {
    this.unfolded = amount;
    this.raised.position.y = amount * this.soilMemory.lift;
    this.plants.scale.y = MathUtils.lerp(1, DUCKED_HEIGHT, amount);
    this.soilMemory.setAmount(amount);
  }

  private readonly requestRender = (): void => {
    if (this.frame === 0) this.frame = requestAnimationFrame(this.render);
  };

  private readonly render = (now: number): void => {
    this.frame = 0;
    const isMoving = this.rig.update(now);
    const isUnfolding = this.updateUnfolding(now);
    this.renderer.render(this.scene, this.rig.camera);
    if (isMoving || isUnfolding) this.requestRender();
  };

  private updateUnfolding(now: number): boolean {
    if (!this.unfolding) return false;
    const { from, to, startedAt } = this.unfolding;
    const progress = MathUtils.clamp((now - startedAt) / UNFOLD_MS, 0, 1);
    this.unfold(MathUtils.lerp(from, to, MathUtils.smootherstep(progress, 0, 1)));
    if (progress === 1) this.unfolding = undefined;
    return progress < 1;
  }

  private readonly onResize = (): void => {
    const { clientWidth, clientHeight } = this.options.container;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.renderer.setSize(clientWidth, clientHeight);
    this.rig.resize(clientWidth / clientHeight);
    this.requestRender();
  };

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.pointerStart = new Vector2(event.clientX, event.clientY);
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    const moved = this.pointerStart?.distanceTo(new Vector2(event.clientX, event.clientY)) ?? Infinity;
    if (moved <= CLICK_TOLERANCE) this.options.onPick(this.pickAt(event));
  };

  /** Trifft die gedachte Kiste um jede sichtbare Pflanzung. So lassen sich auch kleine Pflanzen antippen. */
  private pickAt(event: PointerEvent): ScenePick {
    const bounds = this.renderer.domElement.getBoundingClientRect();
    const pointer = new Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    );
    const raycaster = new Raycaster();
    raycaster.setFromCamera(pointer, this.rig.camera);
    const [hit] = raycaster.intersectObjects(this.createHitBoxes(), false);
    if (hit) return { kind: 'planting', id: hit.object.name };
    return this.view === 'garden' ? this.cellUnder(raycaster) : { kind: 'nothing' };
  }

  private cellUnder(raycaster: Raycaster): ScenePick {
    const { bed } = this.bedYear;
    const soil = new Plane(new Vector3(0, 1, 0), -soilLevel(bed));
    const point = raycaster.ray.intersectPlane(soil, new Vector3());
    const cell = point && cellAt(bed, point.x, point.z);
    return cell ? { kind: 'cell', ...cell } : { kind: 'nothing' };
  }

  private createHitBoxes(): Mesh[] {
    const { bed } = this.bedYear;
    return [...this.plantModels.values()]
      .filter((model) => model.group.visible)
      .map((model) => {
        const { centerX, centerZ, width, depth } = groundRect(bed, model.planting.area);
        const height = Math.max(0.06, model.height * 0.9 * this.plants.scale.y);
        const box = new Mesh(new BoxGeometry(width, height, depth));
        box.name = model.planting.id;
        box.position.set(centerX, this.raised.position.y + soilLevel(bed) + height / 2, centerZ);
        box.updateMatrixWorld();
        return box;
      });
  }
}

function haveSameSoil(a: BedYear, b: BedYear): boolean {
  const contents = (bedYear: BedYear): unknown[] =>
    bedYear.soilLayers.flatMap((layer) => [layer.year, ...layer.plantings]);
  const [left, right] = [contents(a), contents(b)];
  return left.length === right.length && left.every((entry, index) => entry === right[index]);
}

/** Heller Untergrund für die gewählte Stelle, Kantenlänge 1. */
function createMarker(): Mesh {
  const marker = new Mesh(
    new BoxGeometry(1, 0.012, 1),
    new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }),
  );
  marker.visible = false;
  return marker;
}
