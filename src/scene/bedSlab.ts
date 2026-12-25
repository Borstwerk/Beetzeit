import { ExtrudeGeometry, Path, Shape, Vector2 } from 'three';
import { bedOutline, isInside, signedArea, type Loop } from '../domain/bedOutline';
import type { Bed } from '../domain/types';
import { CELL } from './layout';

/**
 * Platte in der Form des Beets, von 0 bis `height`. Material 0 liegt oben und unten, Material 1 an den Seiten.
 * Ein Bild obenauf füllt genau das Raster aus.
 */
export function bedSlab(bed: Bed, height: number): ExtrudeGeometry {
  const geometry = new ExtrudeGeometry(bedShapes(bed), { depth: height, bevelEnabled: false });
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / (bed.cols * CELL) + 0.5, position.getY(i) / (bed.rows * CELL) + 0.5);
  }
  return geometry.rotateX(-Math.PI / 2);
}

/** Jedes Stück Erde mit seinen Löchern. Norden zeigt nach +y. */
function bedShapes(bed: Bed): Shape[] {
  const loops = bedOutline(bed);
  const toPoints = (loop: Loop): Vector2[] =>
    loop.map(({ x, y }) => new Vector2((x - bed.cols / 2) * CELL, (bed.rows / 2 - y) * CELL));
  const holes = loops.filter((loop) => signedArea(loop) < 0);
  return loops
    .filter((loop) => signedArea(loop) > 0)
    .map((outer) => {
      const shape = new Shape(toPoints(outer));
      const inside = holes.filter((hole) => hole[0] && isInside([outer], hole[0].x, hole[0].y));
      shape.holes.push(...inside.map((hole) => new Path(toPoints(hole))));
      return shape;
    });
}
