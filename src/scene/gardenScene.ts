import { Color, MathUtils, NeutralToneMapping, PCFShadowMap, Scene, Vector2, WebGLRenderer } from 'three';
import type { BedYear } from '../domain/bedYear';
import { dayOfYear } from '../domain/calendar';
import { soilIssues } from '../domain/rotation';
import type { Area, GardenDay, Planting } from '../domain/types';
import { BedStands, type SceneBeds } from './bedStands';
import { CameraRig, type Viewport } from './cameraRig';
import { Daylight } from './daylight';
import { disposeTree } from './dispose';
import { DrawingQueue } from './drawingQueue';
import { filmPose } from './filmCamera';
import { FilmSharpness } from './filmSharpness';
import type { Shot } from './framing';
import { GardenPlot } from './gardenPlot';
import { GardenLife } from './life/gardenLife';
import { lifeAt } from './life/lifeAt';
import { Pace } from './life/pace';
import { connectTaps, pick, rayThrough, type ScenePick } from './picking';
import { filmLook, seasonLook } from './seasonLook';
import { DUCKED_HEIGHT, gardenShot, siteShot, soilShot } from './shots';
import { SoilMemory, haveSameSoil } from './soilMemory';
import { Unfolding } from './unfolding';

type SceneView = 'garden' | 'soil';

interface GardenSceneOptions {
  readonly container: HTMLElement;
  readonly latitude: number;
  readonly beds: SceneBeds;
  readonly day: GardenDay;
  /** Uhrzeit nach dem Sonnenstand. */
  readonly hour: number;
  readonly onPick: (pick: ScenePick) => void;
}

/** Wo der Film gerade ist, von 0 bis 1, und mit welcher Pflanze er begonnen hat. */
export interface FilmShot {
  readonly progress: number;
  readonly opening: Planting;
}

const FROST = new Color('#eef3f4');
/** So weiß wird der Rasen, wenn es schneit. Neben einem verschneiten Dach fiele Gras auf, das noch durchscheint. */
const FROST_COVER = { bed: 0.55, wholeGarden: 0.85 } as const;

/**
 * Ein Beet, alle Töpfe oder der ganze Garten in 3D. Zeichnet nur, wenn sich etwas ändert, und schont so den Akku. Solange
 * Insekten oder Laub unterwegs sind, läuft das Bild langsam weiter, aber ohne die Schatten neu zu rechnen.
 */
export class GardenScene {
  private readonly renderer = createRenderer();
  /** three.js zeichnet nur noch mit WebGL 2, auch wenn seine Typen das offenlassen. */
  private readonly queue = new DrawingQueue(this.renderer.getContext() as WebGL2RenderingContext);
  private readonly scene = new Scene();
  private readonly daylight = new Daylight();
  private readonly plot = new GardenPlot();
  private readonly life = new GardenLife();
  private readonly pace = new Pace();
  private readonly stands: BedStands;
  private readonly rig: CameraRig;
  private readonly unfolding = new Unfolding();
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  private beds: SceneBeds;
  private day: GardenDay;
  private hour: number;
  private soilMemory: SoilMemory;
  private view: SceneView = 'garden';
  private showsLife = false;
  private film: FilmShot | undefined;
  /** Nur solange ein Film läuft. */
  private sharpness: FilmSharpness | undefined;

  private frame = 0;
  /** Etwas anderes als Insekten und Laub hat sich geändert. */
  private isStale = false;

  /** Wirft einen Fehler, wenn der Browser kein WebGL kann. */
  constructor(private readonly options: GardenSceneOptions) {
    const { container, beds, day, hour } = options;
    const canvas = this.renderer.domElement;
    container.append(canvas);
    this.beds = beds;
    this.day = day;
    this.hour = hour;
    this.stands = new BedStands(beds, day);
    this.soilMemory = createSoilMemory(beds.current);
    this.life.group.visible = false;
    this.scene.add(...this.daylight.lights, this.plot.group, this.stands.raised);
    this.scene.add(this.soilMemory.group, this.life.group, this.stands.grounded);
    this.fitSurroundings();

    this.rig = new CameraRig(canvas, this.shot(), this.requestRender);
    connectTaps(canvas, (event) => {
      const canPickCells = this.view === 'garden';
      options.onPick(pick(rayThrough(event, canvas, this.rig.camera), this.stands, canPickCells));
    });
    // Erst im nächsten Bild: Wer mitten in der Messung etwas ändert, bekommt von Safari einen Fehler gemeldet.
    new ResizeObserver(() => requestAnimationFrame(this.onResize)).observe(container);
    this.setDay(day);
  }

