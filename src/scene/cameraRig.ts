import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/** Bildausschnitt: was zu sehen sein soll und von wo. */
export interface Shot {
  readonly target: Vector3;
  readonly width: number;
  readonly height: number;
  /** Blickhöhe über der Waagerechten in Grad. */
  readonly elevation: number;
  /** Drehung aus der Südansicht in Grad. */
  readonly turn: number;
}

const TRANSITION_MS = 1100;
const FIELD_OF_VIEW = 30;

/** Kamera mit freier Drehung durch die Nutzerin und sanften Fahrten zwischen zwei Ausschnitten. */
export class CameraRig {
  readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 120);
  private readonly controls: OrbitControls;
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

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.jumpToShot();
  }

  moveTo(shot: Shot, now: number, animate: boolean): void {
    this.shot = shot;
    if (!animate) {
      this.jumpToShot();
      return;
    }
    this.controls.enabled = false;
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
    this.camera.position.lerpVectors(from, this.shotPosition(), eased);
    this.controls.target.lerpVectors(fromTarget, this.shot.target, eased);
    this.controls.update();
    if (progress < 1) return true;
    this.transition = undefined;
    this.controls.enabled = true;
    return false;
  }

  dispose(): void {
    this.controls.dispose();
  }

  private jumpToShot(): void {
    this.transition = undefined;
    this.controls.enabled = true;
    this.camera.position.copy(this.shotPosition());
    this.controls.target.copy(this.shot.target);
    const distance = this.camera.position.distanceTo(this.shot.target);
    this.controls.minDistance = distance * 0.35;
    this.controls.maxDistance = distance * 1.5;
    this.controls.update();
  }

  /** Abstand so wählen, dass der Ausschnitt in jedes Seitenverhältnis passt. */
  private shotPosition(): Vector3 {
    const { target, width, height, elevation, turn } = this.shot;
    const halfAngle = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2));
    const distance = Math.max(height / 2 / halfAngle, width / 2 / (halfAngle * this.camera.aspect));
    const polar = MathUtils.degToRad(90 - elevation);
    return new Vector3().setFromSphericalCoords(distance, polar, MathUtils.degToRad(turn)).add(target);
  }
}
