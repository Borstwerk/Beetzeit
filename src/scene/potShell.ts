import { ExtrudeGeometry, Mesh, MeshStandardMaterial, Path, Shape, Vector2 } from 'three';
import type { Corner, Loop } from '../domain/bedOutline';

const WALL = 0.022;
const LIP_HEIGHT = 0.05;
const LIP_WIDTH = 0.014;
/** Der Fuß misst so viel vom oberen Rand. */
const FOOT = 0.8;

/** Wand und Randwulst eines Topfs um einen Umriss herum, in Metern. */
export function createPotShell(loop: Loop, height: number): Mesh[] {
  const wall = createRing(loop, WALL, height);
  taper(wall, height);
  const lip = createRing(loop, WALL + LIP_WIDTH, LIP_HEIGHT);
  lip.translate(0, height - LIP_HEIGHT + 0.004, 0);
  const material = new MeshStandardMaterial({ color: '#b8683f', roughness: 0.85 });
  return [wall, lip].map((geometry) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  });
}

function createRing(loop: Loop, thickness: number, height: number): ExtrudeGeometry {
  const shape = new Shape(toPoints(widened(loop, thickness)));
  shape.holes.push(new Path(toPoints(loop)));
  return new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2);
}

/** Norden zeigt nach +y, wie bei allen Platten. */
function toPoints(loop: Loop): Vector2[] {
  return loop.map(({ x, y }) => new Vector2(x, -y));
}

/** Rückt den Umriss nach außen. Genügt für Rechtecke und Kreise um den Nullpunkt, andere Töpfe gibt es nicht. */
function widened(loop: Loop, by: number): Corner[] {
  const reach = (axis: 'x' | 'y'): number => Math.max(...loop.map((corner) => corner[axis]));
  const [scaleX, scaleY] = [1 + by / reach('x'), 1 + by / reach('y')];
  return loop.map(({ x, y }) => ({ x: x * scaleX, y: y * scaleY }));
}

function taper(geometry: ExtrudeGeometry, height: number): void {
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const width = FOOT + ((1 - FOOT) * position.getY(i)) / height;
    position.setX(i, position.getX(i) * width);
    position.setZ(i, position.getZ(i) * width);
  }
  geometry.computeVertexNormals();
}