  /** Zeigt andere Beete, ein anderes Jahr oder einen geänderten Plan. Baut nur um, was sich ändert. */
  setBeds(beds: SceneBeds): void {
    const { current, group } = beds;
    const previous = this.beds.current;
    const previousShot = this.shot();
    const previousSpot = this.stands.spotOf(current.bed);
    const isSamePlace = group.members.some(({ bed }) => this.stands.has(bed));
    this.beds = beds;
    if (this.stands.show(beds)) this.fitSurroundings();
    if (current.bed !== previous.bed || !haveSameSoil(previous, current)) this.rebuildSoil();

    const spot = this.stands.spotOf(current.bed);
    if (previousSpot && spot) this.rig.shiftBy(spot.sub(previousSpot));
    const shot = this.shot();
    if (JSON.stringify(shot) !== JSON.stringify(previousShot)) {
      this.rig.moveTo(shot, performance.now(), isSamePlace && !this.reducedMotion.matches);
    }
    this.updateLife();
    this.requestRender();
  }

  setDay(day: GardenDay): void {
    this.day = day;
    this.stands.setDay(day);
    this.applySeason();
    this.updateLife();
    this.requestRender();
  }

  setHour(hour: number): void {
    if (hour === this.hour) return;
    this.hour = hour;
    this.applySeason();
    this.requestRender();
  }

  /** Zeigt oder verbirgt Insekten, fallendes Laub und Schnee. */
  setShowsLife(showsLife: boolean): void {
    this.showsLife = showsLife && !this.reducedMotion.matches;
    this.applySeason();
    this.updateLife();
    this.requestRender();
  }

  setView(view: SceneView): void {
    if (view === this.view) return;
    this.view = view;
    const animate = !this.reducedMotion.matches;
    const now = performance.now();
    this.rig.moveTo(this.shot(), now, animate);
    const amount = view === 'soil' ? 1 : 0;
    if (animate) {
      this.unfolding.moveTo(amount, now);
    } else {
      this.unfolding.jumpTo(amount);
      this.applyUnfolding();
    }
    this.requestRender();
  }

  /** Solange ein Film läuft, bestimmt er Kamera und Licht. Danach fährt der Blick zurück auf das ganze Beet. */
  setFilm(film: FilmShot | undefined): void {
    if (film === this.film) return;
    this.film = film;
    if (film) this.holdCamera(film);
    else this.rig.moveTo(this.shot(), performance.now(), !this.reducedMotion.matches);
    this.adjustSharpness(film);
    this.applySeason();
    this.requestRender();
  }

  /** Das Schlussbild steht still und darf deshalb wieder ganz scharf sein. */
  private adjustSharpness(film: FilmShot | undefined): void {
    // Ruhige Bilder dürfen so lange brauchen, wie sie wollen.
    if (film && film.progress < 1 && !this.reducedMotion.matches) {
      this.sharpness ??= new FilmSharpness();
    } else if (this.sharpness) {
      this.sharpness = undefined;
      this.renderer.setPixelRatio(fullPixelRatio());
    }
  }

  /** Hebt eine Pflanzung hervor und zeigt, was der Boden an ihrer Stelle noch weiß. */
  select(planting: Planting | undefined): void {
    const { bed, allPlantings } = this.beds.current;
    this.soilMemory.select(planting, planting ? soilIssues(bed, planting, allPlantings) : []);
    this.mark(planting?.area);
  }

  /** Hellt eine Fläche im gewählten Beet auf. */
  mark(area: Area | undefined): void {
    this.stands.mark(area);
    this.requestRender();
  }

  /** Das Bild, wie es gerade zu sehen ist, ohne die Ränder hinter den Bedienfeldern. */
  takePicture(): HTMLCanvasElement {
    const canvas = this.renderer.domElement;
    const { left, right, top, bottom } = coveredEdges(this.options.container);
    const scale = this.renderer.getPixelRatio();
    const picture = document.createElement('canvas');
    picture.width = canvas.width - Math.round((left + right) * scale);
    picture.height = canvas.height - Math.round((top + bottom) * scale);
    // Der Browser verwirft das Gezeichnete bald wieder. Deshalb direkt vor dem Kopieren noch einmal zeichnen.
    this.renderer.render(this.scene, this.rig.camera);
    picture.getContext('2d')?.drawImage(canvas, -Math.round(left * scale), -Math.round(top * scale));
    return picture;
  }

  /** Passt Rasen, Boden und Licht an das an, was darauf steht. */
  private fitSurroundings(): void {
    const { stands } = this;
    const { width, depth, plot } = stands.arrangement;
    this.plot.fit(plot, (x, z) => stands.coversLawn(x, z));
    this.life.setGround(stands.ground);
    this.daylight.fit(Math.hypot(width, depth) / 2, stands.site?.height ?? 0);
    this.applySeason();
  }

