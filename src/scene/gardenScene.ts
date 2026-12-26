import {
  BoxGeometry,
  Color,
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
import type { BedGroup } from '../domain/bedGroup';
import { soilCells } from '../domain/bedShape';
import type { BedYear } from '../domain/bedYear';
import { dayOfYear } from '../domain/calendar';
import { plantById } from '../domain/catalog';
import { soilIssues } from '../domain/rotation';
import type { GardenLayout } from '../domain/site';
import type { Area, Bed, GardenDay, Planting } from '../domain/types';
import { arrange, arrangeOnSite, type Arrangement, type Place } from './arrangement';
import { BedStand } from './bedStand';
import { CameraRig, type Viewport } from './cameraRig';
import { coverHeight } from './covers/cover';
import { disposeTree } from './dispose';
import type { Shot } from './framing';
import { GardenPlot } from './gardenPlot';
import { GardenLife } from './life/gardenLife';
import { lifeAt } from './life/lifeAt';
import { Pace } from './life/pace';
import { CELL, distanceToCell, groundRect, soilLevel } from './layout';
import { seasonLook } from './seasonLook';
import { DUCKED_HEIGHT, gardenShot, siteShot, soilShot } from './shots';
import { SiteModel } from './site/siteModel';
import { SoilMemory } from './soilMemory';
import { DECK_HEIGHT, DECK_MARGIN, Terrace } from './terrace';

export type SceneView = 'garden' | 'soil';

/** Was unter dem Finger liegt. Ganze Beete nur, wenn der ganze Garten zu sehen ist. */
export type ScenePick =
  | { readonly kind: 'planting'; readonly id: string }
  | { readonly kind: 'bed'; readonly bedId: string }
  | { readonly kind: 'cell'; readonly bedId: string; readonly x: number; readonly y: number }
  | { readonly kind: 'nothing' };

export interface GardenSceneOptions {
  readonly container: HTMLElement;
  readonly latitude: number;
  readonly group: BedGroup;
  /** Das gewählte Beet, eines aus der Gruppe. */
  readonly current: BedYear;
  /** Wo alles steht. Fehlt, wenn nur die Gruppe zu sehen ist. */
  readonly layout: GardenLayout | undefined;
  readonly day: GardenDay;
  /** Uhrzeit nach dem Sonnenstand. */
  readonly hour: number;
  readonly onPick: (pick: ScenePick) => void;
}

const UNFOLD_MS = 1100;
/** Stützen ragen etwas über die Pflanzen hinaus. */
const SUPPORT_OVERHANG = 1.06;
/** Weiter als so viele Pixel bewegt: Die Kamera wurde gedreht, nichts angetippt. */
const CLICK_TOLERANCE = 6;
/** Auch ein flaches Beet lässt sich im ganzen Garten gut treffen. */
const LOWEST_HIT_BOX = 0.6;
/** So weit bleiben die Grasbüschel weg, in Metern. */
const GRASS_MARGIN = 0.2;
const FROST = new Color('#eef3f4');
/** So weiß wird der Rasen, wenn es schneit. */
const FROST_COVER = 0.55;

/**
 * Ein Beet, alle Töpfe oder der ganze Garten in 3D. Zeichnet nur, wenn sich etwas ändert, und schont so den Akku. Solange
 * Insekten oder Laub unterwegs sind, läuft das Bild langsam weiter, aber ohne die Schatten neu zu rechnen.
 */
export class GardenScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly sun = new DirectionalLight();
  private readonly sky = new HemisphereLight('#dcebf5', '#7a6a4c', 1.5);
  private readonly plot = new GardenPlot();
  private readonly life = new GardenLife();
  private readonly pace = new Pace();
  /** Alles, was mit dem Beet nach oben fährt. */
  private readonly raised = new Group();
  private readonly marker = createMarker();
  private readonly rig: CameraRig;
  private readonly resizeObserver: ResizeObserver;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  private readonly stands = new Map<Bed, BedStand>();
  private members: readonly BedYear[];
  private current: BedYear;
  private layout: GardenLayout | undefined;
  private day: GardenDay;
  private hour: number;
  private arrangement: Arrangement;
  private terrace: Terrace | undefined;
  private site: SiteModel | undefined;
  private soilMemory: SoilMemory;

  private frame = 0;
  /** Etwas anderes als Insekten und Laub hat sich geändert. */
  private isStale = false;
  private showsLife = false;
  private view: SceneView = 'garden';
  private unfolding: { from: number; to: number; startedAt: number } | undefined;
  private unfolded = 0;
  private sunDistance = 9;
  private pointerStart: Vector2 | undefined;

  /** Wirft einen Fehler, wenn der Browser kein WebGL kann. */
  constructor(private readonly options: GardenSceneOptions) {
    const { container, group, current, layout, day, hour } = options;
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    container.append(this.renderer.domElement);

    this.members = group.members;
    this.current = current;
    this.layout = layout;
    this.day = day;
    this.hour = hour;
    this.arrangement = this.arrangeBeds();
    this.soilMemory = new SoilMemory(current.bed, current.soilLayers);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.02;
    this.life.group.visible = false;
    this.scene.add(this.sky, this.sun, this.plot.group, this.raised, this.soilMemory.group, this.life.group);
    this.updateStands();

    this.rig = new CameraRig(this.renderer.domElement, this.shot(), this.requestRender);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.resizeObserver = new ResizeObserver(this.onResize);
    this.resizeObserver.observe(container);
    this.setDay(day);
  }

  /** Zeigt andere Beete, ein anderes Jahr oder einen geänderten Plan. Baut nur um, was sich ändert. */
  setBeds(group: BedGroup, current: BedYear, layout: GardenLayout | undefined): void {
    const previous = this.current;
    const previousShot = this.shot();
    const isOtherPlace = layout !== this.layout;
    const previousSpot = this.spotOf(current.bed);
    const known = new Set(this.stands.keys());
    this.members = group.members;
    this.current = current;
    this.layout = layout;
    this.updateStands(isOtherPlace);
    if (current.bed !== previous.bed || !haveSameSoil(previous, current)) this.rebuildSoil();

    const shot = this.shot();
    const isSameShot = JSON.stringify(shot) === JSON.stringify(previousShot);
    const isSamePlace = group.members.some(({ bed }) => known.has(bed));
    const spot = this.spotOf(current.bed);
    if (previousSpot && spot) this.rig.shiftBy(spot.sub(previousSpot));
    if (!isSameShot) this.rig.moveTo(shot, performance.now(), isSamePlace && !this.reducedMotion.matches);
    this.updateLife();
    this.requestRender();
  }

  setDay(day: GardenDay): void {
    this.day = day;
    for (const stand of this.stands.values()) stand.setDay(day);
    this.site?.setDay(dayOfYear(day));
    this.applySeason(day);
    this.updateLife();
    this.requestRender();
  }

  setHour(hour: number): void {
    if (hour === this.hour) return;
    this.hour = hour;
    this.applySeason(this.day);
    this.requestRender();
  }

  /** Zeigt oder verbirgt Insekten, fallendes Laub und Schnee. */
  setShowsLife(showsLife: boolean): void {
    this.showsLife = showsLife && !this.reducedMotion.matches;
    this.applySeason(this.day);
    this.updateLife();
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
    const issues = planting ? soilIssues(this.current.bed, planting, this.current.allPlantings) : [];
    this.soilMemory.select(planting, issues);
    this.mark(planting?.area);
  }

  /** Hellt eine Fläche im gewählten Beet auf. */
  mark(area: Area | undefined): void {
    const isShown = area !== undefined && !this.layout;
    this.marker.visible = isShown;
    if (isShown) {
      const { bed } = this.current;
      this.stands.get(bed)?.group.add(this.marker);
      const { centerX, centerZ, width, depth } = groundRect(bed, area);
      this.marker.position.set(centerX, soilLevel(bed) + 0.012, centerZ);
      this.marker.scale.set(width, 1, depth);
    }
    this.requestRender();
  }

  /** Stellt auf, was dazukommt, räumt weg, was fehlt, und lässt alles andere stehen. */
  private updateStands(isOtherPlace = false): void {
    const beds = this.members.map(({ bed }) => bed);
    const isSameSet = beds.length === this.stands.size && beds.every((bed) => this.stands.has(bed));
    for (const [bed, stand] of this.stands) {
      if (beds.includes(bed)) continue;
      this.marker.removeFromParent();
      this.raised.remove(stand.group);
      stand.dispose();
      this.stands.delete(bed);
    }
    for (const member of this.members) {
      const known = this.stands.get(member.bed);
      if (known) {
        known.setBedYear(member);
        continue;
      }
      const stand = new BedStand(member, this.day);
      this.stands.set(member.bed, stand);
      this.raised.add(stand.group);
    }
    if (!isSameSet || isOtherPlace) this.arrangeStands(this.arrangeBeds());
    this.terrace?.highlight(this.current.bed.id);
  }

  private arrangeBeds(): Arrangement {
    return this.layout ? arrangeOnSite(this.layout) : arrange(this.members.map(({ bed }) => bed));
  }

  private spotOf(bed: Bed): Vector3 | undefined {
    const place = this.arrangement.places.find((candidate) => candidate.bed === bed);
    return place && new Vector3(place.x, 0, place.z);
  }

  private arrangeStands(arrangement: Arrangement): void {
    this.arrangement = arrangement;
    this.rebuildSite();
    if (this.terrace) {
      this.raised.remove(this.terrace.group);
      this.terrace.dispose();
    }
    this.terrace = this.current.bed.kind === 'pot' && !this.layout ? new Terrace(arrangement) : undefined;
    if (this.terrace) this.raised.add(this.terrace.group);
    for (const place of arrangement.places) {
      this.stands
        .get(place.bed)
        ?.placeAt(place, this.terrace ? DECK_HEIGHT : (this.site?.groundUnder(place) ?? 0));
    }
    this.fitSurroundings(arrangement);
  }

  private rebuildSite(): void {
    if (this.site) {
      this.scene.remove(this.site.group);
      this.site.dispose();
    }
    this.site = this.layout && new SiteModel(this.layout, this.arrangement);
    if (!this.site) return;
    this.site.setDay(dayOfYear(this.day));
    this.scene.add(this.site.group);
  }

  private fitSurroundings({ places, width, depth, plot }: Arrangement): void {
    const isPaved = this.terrace !== undefined;
    const isOnDeck = (x: number, z: number): boolean => isPaved && isWithin(x, width) && isWithin(z, depth);
    const placeAt = (x: number, z: number, margin: number): Place | undefined =>
      places.find((place) => isNearSoil(place.bed, x - place.x, z - place.z, margin));
    this.plot.fit(
      plot,
      (x, z) =>
        isOnDeck(x, z) ||
        this.site?.isPaved(x, z) === true ||
        (!isPaved && placeAt(x, z, GRASS_MARGIN) !== undefined),
    );
    this.life.setGround({
      ...plot,
      heightAt: (x, z) => {
        const place = placeAt(x, z, 0);
        return (isOnDeck(x, z) ? DECK_HEIGHT : 0) + (place ? soilLevel(place.bed) : 0);
      },
    });
    this.fitSun(Math.hypot(width, depth) / 2, this.site?.height ?? 0);
  }

  /** Die Sonne deckt alles ab, was Schatten wirft. Weiter als nötig machte die Schatten unscharf. */
  private fitSun(reach: number, height: number): void {
    this.sunDistance = Math.max(9, reach + height + 1);
    const { camera } = this.sun.shadow;
    camera.left = -reach - 1.8;
    camera.right = reach + 1.8;
    camera.top = reach + Math.max(2.8, height);
    camera.bottom = -reach - 1.3;
    camera.near = 0.5;
    camera.far = 2 * this.sunDistance + 2;
    camera.updateProjectionMatrix();
    this.applySeason(this.day);
  }

  private rebuildSoil(): void {
    this.scene.remove(this.soilMemory.group);
    disposeTree(this.soilMemory.group);
    this.soilMemory = new SoilMemory(this.current.bed, this.current.soilLayers);
    this.scene.add(this.soilMemory.group);
    this.unfold(this.unfolded);
  }

  private shot(): Shot {
    if (this.layout) return siteShot(this.layout);
    const subject = {
      beds: this.arrangement,
      soilLevel: Math.max(...this.members.map(({ bed }) => soilLevel(bed))),
      plantHeight: Math.max(
        0,
        ...this.members.flatMap(({ plantings }) => plantings.map(usualHeight)),
        ...this.members.map(({ bed }) => coverHeight(bed) - soilLevel(bed)),
      ),
    };
    return this.view === 'garden' ? gardenShot(subject) : soilShot(subject, this.soilMemory.lift);
  }

  private applySeason(day: GardenDay): void {
    const look = seasonLook(dayOfYear(day), this.hour, this.options.latitude);
    this.sun.color.copy(look.sunColor);
    this.sun.intensity = look.sunIntensity;
    this.sky.intensity = look.skyIntensity;
    this.sun.position.copy(look.sunDirection).multiplyScalar(this.sunDistance);
    const { snow } = lifeAt(this.current.region, day);
    this.plot.setColor(look.lawn.lerp(FROST, this.showsLife ? snow * FROST_COVER : 0));
  }

  /** Im ganzen Garten wären Insekten kaum zu sehen, das Bild liefe trotzdem dauernd mit. */
  private get isLively(): boolean {
    return (
      this.showsLife && !this.layout && this.view === 'garden' && !this.unfolding && !this.pace.isTooSlow
    );
  }

  private updateLife(): void {
    if (!this.showsLife) return;
    const plants = [...this.stands.values()].map((stand) => stand.visiblePlants());
    this.life.setPlants({
      tops: plants.flatMap(({ tops }) => tops),
      blossoms: plants.flatMap(({ blossoms }) => blossoms),
    });
    this.life.setLiveliness(lifeAt(this.current.region, this.day));
  }

  private unfold(amount: number): void {
    this.unfolded = amount;
    this.raised.position.y = amount * this.soilMemory.lift;
    for (const stand of this.stands.values()) stand.setPlantScale(MathUtils.lerp(1, DUCKED_HEIGHT, amount));
    this.soilMemory.setAmount(amount);
  }

  private readonly requestRender = (): void => {
    this.isStale = true;
    this.requestFrame();
  };

  private requestFrame(): void {
    if (this.frame === 0) this.frame = requestAnimationFrame(this.render);
  }

  private readonly render = (now: number): void => {
    this.frame = 0;
    const { isLively } = this;
    if (isLively) this.pace.measure(now);
    if (!this.isStale && !this.pace.isDue(now)) {
      this.requestFrame();
      return;
    }
    this.pace.markDrawn(now);
    this.renderer.shadowMap.needsUpdate = this.isStale;
    this.isStale = false;
    const isMoving = this.rig.update(now);
    const isUnfolding = this.updateUnfolding(now);
    this.life.group.visible = isLively;
    if (isLively) this.life.update(now);
    this.site?.face(this.rig.camera);
    this.renderer.render(this.scene, this.rig.camera);
    if (isMoving || isUnfolding) this.requestRender();
    else if (isLively) this.requestFrame();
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
    this.rig.resize({
      width: clientWidth,
      height: clientHeight,
      covered: coveredEdges(this.options.container),
    });
    this.requestRender();
  };

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.pointerStart = new Vector2(event.clientX, event.clientY);
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    const moved = this.pointerStart?.distanceTo(new Vector2(event.clientX, event.clientY)) ?? Infinity;
    if (moved <= CLICK_TOLERANCE) this.options.onPick(this.pickAt(event));
  };

  private pickAt(event: PointerEvent): ScenePick {
    const bounds = this.renderer.domElement.getBoundingClientRect();
    const pointer = new Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    );
    const raycaster = new Raycaster();
    raycaster.setFromCamera(pointer, this.rig.camera);
    if (this.site) return this.bedUnder(raycaster, this.site);
    const [hit] = raycaster.intersectObjects(
      [...this.stands.values()].flatMap((stand) => stand.createHitBoxes()),
      false,
    );
    if (hit) return { kind: 'planting', id: hit.object.name };
    return this.view === 'garden' ? this.cellUnder(raycaster) : { kind: 'nothing' };
  }

  /** Schilder liegen vor allem anderen, darum zählen sie zuerst. */
  private bedUnder(raycaster: Raycaster, site: SiteModel): ScenePick {
    const boxes = this.arrangement.places.map(({ bed, x, z }) => {
      const height = Math.max(LOWEST_HIT_BOX, soilLevel(bed));
      const box = new Mesh(new BoxGeometry(bed.cols * CELL, height, bed.rows * CELL));
      box.name = bed.id;
      box.position.set(x, height / 2, z);
      box.updateMatrixWorld();
      return box;
    });
    const [hit] = [
      ...raycaster.intersectObjects([...site.signObjects], false),
      ...raycaster.intersectObjects(boxes, false),
    ];
    return hit ? { kind: 'bed', bedId: hit.object.name } : { kind: 'nothing' };
  }

  /** Das vorderste Feld, falls der Blick mehrere Töpfe streift. */
  private cellUnder({ ray }: Raycaster): ScenePick {
    const [nearest] = [...this.stands.values()]
      .flatMap((stand) => {
        const hit = stand.cellUnder(ray);
        return hit ? [{ ...hit, bedId: stand.bed.id }] : [];
      })
      .sort((a, b) => a.distance - b.distance);
    if (!nearest) return { kind: 'nothing' };
    const { bedId, x, y } = nearest;
    return { kind: 'cell', bedId, x, y };
  }
}

/** Wie viel die Bedienfelder verdecken, steht im CSS als Innenabstand der Bühne. */
function coveredEdges(container: HTMLElement): Viewport['covered'] {
  const style = getComputedStyle(container);
  return {
    left: Number.parseFloat(style.paddingLeft),
    right: Number.parseFloat(style.paddingRight),
    top: Number.parseFloat(style.paddingTop),
    bottom: Number.parseFloat(style.paddingBottom),
  };
}

/** Höhe im ausgewachsenen Zustand, samt Stütze. */
function usualHeight({ plantId }: Planting): number {
  return (plantById(plantId).growth.heightCm / 100) * SUPPORT_OVERHANG;
}

/** Liegt die Stelle auf dem Holzboden, der über die Töpfe hinausreicht? */
function isWithin(position: number, extent: number): boolean {
  return Math.abs(position) < extent / 2 + DECK_MARGIN + GRASS_MARGIN;
}

function isNearSoil(bed: Bed, x: number, z: number, margin: number): boolean {
  return soilCells(bed).some(
    (cell) => distanceToCell(cell, x / CELL + bed.cols / 2, z / CELL + bed.rows / 2) * CELL <= margin,
  );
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
