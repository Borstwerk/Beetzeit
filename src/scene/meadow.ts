import {
  CanvasTexture,
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { soilCells } from '../domain/bedShape';
import type { Bed } from '../domain/types';
import { CELL, distanceToCell, noise } from './layout';
import { GOLDEN_ANGLE, combine, leaf } from './plants/geometryKit';

/** Radius um ein kleines Beet. Bei großen Beeten wächst die Wiese mit. */
const RADIUS = 3.6;
const TUFTS = 1000;
/** So weit bleiben die Grasbüschel vom Beet weg, in Metern. */
const MARGIN = 0.2;

/** Runde Wiese, die zum Rand hin im Hintergrund verschwindet. */
export class Meadow {
  readonly group = new Group();
  private readonly ground = new MeshStandardMaterial({
    roughness: 1,
    transparent: true,
    alphaMap: softEdge(),
  });
  private readonly grass = new MeshStandardMaterial({ roughness: 1 });

  private readonly disc = new Mesh(new CircleGeometry(1, 64).rotateX(-Math.PI / 2), this.ground);
  private readonly tufts = new InstancedMesh(createTuft(), this.grass, TUFTS);

  constructor() {
    this.disc.receiveShadow = true;
    this.tufts.receiveShadow = true;
    this.tufts.frustumCulled = false;
    this.group.add(this.disc, this.tufts);
  }

  /** Legt die Wiese um ein Beet. Auch in Aussparungen wächst Gras. */
  surround(bed: Bed): void {
    const radius = Math.max(RADIUS, (Math.hypot(bed.cols, bed.rows) * CELL) / 2 + 2.4);
    this.disc.scale.set(radius, 1, radius);
    this.placeTufts(radius, bed);
  }

  setColor(color: Color): void {
    this.ground.color.copy(color);
    this.grass.color.copy(color).multiplyScalar(1.18);
  }

  private placeTufts(radius: number, bed: Bed): void {
    const cells = soilCells(bed);
    const isNearBed = (x: number, z: number): boolean =>
      cells.some(
        (cell) => distanceToCell(cell, x / CELL + bed.cols / 2, z / CELL + bed.rows / 2) * CELL < MARGIN,
      );
    const up = new Vector3(0, 1, 0);
    for (let i = 0; i < TUFTS; i++) {
      const distance = radius * 0.88 * Math.sqrt((i + 0.5) / TUFTS);
      const position = new Vector3(
        Math.cos(i * GOLDEN_ANGLE) * distance + noise(i) * 0.1,
        0,
        Math.sin(i * GOLDEN_ANGLE) * distance + noise(i + 0.3) * 0.1,
      );
      const size = isNearBed(position.x, position.z)
        ? 0
        : (0.6 + noise(i + 0.6) * 0.8) * (1.15 - distance / radius);
      const rotation = new Quaternion().setFromAxisAngle(up, noise(i + 0.9) * 6);
      this.tufts.setMatrixAt(i, new Matrix4().compose(position, rotation, new Vector3(size, size, size)));
    }
    this.tufts.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Halme mit Vorder- und Rückseite, deren Normalen nach oben zeigen. So fängt das Gras dasselbe Licht
 * wie der Boden und wirkt nicht wie dunkle Striche.
 */
function createTuft(): BufferGeometry {
  const front = combine(
    [0, 1, 2].map((i) =>
      leaf({ length: 0.075, width: 0.012, droop: 0.3 }, '#ffffff', { turn: i * 2.2, lift: 1.05 }),
    ),
  );
  const count = front.getAttribute('position').count;
  front.setIndex([
    ...Array.from({ length: count }, (_, i) => i),
    ...Array.from({ length: count }, (_, i) => count - 1 - i),
  ]);
  const normals = front.getAttribute('normal');
  for (let i = 0; i < count; i++) normals.setXYZ(i, 0, 1, 0);
  return front;
}

function softEdge(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(128, 128, 60, 128, 128, 128);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(1, '#000');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
  }
  return new CanvasTexture(canvas);
}