  private rebuildSoil(): void {
    this.scene.remove(this.soilMemory.group);
    disposeTree(this.soilMemory.group);
    this.soilMemory = createSoilMemory(this.beds.current);
    this.scene.add(this.soilMemory.group);
    this.applyUnfolding();
  }

  private shot(): Shot {
    if (this.beds.layout) return siteShot(this.beds.layout);
    const { subject } = this.stands;
    return this.view === 'garden' ? gardenShot(subject) : soilShot(subject, this.soilMemory.lift);
  }

  private holdCamera({ progress, opening }: FilmShot): void {
    const { stands, rig } = this;
    // Wer wenig Bewegung möchte, sieht das Jahr von einer festen Stelle aus.
    const along = this.reducedMotion.matches ? 1 : progress;
    rig.hold(filmPose(along, stands.subject, stands.centerOf(opening), rig.camera.aspect));
  }

  private applySeason(): void {
    const day = dayOfYear(this.day);
    const { latitude } = this.options;
    const look = this.film
      ? filmLook(day, this.film.progress, latitude)
      : seasonLook(day, this.hour, latitude);
    this.daylight.show(look);
    const snow = this.showsLife ? lifeAt(this.beds.current.region, this.day).snow : 0;
    const { site } = this.stands;
    this.plot.setColor(look.lawn.lerp(FROST, snow * (site ? FROST_COVER.wholeGarden : FROST_COVER.bed)));
    site?.setSnow(snow);
  }

  private get isLively(): boolean {
    const isStillGarden = this.view === 'garden' && !this.unfolding.isMoving;
    // Am Ende des Films gehört die Rechenzeit der Schlusskarte, sonst stockt sie auf langsamen Rechnern.
    const isFinale = this.film?.progress === 1;
    return this.showsLife && isStillGarden && !isFinale && !this.pace.isTooSlow;
  }

  private updateLife(): void {
    if (!this.showsLife) return;
    this.life.setPlants(this.stands.visiblePlants());
    this.life.setLiveliness(lifeAt(this.beds.current.region, this.day));
  }

  private applyUnfolding(): void {
    const { amount } = this.unfolding;
    this.stands.raised.position.y = amount * this.soilMemory.lift;
    this.stands.setPlantScale(MathUtils.lerp(1, DUCKED_HEIGHT, amount));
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
    if (this.queue.isBusy(now)) {
      this.requestFrame();
      return;
    }
    const { isLively } = this;
    if (isLively) this.pace.measure(now);
    if (!this.isStale && !this.pace.isDue(now)) {
      this.requestFrame();
      return;
    }
    this.pace.markDrawn(now);
    if (this.sharpness?.measure(now)) {
      this.renderer.setPixelRatio(fullPixelRatio() * this.sharpness.share);
      // Wo schon der Film so mühsam läuft, sollen danach keine Bienen weiterfliegen.
      if (this.sharpness.isAtLowest) this.pace.isTooSlow = true;
    }
    this.renderer.shadowMap.needsUpdate = this.isStale;
    this.isStale = false;
    const isCameraMoving = this.rig.update(now);
    const isUnfolding = this.updateUnfolding(now);
    this.life.group.visible = isLively;
    if (isLively) this.life.update(now);
    this.stands.site?.face(this.rig.camera);
    this.renderer.render(this.scene, this.rig.camera);
    this.queue.markDrawn(now);
    if (isCameraMoving || isUnfolding) this.requestRender();
    else if (isLively) this.requestFrame();
  };

  private updateUnfolding(now: number): boolean {
    if (!this.unfolding.isMoving) return false;
    const goesOn = this.unfolding.update(now);
    this.applyUnfolding();
    return goesOn;
  }

  private readonly onResize = (): void => {
    const { container } = this.options;
    const { clientWidth: width, clientHeight: height } = container;
    if (width === 0 || height === 0) return;
    // Ändern sich nur die Ränder, bleibt die Zeichenfläche stehen. Sie neu anzulegen ließe das Bild flackern.
    const size = this.renderer.getSize(new Vector2());
    if (size.x !== width || size.y !== height) this.renderer.setSize(width, height);
    this.rig.resize({ width, height, covered: coveredEdges(container) });
    if (this.film) this.holdCamera(this.film);
    this.requestRender();
  };
}

function createRenderer(): WebGLRenderer {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(fullPixelRatio());
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  return renderer;
}

/** Mehr als doppelt so fein sieht niemand, es kostet aber Strom. */
function fullPixelRatio(): number {
  return Math.min(window.devicePixelRatio, 2);
}

function createSoilMemory({ bed, soilLayers }: BedYear): SoilMemory {
  return new SoilMemory(bed, soilLayers);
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
