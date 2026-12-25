import {
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from 'three';
import type { Bed } from '../../domain/types';
import { CELL } from '../layout';

export type Point = readonly [x: number, y: number, z: number];

/** Halbe Breite und halbe Länge des Beets in Metern. */
export function halfSize({ cols, rows }: Bed): { readonly x: number; readonly z: number } {
  return { x: (cols * CELL) / 2, z: (rows * CELL) / 2 };
}

/** Gerade Leiste zwischen zwei Punkten. */
export function bar(from: Point, to: Point, thickness: number, material: MeshStandardMaterial): Mesh {
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const mesh = new Mesh(new BoxGeometry(thickness, thickness, start.distanceTo(end)), material);
  mesh.position.copy(start).lerp(end, 0.5);
  mesh.lookAt(end);
  mesh.castShadow = true;
  return mesh;
}

/** Glasscheiben, jede als Vieleck aus drei oder vier Ecken. Wirft keinen Schatten. */
export function panes(corners: readonly (readonly Point[])[], opacity: number): Mesh {
  const triangles = corners.flatMap(([a, b, c, d]) => [a, b, c, ...(d ? [a, c, d] : [])]);
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      triangles.flatMap((p) => [...(p ?? [])]),
      3,
    ),
  );
  geometry.computeVertexNormals();
  return new Mesh(geometry, seeThrough('#e6f3f4', opacity, 0.15));
}

export function seeThrough(color: string, opacity: number, roughness: number): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color,
    opacity,
    roughness,
    transparent: true,
    side: DoubleSide,
    // Sonst verdeckt die vordere Scheibe die Pflanzen dahinter.
    depthWrite: false,
  });
}
