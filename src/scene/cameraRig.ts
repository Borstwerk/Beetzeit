import { MathUtils, PerspectiveCamera, type Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FIELD_OF_VIEW, frame, type Pose, type Shot } from './framing';

/** Größe der Zeichenfläche und was Bedienfelder an den Rändern davon verdecken, in Pixeln. */
export interface Viewport {
  readonly width: number;
  readonly height: number;
  readonly covered: Readonly<Record<'left' | 'right' | 'top' | 'bottom', number>>;
}

const TRANSITION_MS = 1100;

/** Kamera mit freier Drehung durch die Nutzerin und sanften Fahrten zwischen zwei Ausschnitten. */
export class CameraRig {
  readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 120);
  private readonly controls: OrbitControls;
  /** Der Film führt die Kamera. Bis zur nächsten Fahrt bleibt sie, wo er sie hinstellt. */
  private isHeld = false;
  private transition: { from: Vector3; fromTarget: Vector3; startedAt: number } | undefined;

  constructor(
    element: HTMLElement,
    private shot: Shot,
    onChange: () => void,
  ) {
    this.controls = new OrbitControls(this.camera, element);
    this.controls.enablePan = false;
    this.controls.minPolarAngle = MathUtils.degToRad(15);
    this.controls.maxPolarAngle = MathUtils.degToRad(86);
    this.controls.addEventListener('change', onChange);
    // Auf dem Handy soll senkrechtes Wischen weiter die Seite bewegen.
    element.style.touchAction = 'pan-y';
    this.jumpToShot();
  }

  /** Der Ausschnitt füllt die freie Fläche, das Bild läuft hinter den Bedienfeldern weiter. */
  resize({ width, height, covered }: Viewport): void {
    const freeWidth = Math.max(1, width - covered.left - covered.right);
    const freeHeight = Math.max(1, height - covered.top - covered.bottom);
    this.camera.setViewOffset(freeWidth, freeHeight, -covered.left, -covered.top, width, height);
    if (!this.isHeld && !this.transition) this.jumpToShot();
  }

  /** Stellt die Kamera frei auf, statt einen Ausschnitt zu zeigen. Von Hand drehen lässt sie sich dann nicht. */
  hold({ position, target }: Pose): void {
    this.isHeld = true;
    this.transition = undefined;
    this.release();
    this.camera.position.copy(position);
    this.controls.target.copy(target);
    this.fitDepthRange();
    this.controls.update();
  }

  /** Rückt mit, wenn sich alles im Bild verschiebt. So bleibt vor der Fahrt stehen, worauf der Blick liegt. */
  shiftBy(offset: Vector3): void {
    this.camera.position.add(offset);
    this.controls.target.add(offset);
  }

  moveTo(shot: Shot, now: number, animate: boolean): void {
    this.shot = shot;
    this.isHeld = false;
    if (!animate) {
      this.jumpToShot();
      return;
    }
    this.release();
    this.transition = {
      from: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
      startedAt: now,
    };
  }

  /** Führt eine laufende Fahrt fort. Gibt zurück, ob noch weitere Bilder nötig sind. */
  update(now: number): boolean {
    if (!this.transition) return false;
    const { from, fromTarget, startedAt } = this.transition;
    const progress = Math.min(1, (now - startedAt) / TRANSITION_MS);
    const eased = MathUtils.smootherstep(progress, 0, 1);
    const { position, target } = frame(this.shot, this.camera.aspect);
    this.camera.position.lerpVectors(from, position, eased);
    this.controls.target.lerpVectors(fromTarget, target, eased);
    this.fitDepthRange();
    this.controls.update();
    if (progress < 1) return true;
    this.transition = undefined;
    this.controls.enabled = true;
    this.limitDistance(position.distanceTo(target));
    return false;
  }

  dispose(): void {
    this.controls.dispose();
  }

  /** Löst die Kamera von der Maus und von den Grenzen, in denen sich das Beet drehen lässt. */
  private release(): void {
    this.controls.enabled = false;
    this.controls.minDistance = 0;
    this.controls.maxDistance = Infinity;
  }

  private jumpToShot(): void {
    this.transition = undefined;
    this.controls.enabled = true;
    const { position, target } = frame(this.shot, this.camera.aspect);
    this.camera.position.copy(position);
    this.controls.target.copy(target);
    this.limitDistance(position.distanceTo(target));
    this.fitDepthRange();
    this.controls.update();
  }

  private limitDistance(distance: number): void {
    this.controls.minDistance = distance * 0.35;
    this.controls.maxDistance = distance * 1.5;
  }

  /** Ein Topf und ein großer Garten brauchen verschiedene Tiefen, sonst flimmern ferne Flächen. */
  private fitDepthRange(): void {
    const distance = this.camera.position.distanceTo(this.controls.target);
    this.camera.near = distance * 0.02;
    this.camera.far = distance * 6;
    this.camera.updateProjectionMatrix();
  }
}
