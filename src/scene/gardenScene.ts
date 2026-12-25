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
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { rotationIssues } from '../domain/rotation';
import type { Bed, DayOfYear, Planting } from '../domain/types';
import { SOIL_LEVEL, createBedModel } from './bedModel';
import { CameraRig, type Shot } from './cameraRig';
import { groundRect } from './layout';
import { Meadow } from './meadow';
import { PlantingModel } from './plants/plantingModel';
import { seasonLook } from './seasonLook';
import { SoilMemory } from './soilMemory';

export type SceneView = 'garden' | 'soil';

export interface GardenSceneOptions {
  readonly container: HTMLElement;
  readonly bed: Bed;
  readonly plantings: readonly Planting[];
  readonly history: readonly Planting[];
  readonly latitude: number;
  readonly onSelect: (plantingId: string | undefined) => void;
}

const UNFOLD_MS = 1100;
/** In der Bodenansicht ducken sich die Pflanzen und lassen den Schichten den Platz. */
const DUCKED_HEIGHT = 0.4;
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
  private readonly plantModels: readonly PlantingModel[];
  private readonly marker: Mesh;
  private readonly soilMemory: SoilMemory;
  private readonly rig: CameraRig;
  private readonly resizeObserver: ResizeObserver;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  private frame = 0;
  private view: SceneView = 'garden';
  private unfolding: { from: number; to: number; startedAt: number } | undefined;
  private unfolded = 0;
  private pointerStart: Vector2 | undefined;

  /** Wirft einen Fehler, wenn der Browser kein WebGL kann. */
  constructor(private readonly options: GardenSceneOptions) {
    const { container, bed, plantings, history } = options;
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    container.append(this.renderer.domElement);

    this.soilMemory = new SoilMemory(bed, history);
    this.plantModels = plantings.map((planting) => new PlantingModel(planting, bed));
    this.marker = createMarker();
    this.assemble(bed);

    this.rig = new CameraRig(this.renderer.domElement, this.shotFor('garden'), this.requestRender);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.resizeObserver = new ResizeObserver(this.onResize);
    this.resizeObserver.observe(container);
  }

  setDay(day: DayOfYear): void {
    for (const model of this.plantModels) model.update(day);
    this.applySeason(day);
    this.requestRender();
  }

  setView(view: SceneView): void {
    if (view === this.view) return;
    this.view = view;
    const animate = !this.reducedMotion.matches;
    const now = performance.now();
    this.rig.moveTo(this.shotFor(view), now, animate);
    const to = view === 'soil' ? 1 : 0;
    if (animate) this.unfolding = { from: this.unfolded, to, startedAt: now };
    else this.unfold(to);
    this.requestRender();
  }

  select(planting: Planting | undefined): void {
    this.soilMemory.select(planting, planting ? rotationIssues(planting, this.options.history) : []);
    this.marker.visible = planting !== undefined;
    if (planting) {
      const { centerX, centerZ, width, depth } = groundRect(this.options.bed, planting.area);
      this.marker.position.set(centerX, SOIL_LEVEL + 0.012, centerZ);
      this.marker.scale.set(width, 1, depth);
    }
    this.requestRender();
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.rig.dispose();
    for (const model of this.plantModels) model.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private assemble(bed: Bed): void {
    this.plants.position.y = SOIL_LEVEL;
    this.plants.add(...this.plantModels.map((model) => model.group));
    this.raised.add(createBedModel(bed), this.plants, this.marker);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.02;
    const { camera } = this.sun.shadow;
    [camera.left, camera.right, camera.top, camera.bottom, camera.near, camera.far] = [-3, 3, 4, -2.5, 1, 20];

    this.scene.add(this.sky, this.sun, this.meadow.group, this.raised, this.soilMemory.group);
  }

  private shotFor(view: SceneView): Shot {
    if (view === 'garden') {
      return { target: new Vector3(0, 1.06, 0), width: 3.1, height: 3.7, elevation: 24, turn: -18 };
    }
    const height = this.soilMemory.lift + 1.2;
    return {
      target: new Vector3(-0.12, height * 0.48, 0),
      width: 3,
      height: height * 1.16,
      elevation: 25,
      turn: -8,
    };
  }

  private applySeason(day: DayOfYear): void {
    const look = seasonLook(day, this.options.latitude);
    this.sun.color.copy(look.sunColor);
    this.sun.intensity = look.sunIntensity;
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
    if (moved <= CLICK_TOLERANCE) this.options.onSelect(this.plantingAt(event));
  };

  /** Trifft die gedachte Kiste um jede sichtbare Pflanzung. So lassen sich auch kleine Pflanzen antippen. */
  private plantingAt(event: PointerEvent): string | undefined {
    const bounds = this.renderer.domElement.getBoundingClientRect();
    const pointer = new Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    );
    const raycaster = new Raycaster();
    raycaster.setFromCamera(pointer, this.rig.camera);
    const hits = raycaster.intersectObjects(this.createHitBoxes(), false);
    return hits[0]?.object.name;
  }

  private createHitBoxes(): Mesh[] {
    return this.plantModels
      .filter((model) => model.group.visible)
      .map((model) => {
        const { centerX, centerZ, width, depth } = groundRect(this.options.bed, model.planting.area);
        const height = Math.max(0.06, model.height * 0.9 * this.plants.scale.y);
        const box = new Mesh(new BoxGeometry(width, height, depth));
        box.name = model.planting.id;
        box.position.set(centerX, this.raised.position.y + SOIL_LEVEL + height / 2, centerZ);
        box.updateMatrixWorld();
        return box;
      });
  }
}

/** Heller Untergrund für die gewählte Pflanzung, Kantenlänge 1. */
function createMarker(): Mesh {
  const marker = new Mesh(
    new BoxGeometry(1, 0.012, 1),
    new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }),
  );
  marker.visible = false;
  return marker;
}
