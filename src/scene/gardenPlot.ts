import {
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  Vector3,
  type BufferGeometry,
} from 'three';
import { disposeTree } from './dispose';
import { noise } from './layout';
import { combine, leaf } from './plants/geometryKit';

/** So weit reicht der Rasen höchstens über die Beete hinaus, auf beiden Seiten zusammen. */
const LARGEST_MARGIN: PlotSize = { width: 1.5, depth: 1.3 };
/** Um einen einzelnen Topf genügt weniger, sonst wirkt er verloren. */
const SMALLEST_MARGIN = 0.9;
const CORNER = 0.22;
const TUFTS_PER_SQUARE_METRE = 34;
/** Näher am Rand wüchsen die Halme über die Kante. */
const EDGE = 0.1;

interface Layer {
  readonly thickness: number;
  /** Tiefere Schichten springen etwas zurück. */
  readonly inset: number;
  readonly color: string;
}

const TURF: Layer = { thickness: 0.05, inset: 0, color: '#ffffff' };
const EARTH: readonly Layer[] = [
  { thickness: 0.16, inset: 0.008, color: '#6b4a33' },
  { thickness: 0.14, inset: 0.015, color: '#4a3224' },
];

/** Dicke vom Rasen bis zur Unterseite, in Metern. */
export const PLOT_THICKNESS = [TURF, ...EARTH].reduce((sum, { thickness }) => sum + thickness, 0);

export interface PlotSize {
  readonly width: number;
  readonly depth: number;
}

/** Größe des Gartenstücks um Beete, die zusammen `width` mal `depth` Meter einnehmen. */
export function plotSize({ width, depth }: PlotSize): PlotSize {
  const around = (extent: number, largest: number): number =>
    extent + Math.min(largest, SMALLEST_MARGIN + extent * 0.35);
  return { width: around(width, LARGEST_MARGIN.width), depth: around(depth, LARGEST_MARGIN.depth) };
}

/** Ein ausgeschnittenes Stück Garten: oben Rasen, an den Schnittkanten die Erde. */
export class GardenPlot {
  readonly group = new Group();
  private readonly color = new Color();
  private turf = new MeshStandardMaterial();
  private grass = new MeshStandardMaterial();

  /** Schneidet das Stück neu zu. Wo `isCovered` zutrifft, wächst kein Gras. */
  fit(size: PlotSize, isCovered: (x: number, z: number) => boolean): void {
    disposeTree(this.group);
    this.group.clear();
    this.turf = new MeshStandardMaterial({ roughness: 1 });
    this.grass = new MeshStandardMaterial({ roughness: 1 });
    this.group.add(
      createSlab(size, TURF, 0, this.turf),
      ...createEarth(size),
      createGrass(size, this.grass, isCovered),
      createShadow(size),
    );
    this.setColor(this.color);
  }

  setColor(color: Color): void {
    this.color.copy(color);
    this.turf.color.copy(color).multiplyScalar(1.08);
    this.grass.color.copy(color).multiplyScalar(1.18);
  }
}

function createEarth(size: PlotSize): Mesh[] {
  let top = -TURF.thickness;
  return EARTH.map((layer) => {
    const slab = createSlab(size, layer, top, new MeshStandardMaterial({ color: layer.color, roughness: 1 }));
    top -= layer.thickness;
    return slab;
  });
}

/** Platte mit runden Ecken, deren Oberseite auf der Höhe `top` liegt. */
function createSlab(size: PlotSize, layer: Layer, top: number, material: MeshStandardMaterial): Mesh {
  const outline = roundedRectangle(size.width - 2 * layer.inset, size.depth - 2 * layer.inset);
  const geometry = new ExtrudeGeometry(outline, {
    depth: layer.thickness,
    bevelEnabled: false,
    curveSegments: 10,
  });
  const slab = new Mesh(geometry.rotateX(-Math.PI / 2), material);
  slab.position.y = top - layer.thickness;
  slab.receiveShadow = true;
  return slab;
}

function roundedRectangle(width: number, depth: number): Shape {
  const [x, y] = [width / 2 - CORNER, depth / 2 - CORNER];
  const quarter = Math.PI / 2;
  return new Shape()
    .absarc(x, y, CORNER, 0, quarter)
    .absarc(-x, y, CORNER, quarter, 2 * quarter)
    .absarc(-x, -y, CORNER, 2 * quarter, 3 * quarter)
    .absarc(x, -y, CORNER, 3 * quarter, 4 * quarter);
}

function createGrass(
  { width, depth }: PlotSize,
  material: MeshStandardMaterial,
  isCovered: (x: number, z: number) => boolean,
): InstancedMesh {
  const up = new Vector3(0, 1, 0);
  const places = Array.from({ length: Math.round(width * depth * TUFTS_PER_SQUARE_METRE) }, (_, i) => ({
    x: (noise(i) - 0.5) * (width - 2 * EDGE),
    z: (noise(i + 0.37) - 0.5) * (depth - 2 * EDGE),
    size: 0.5 + noise(i + 0.6) * 0.6,
    turn: noise(i + 0.9) * 2 * Math.PI,
  })).filter(({ x, z }) => !isCovered(x, z));
  const grass = new InstancedMesh(createTuft(), material, places.length);
  places.forEach(({ x, z, size, turn }, i) => {
    const rotation = new Quaternion().setFromAxisAngle(up, turn);
    grass.setMatrixAt(
      i,
      new Matrix4().compose(new Vector3(x, 0, z), rotation, new Vector3(size, size, size)),
    );
  });
  grass.receiveShadow = true;
  return grass;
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

/** Weicher Schatten unter der Platte, damit sie nicht schwebt. */
function createShadow({ width, depth }: PlotSize): Mesh {
  const shadow = new Mesh(
    new PlaneGeometry(width * 1.5, depth * 1.6).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false }),
  );
  shadow.position.set(0, -PLOT_THICKNESS - 0.01, 0.06);
  return shadow;
}

function softShadow(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  if (context) {
    // Nur der Schatten der Fläche landet im Bild, sie selbst liegt daneben. Safari kennt kein Weichzeichnen.
    context.shadowColor = 'rgb(18 32 24 / 0.42)';
    context.shadowBlur = 44;
    context.shadowOffsetX = canvas.width;
    context.fillRect(48 - canvas.width, 52, 160, 156);
  }
  return new CanvasTexture(canvas);
}
