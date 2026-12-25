import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
} from 'three';
import { dayOf } from '../../domain/calendar';
import { COVER_HELPS_UNTIL } from '../../domain/cover';
import type { Bed, DayOfYear } from '../../domain/types';
import { soilLevel } from '../layout';
import type { Cover } from './cover';
import { halfSize, seeThrough } from './parts';

const FIRST_DAY = dayOf(1, 3);
const LOWEST = 0.34;
const HIGHEST = 1.2;
const AIR_ABOVE_PLANTS = 0.12;
const HOOP_DISTANCE = 0.6;
const HOOP_THICKNESS = 0.008;
/** So tief hängt der Stoff zwischen zwei Bögen durch, als Anteil der Höhe. */
const SAG = 0.07;
const STEPS_AROUND = 18;
const STEPS_PER_HOOP = 6;

/** Leichter Stoff über Bögen. Er wächst mit den Pflanzen und verschwindet, sobald es warm ist. */
export class FleeceTunnel implements Cover {
  readonly object = new Group();

  constructor(bed: Bed) {
    const size = halfSize(bed);
    const isWide = size.x >= size.z;
    const [long, short] = isWide ? [size.x, size.z] : [size.z, size.x];
    const spans = Math.max(1, Math.round((2 * long) / HOOP_DISTANCE));
    // Die Höhe beträgt hier 1, `update` staucht sie auf das richtige Maß.
    const hoops = new MeshStandardMaterial({ color: '#cfd6cf', roughness: 0.6 });
    const cloth = new Mesh(createCloth(long, short, spans), seeThrough('#ffffff', 0.4, 1));
    this.object.add(cloth);
    for (let i = 0; i <= spans; i++) {
      this.object.add(createHoop(-long + (2 * long * i) / spans, short, hoops));
    }
    this.object.rotation.y = isWide ? 0 : Math.PI / 2;
    this.object.position.y = soilLevel(bed);
  }

  readonly update = (day: DayOfYear, tallest: number): void => {
    this.object.visible = day >= FIRST_DAY && day <= COVER_HELPS_UNTIL;
    this.object.scale.y = Math.min(HIGHEST, Math.max(LOWEST, tallest + AIR_ABOVE_PLANTS));
  };
}

function createHoop(x: number, radius: number, material: MeshStandardMaterial): Mesh {
  const points = Array.from({ length: 13 }, (_, i) => {
    const angle = (i / 12) * Math.PI;
    return new Vector3(x, Math.sin(angle), Math.cos(angle) * radius);
  });
  return new Mesh(new TubeGeometry(new CatmullRomCurve3(points), 24, HOOP_THICKNESS, 5), material);
}

/** Halbrunder Tunnel, an beiden Enden geschlossen. */
function createCloth(long: number, radius: number, spans: number): BufferGeometry {
  const steps = spans * STEPS_PER_HOOP;
  const point = (along: number, around: number): number[] => {
    const angle = (around / STEPS_AROUND) * Math.PI;
    const sag = 1 - SAG * Math.sin(((along % STEPS_PER_HOOP) / STEPS_PER_HOOP) * Math.PI);
    return [-long + (2 * long * along) / steps, Math.sin(angle) * sag, Math.cos(angle) * radius];
  };
  const triangles: number[] = [];
  for (let around = 0; around < STEPS_AROUND; around++) {
    for (let along = 0; along < steps; along++) {
      const [a, b] = [point(along, around), point(along + 1, around)];
      const [c, d] = [point(along + 1, around + 1), point(along, around + 1)];
      triangles.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    for (const end of [0, steps]) {
      const middle = [end === 0 ? -long : long, 0, 0];
      triangles.push(...middle, ...point(end, around), ...point(end, around + 1));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(triangles, 3));
  geometry.computeVertexNormals();
  return geometry;
}
