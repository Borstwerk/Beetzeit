import { DirectionalLight, HemisphereLight, type Object3D } from 'three';
import type { SeasonLook } from './seasonLook';

const SHADOW_MAP_SIZE = 2048;
const SHORTEST_DISTANCE = 9;

/** Sonne mit Schatten und dazu das Licht des Himmels. */
export class Daylight {
  private readonly sun = new DirectionalLight();
  private readonly sky = new HemisphereLight('#dcebf5', '#7a6a4c', 1.5);
  private distance = SHORTEST_DISTANCE;

  constructor() {
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
    this.sun.shadow.normalBias = 0.02;
  }

  get lights(): readonly Object3D[] {
    return [this.sky, this.sun];
  }

  /** Die Sonne deckt alles ab, was Schatten wirft. Weiter als nötig machte die Schatten unscharf. */
  fit(reach: number, height: number): void {
    this.distance = Math.max(SHORTEST_DISTANCE, reach + height + 1);
    const { camera } = this.sun.shadow;
    camera.left = -reach - 1.8;
    camera.right = reach + 1.8;
    camera.top = reach + Math.max(2.8, height);
    camera.bottom = -reach - 1.3;
    camera.near = 0.5;
    camera.far = 2 * this.distance + 2;
    camera.updateProjectionMatrix();
  }

  show({ sunColor, sunIntensity, skyIntensity, sunDirection }: SeasonLook): void {
    this.sun.color.copy(sunColor);
    this.sun.intensity = sunIntensity;
    this.sun.position.copy(sunDirection).multiplyScalar(this.distance);
    this.sky.intensity = skyIntensity;
  }
}
