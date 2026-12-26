import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Bausteine für Pflanzenmodelle. Alle Maße in Metern, y zeigt nach oben. */

const UP = new Vector3(0, 1, 0);
/** Goldener Winkel: So verteilen echte Pflanzen ihre Blätter um den Stängel. */
export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export interface LeafShape {
  readonly length: number;
  readonly width: number;
  /** Wie stark die Spitze nach unten hängt, als Anteil der Länge. */
  readonly droop?: number;
  /** Wo das Blatt am breitesten ist, 0 = Ansatz, 1 = Spitze. */
  readonly widestAt?: number;
}

export interface Placement {
  readonly at?: Vector3;
  /** Drehung um die Hochachse. */
  readonly turn?: number;
  /** Neigung aus der Waagerechten nach oben, im Bogenmaß. */
  readonly lift?: number;
}

/** Ein gewölbtes Blatt, das vom Ursprung aus entlang +x wächst. */
export function leaf(shape: LeafShape, color: string, placement: Placement = {}): BufferGeometry {
  const { length, width, droop = 0.25, widestAt = 0.45 } = shape;
  const steps = [0, widestAt * 0.55, widestAt, (1 + widestAt) / 2, 1];
  const halfWidths = [0.06, 0.4, 0.5, 0.33, 0].map((factor) => factor * width);

  const rib = steps.map((t) => new Vector3(t * length, -droop * length * t * t, 0));
  const triangles: Vector3[] = [];
  for (let i = 0; i < steps.length - 1; i++) {
    const [start, end] = [rib[i], rib[i + 1]];
    const [startWidth = 0, endWidth = 0] = [halfWidths[i], halfWidths[i + 1]];
    if (!start || !end) continue;
    for (const side of [-1, 1]) {
      const outerStart = edgePoint(start, startWidth, side);
      const outerEnd = edgePoint(end, endWidth, side);
      triangles.push(start, outerStart, end);
      if (endWidth > 0) triangles.push(end, outerStart, outerEnd);
    }
  }
  const geometry = new BufferGeometry().setFromPoints(triangles);
  return place(paint(geometry, color, 0.09), placement);
}

/** Blattrand: etwas höher als die Mittelrippe, damit das Licht die Faltung zeigt. */
function edgePoint(rib: Vector3, halfWidth: number, side: number): Vector3 {
  return new Vector3(rib.x, rib.y + halfWidth * 0.35, side * halfWidth);
}

export function stem(from: Vector3, to: Vector3, radius: number, color: string): BufferGeometry {
  const direction = to.clone().sub(from);
  const geometry = new CylinderGeometry(radius * 0.7, radius, direction.length(), 5, 1, true);
  const rotation = new Quaternion().setFromUnitVectors(UP, direction.clone().normalize());
  const middle = from.clone().add(to).multiplyScalar(0.5);
  geometry.applyMatrix4(new Matrix4().compose(middle, rotation, new Vector3(1, 1, 1)));
  return paint(geometry, color);
}

export function ball(radius: number, color: string, stretch = 1, detail = 1): BufferGeometry {
  const geometry = new IcosahedronGeometry(radius, detail);
  geometry.scale(1, stretch, 1);
  return paint(geometry, color);
}

/** Einfache Blüte: Blütenblätter um eine Mitte. */
export function blossom(radius: number, petalColor: string, centerColor: string, petals = 9): BufferGeometry {
  const parts = Array.from({ length: petals }, (_, i) =>
    leaf({ length: radius, width: radius * 0.6, droop: 0.05, widestAt: 0.6 }, petalColor, {
      turn: (i / petals) * Math.PI * 2,
      lift: 0.18,
    }),
  );
  const center = ball(radius * 0.32, centerColor, 0.6, 0);
  center.translate(0, radius * 0.08, 0);
  return combine([...parts, center]);
}

export function place(geometry: BufferGeometry, placement: Placement): BufferGeometry {
  if (placement.lift) geometry.rotateZ(placement.lift);
  if (placement.turn) geometry.rotateY(placement.turn);
  if (placement.at) geometry.translate(placement.at.x, placement.at.y, placement.at.z);
  return geometry;
}

/** Fasst Teile zu einem Netz zusammen, damit eine Pflanze nur einen Zeichenaufruf braucht. */
export function combine(parts: readonly BufferGeometry[]): BufferGeometry {
  const unified = parts.map((part) => {
    const flat = part.index ? part.toNonIndexed() : part;
    flat.deleteAttribute('uv');
    flat.computeVertexNormals();
    return flat;
  });
  const merged = mergeGeometries(unified);
  for (const part of [...parts, ...unified]) part.dispose();
  return merged;
}

/**
 * Blätter mit Vorder- und Rückseite, deren Normalen nach oben zeigen. So fangen sie dasselbe Licht wie der
 * Boden darunter und wirken nicht wie dunkle Striche.
 */
export function litFromAbove(leaves: BufferGeometry): BufferGeometry {
  const { count } = leaves.getAttribute('position');
  leaves.setIndex([
    ...Array.from({ length: count }, (_, i) => i),
    ...Array.from({ length: count }, (_, i) => count - 1 - i),
  ]);
  const normals = leaves.getAttribute('normal');
  for (let i = 0; i < count; i++) normals.setXYZ(i, 0, 1, 0);
  return leaves;
}

/** Punkt auf einem Kreis um die Hochachse. */
export function around(angle: number, radius: number, height: number): Vector3 {
  return new Vector3(Math.cos(angle) * radius, height, -Math.sin(angle) * radius);
}

/** Färbt alle Eckpunkte. `variation` hellt jedes Dreieck leicht unterschiedlich auf. */
function paint(geometry: BufferGeometry, color: string, variation = 0): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const count = flat.getAttribute('position').count;
  const values = new Float32Array(count * 3);
  const base = new Color(color);
  for (let i = 0; i < count; i++) {
    const shade = 1 + variation * Math.sin(Math.floor(i / 3) * 2.4);
    values.set([base.r * shade, base.g * shade, base.b * shade], i * 3);
  }
  flat.setAttribute('color', new BufferAttribute(values, 3));
  return flat;
}
