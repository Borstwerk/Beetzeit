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
import { noise } from './layout';
import { GOLDEN_ANGLE, combine, leaf } from './plants/geometryKit';

const RADIUS = 3.6;
const TUFTS = 1000;
/** Abstand der Grasbüschel vom Beet, halbe Breite und halbe Tiefe in Metern. */
const CLEARING = { x: 1.2, z: 0.82 };

/** Runde Wiese, die zum Rand hin im Hintergrund verschwindet. */
export class Meadow {
  readonly group = new Group();
  private readonly ground = new MeshStandardMaterial({
    roughness: 1,
    transparent: true,
    alphaMap: softEdge(),
  });
  private readonly grass = new MeshStandardMaterial({ roughness: 1 });

  constructor() {
    const disc = new Mesh(new CircleGeometry(RADIUS, 64).rotateX(-Math.PI / 2), this.ground);
    disc.receiveShadow = true;
    this.group.add(disc, this.createTufts());
  }

  setColor(color: Color): void {
    this.ground.color.copy(color);
    this.grass.color.copy(color).multiplyScalar(1.18);
  }

  private createTufts(): InstancedMesh {
    const blades = createTuft();
    const mesh = new InstancedMesh(blades, this.grass, TUFTS);
    const up = new Vector3(0, 1, 0);
    for (let i = 0; i < TUFTS; i++) {
      const distance = RADIUS * 0.88 * Math.sqrt((i + 0.5) / TUFTS);
      const position = new Vector3(
        Math.cos(i * GOLDEN_ANGLE) * distance + noise(i) * 0.1,
        0,
        Math.sin(i * GOLDEN_ANGLE) * distance + noise(i + 0.3) * 0.1,
      );
      const isUnderBed = Math.abs(position.x) < CLEARING.x && Math.abs(position.z) < CLEARING.z;
      const size = isUnderBed ? 0 : (0.6 + noise(i + 0.6) * 0.8) * (1.15 - distance / RADIUS);
      const rotation = new Quaternion().setFromAxisAngle(up, noise(i + 0.9) * 6);
      mesh.setMatrixAt(i, new Matrix4().compose(position, rotation, new Vector3(size, size, size)));
    }
    mesh.receiveShadow = true;
    return mesh;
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
