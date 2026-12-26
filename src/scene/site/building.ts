import { BoxGeometry, Color, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape } from 'three';
import type { Extent, SeasonalModel } from './tree';

type Solid = Mesh<BoxGeometry | ExtrudeGeometry, MeshStandardMaterial>;

interface Style {
  readonly wall: string;
  readonly roof: string;
  readonly door: string;
  readonly hasWindows: boolean;
}

export const HOUSE: Style = { wall: '#f8f1e4', roof: '#b0593c', door: '#3f6a5a', hasWindows: true };
export const SHED: Style = { wall: '#a77f57', roof: '#6d6a66', door: '#7a5a3c', hasWindows: false };

const SNOW = new Color('#f4f8fa');
/** Ganz weiß wird das Dach nie, sonst sähe es nach einem anderen Dach aus. */
const MOST_SNOW = 0.9;
const ROOF_THICKNESS = 0.12;
const OVERHANG = 0.25;
const STOREY = 2.6;
const LOWEST_EAVES = 1.9;
const DOOR = { width: 0.95, height: 2 } as const;
const WINDOW = { width: 0.95, height: 1.1, spacing: 2.2 } as const;

/** Haus oder Schuppen mit Satteldach. Der First läuft über die längere Seite. */
export function createBuilding({ width, depth, height }: Extent, style: Style): SeasonalModel {
  const isAcross = width >= depth;
  const [long, short] = isAcross ? [width, depth] : [depth, width];
  const eaves = Math.min(height - 0.3, Math.max(LOWEST_EAVES, height * 0.6));
  const roof = createRoof(long, short, eaves, height, style.roof);
  const building = new Group();
  building.add(
    createWalls(long, short, eaves, height - ROOF_THICKNESS, style.wall),
    ...roof,
    ...createOpenings(long, short, eaves, style),
  );
  if (!isAcross) building.rotation.y = Math.PI / 2;
  return {
    object: building,
    setSnow: (cover) => {
      const color = new Color(style.roof).lerp(SNOW, cover * MOST_SNOW);
      for (const { material } of roof) material.color.copy(color);
    },
    topAt: (x, z) => {
      const [along, across] = isAcross ? [x, z] : [z, x];
      const isUnderRoof = Math.abs(along) <= long / 2 && Math.abs(across) <= short / 2;
      return isUnderRoof ? height - (Math.abs(across) / (short / 2)) * (height - ROOF_THICKNESS - eaves) : 0;
    },
  };
}

/** Wände samt Giebel in einem Stück. */
function createWalls(long: number, short: number, eaves: number, top: number, color: string): Mesh {
  const profile = new Shape()
    .moveTo(-short / 2, 0)
    .lineTo(short / 2, 0)
    .lineTo(short / 2, eaves)
    .lineTo(0, top)
    .lineTo(-short / 2, eaves)
    .closePath();
  const geometry = new ExtrudeGeometry(profile, { depth: long, bevelEnabled: false });
  geometry.translate(0, 0, -long / 2).rotateY(Math.PI / 2);
  return solid(geometry, color);
}

function createRoof(long: number, short: number, eaves: number, height: number, color: string): Solid[] {
  const rise = height - ROOF_THICKNESS - eaves;
  const slope = Math.atan2(rise, short / 2);
  const length = Math.hypot(rise, short / 2) + OVERHANG;
  return [-1, 1].map((side) => {
    const geometry = new BoxGeometry(long + 2 * OVERHANG, ROOF_THICKNESS, length);
    // Am First angesetzt, von dort fällt die Fläche nach außen ab.
    geometry.translate(0, ROOF_THICKNESS / 2, (side * length) / 2);
    const half = solid(geometry, color);
    half.rotation.x = side * slope;
    half.position.y = height - ROOF_THICKNESS;
    return half;
  });
}

/** Tür in der Mitte, Fenster daneben und in jedem Stockwerk darüber, auf beiden langen Seiten. */
function createOpenings(long: number, short: number, eaves: number, style: Style): Mesh[] {
  const doorHeight = Math.min(DOOR.height, eaves - 0.15);
  const door = opening(DOOR.width, doorHeight, style.door);
  door.position.set(0, doorHeight / 2, short / 2);
  if (!style.hasWindows) return [door];
  const storeys = Math.max(1, Math.floor(eaves / STOREY));
  const columns = Math.floor((long - 0.6) / WINDOW.spacing);
  const windows = [-1, 1].flatMap((side) =>
    Array.from({ length: storeys * columns }, (_, i) => {
      const x = ((i % columns) - (columns - 1) / 2) * WINDOW.spacing;
      const storey = Math.floor(i / columns);
      const isDoorway = side === 1 && storey === 0 && Math.abs(x) < WINDOW.width + 0.1;
      if (isDoorway) return [];
      const pane = opening(WINDOW.width, WINDOW.height, '#8db0c0');
      pane.position.set(x, storey * STOREY + 1.35, (side * short) / 2);
      return [pane];
    }).flat(),
  );
  return [door, ...windows];
}

function opening(width: number, height: number, color: string): Mesh {
  return solid(new BoxGeometry(width, height, 0.08), color);
}

function solid(geometry: BoxGeometry | ExtrudeGeometry, color: string): Solid {
  const mesh: Solid = new Mesh(
    geometry,
    new MeshStandardMaterial({ color: new Color(color), roughness: 0.9 }),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
