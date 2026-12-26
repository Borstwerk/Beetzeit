import { Color, Mesh, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { HOUSE, createBuilding } from '../src/scene/site/building';
import { createHedge } from '../src/scene/site/hedge';

describe('Schnee und Laub auf Haus und Hecke', () => {
  const extent = { width: 8, depth: 4, height: 6 };

  it('kennt die Dachschräge, auch wenn das Haus quer steht', () => {
    const house = createBuilding(extent, HOUSE);
    const turned = createBuilding({ ...extent, width: 4, depth: 8 }, HOUSE);
    expect(house.topAt?.(3, 0)).toBeCloseTo(6);
    expect(house.topAt?.(3, 1)).toBeLessThan(6);
    expect(house.topAt?.(3, 2.5)).toBe(0);
    expect(turned.topAt?.(1, 3)).toBe(house.topAt?.(3, 1));
  });

  it('bleibt auf der Hecke liegen und nicht daneben', () => {
    const hedge = createHedge({ width: 3, depth: 1, height: 1.5 }, 'thuja');
    expect(hedge.topAt?.(1, 0.4)).toBe(1.5);
    expect(hedge.topAt?.(1, 0.6)).toBe(0);
  });

  it('macht das Dach weiß und taut wieder', () => {
    const house = createBuilding(extent, HOUSE);
    const roofs = house.object.children.filter(
      (part): part is Mesh => part instanceof Mesh && part.rotation.x !== 0,
    );
    const colors = (): string[] =>
      roofs.map(({ material }) => (material as MeshStandardMaterial).color.getHexString());
    const bare = colors();
    expect(bare).toEqual(roofs.map(() => new Color(HOUSE.roof).getHexString()));
    house.setSnow?.(1);
    expect(colors()).not.toEqual(bare);
    house.setSnow?.(0);
    expect(colors()).toEqual(bare);
  });
});
