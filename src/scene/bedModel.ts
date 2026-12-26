import {
  BoxGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
} from 'three';
import { bedOutline, isInside, type Corner, type Loop } from '../domain/bedOutline';
import type { Bed } from '../domain/types';
import { bedSlab } from './bedSlab';
import { CELL, noise, soilLevel } from './layout';
import { createPotShell } from './potShell';
import { createStones } from './stoneBorder';

const PLANK_COUNT = 3;
const PLANK_THICKNESS = 0.035;
const PLANK_GAP = 0.006;
const POST = 0.06;
/** So weit ragt der Rand über die Erde. */
const RIM = 0.04;
/** Runde Beete ragen etwas über das Raster hinaus, in Feldern. */
const OVERHANG = 0.5;
const CRUMBS_PER_CELL = 10;
/** So weit bleibt die Erde hinter der Außenseite von Pflanzsteinen zurück, in Feldern. */
const STONE_MARGIN = 0.12;

/** Hochbeet aus Brettern oder Pflanzsteinen, ein Beet am Boden oder ein Topf, jeweils mit Erde. */
export function createBedModel(bed: Bed): Group {
  const outline = bedOutline(bed);
  const group = new Group();
  const level = soilLevel(bed);
  const inMetres = outline.map((loop) =>
    loop.map(({ x, y }): Corner => ({ x: (x - bed.cols / 2) * CELL, y: (y - bed.rows / 2) * CELL })),
  );
  group.add(createSurface(bed, outline, level));
  if (bed.stoneFields) {
    // Durch die offenen Steine sieht man die Erde von oben, seitlich verdecken sie alles.
    group.add(...createStones(bed, level + RIM));
    return group;
  }
  // Die Wand des Topfs verjüngt sich nach unten, ein Klotz Erde stäche hindurch.
  if (bed.kind !== 'pot') group.add(createSoilBody(bed, level));
  if (bed.kind === 'raised') group.add(...inMetres.flatMap((loop) => createFrame(loop, level + RIM)));
  if (bed.kind === 'pot') group.add(...inMetres.flatMap((loop) => createPotShell(loop, level + RIM)));
  return group;
}

/** Ein Stück Rand in Metern. */
interface Side {
  readonly from: Corner;
  readonly length: number;
  /** Richtung, Länge 1. Außen liegt links davon. */
  readonly dx: number;
  readonly dy: number;
}

/** Gerade Seiten bekommen lange Bretter, Rundungen stehende Pfähle. */
function createFrame(loop: Loop, height: number): Mesh[] {
  const sides = loop.map((from, i): Side => {
    const to = loop[(i + 1) % loop.length] ?? from;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    return { from, length, dx: (to.x - from.x) / length, dy: (to.y - from.y) / length };
  });
  return sides.flatMap((side, i) => {
    const previous = sides.at(i - 1) ?? side;
    const next = sides[(i + 1) % sides.length] ?? side;
    if (!isStraight(side)) return [createStave(side, height, i)];
    const start = isStraight(previous) ? cornerOverlap(side, turn(previous, side)) : 0;
    const end = isStraight(next) ? cornerOverlap(side, turn(side, next)) : 0;
    return [
      ...createPlanks(side, start, end, height, i),
      ...(isStraight(previous) ? [createPost(previous, side, height, i)] : []),
    ];
  });
}

/** Wie weit ein Brett über die Ecke reicht. Nur eines der beiden, sonst flimmern sie ineinander. */
function cornerOverlap({ dy }: Side, turned: number): number {
  const isHorizontal = Math.abs(dy) < 0.5;
  if (turned > 0) return isHorizontal ? PLANK_THICKNESS : 0;
  return isHorizontal ? 0 : -PLANK_THICKNESS;
}

/** Größer als 0 an Ecken, die nach außen zeigen, kleiner als 0 an Ecken, die nach innen zeigen. */
function turn(a: Side, b: Side): number {
  return a.dx * b.dy - a.dy * b.dx;
}

function isStraight({ dx, dy }: Side): boolean {
  return Math.abs(dx * dy) < 1e-6;
}

function createPlanks(side: Side, start: number, end: number, frameHeight: number, seed: number): Mesh[] {
  const plankHeight = frameHeight / PLANK_COUNT;
  const middle = (side.length + end - start) / 2;
  return Array.from({ length: PLANK_COUNT }, (_, level) => {
    const plank = createWood(
      side.length + start + end,
      plankHeight - PLANK_GAP,
      PLANK_THICKNESS,
      level + seed * 3,
    );
    return placeAlong(plank, side, middle, plankHeight * (level + 0.5));
  });
}

/** Die Pfähle überlappen etwas, damit an der Rundung keine Spalten bleiben. */
function createStave(side: Side, height: number, seed: number): Mesh {
  const uneven = height + (noise(seed + 0.7) - 0.5) * 0.02;
  const stave = createWood(side.length + PLANK_THICKNESS * 0.3, uneven, PLANK_THICKNESS, seed);
  return placeAlong(stave, side, side.length / 2, uneven / 2);
}

function createPost(before: Side, after: Side, frameHeight: number, seed: number): Mesh {
  const height = frameHeight + 0.03;
  const post = createWood(POST, height, POST, seed + 0.4);
  const { from } = after;
  post.position.set(
    from.x + (before.dy + after.dy) * PLANK_THICKNESS,
    height / 2,
    from.y - (before.dx + after.dx) * PLANK_THICKNESS,
  );
  return post;
}

/** Stellt ein Holz außen an den Rand, `along` Meter vom Anfang der Seite. */
function placeAlong(wood: Mesh, { from, dx, dy }: Side, along: number, y: number): Mesh {
  const out = PLANK_THICKNESS / 2;
  wood.position.set(from.x + dx * along + dy * out, y, from.y + dy * along - dx * out);
  wood.rotation.y = -Math.atan2(dy, dx);
  return wood;
}

function createWood(length: number, height: number, thickness: number, seed: number): Mesh {
  const color = new Color('#a57c52').multiplyScalar(0.86 + noise(seed) * 0.24);
  const mesh = new Mesh(
    new BoxGeometry(length, height, thickness),
    new MeshStandardMaterial({ color, roughness: 0.9 }),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createSoilBody(bed: Bed, level: number): Mesh {
  return new Mesh(bedSlab(bed, level - 0.01), new MeshStandardMaterial({ color: '#4d3626', roughness: 1 }));
}

function createSurface(bed: Bed, outline: readonly Loop[], level: number): Mesh {
  const surface = new Mesh(
    crumblySurface(bed, outline),
    new MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  );
  surface.position.y = level;
  surface.receiveShadow = true;
  return surface;
}

/** Erdoberfläche mit kleinen Unebenheiten und Farbunterschieden. */
function crumblySurface(bed: Bed, outline: readonly Loop[]): PlaneGeometry {
  const [cols, rows] = [bed.cols + 2 * OVERHANG, bed.rows + 2 * OVERHANG];
  const geometry = new PlaneGeometry(
    cols * CELL,
    rows * CELL,
    cols * CRUMBS_PER_CELL,
    rows * CRUMBS_PER_CELL,
  );
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  const colors: number[] = [];
  const base = new Color('#5b4030');
  for (let i = 0; i < position.count; i++) {
    position.setY(i, (noise(i) - 0.5) * 0.016);
    const shade = 0.82 + noise(i + 0.5) * 0.36;
    colors.push(base.r * shade, base.g * shade, base.b * shade);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.setIndex(trianglesInside(geometry, bed, outline));
  return geometry;
}

/** Lässt weg, was außerhalb der Beetform läge. */
function trianglesInside(geometry: PlaneGeometry, bed: Bed, outline: readonly Loop[]): number[] {
  const position = geometry.getAttribute('position');
  const all = Array.from(geometry.getIndex()?.array ?? []);
  const triangles = Array.from({ length: all.length / 3 }, (_, i) => all.slice(i * 3, i * 3 + 3));
  const isWithin = (corners: readonly number[]): boolean => {
    const x = corners.reduce((sum, corner) => sum + position.getX(corner), 0) / 3;
    const z = corners.reduce((sum, corner) => sum + position.getZ(corner), 0) / 3;
    const margin = bed.stoneFields ? STONE_MARGIN : 0;
    return [-margin, margin].every((dx) =>
      [-margin, margin].every((dy) =>
        isInside(outline, x / CELL + bed.cols / 2 + dx, z / CELL + bed.rows / 2 + dy),
      ),
    );
  };
  return triangles.filter(isWithin).flat();
}
