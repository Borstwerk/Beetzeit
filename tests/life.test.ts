import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { GERMANY, type Region } from '../src/domain/region';
import { Drift } from '../src/scene/life/drift';
import { Insects } from '../src/scene/life/insects';
import { lifeAt } from '../src/scene/life/lifeAt';
import { BEE, LEAVES } from '../src/scene/life/models';
import type { Ground } from '../src/scene/life/surroundings';
import { Pace } from '../src/scene/life/pace';
import { on } from './builders';

const BED: Ground = {
  width: 3,
  depth: 2,
  heightAt: () => 0.2,
  isWholeGarden: false,
  highest: 0,
  canopies: [],
};

function placesOf({ mesh }: Drift): Vector3[] {
  return Array.from({ length: mesh.count }, (_, i) =>
    new Vector3().setFromMatrixPosition(new Matrix4().fromArray(mesh.instanceMatrix.array, i * 16)),
  );
}

describe('Leben im Garten', () => {
  it.each([
    ['Januar', on(15, 1), ['snow']],
    ['März', on(10, 3), []],
    ['April', on(10, 4), ['bees']],
    ['Mai', on(8, 5), ['bees', 'butterflies', 'petals']],
    ['Juli', on(20, 7), ['bees', 'butterflies', 'heat']],
    ['Oktober', on(20, 10), ['leaves']],
    ['Dezember', on(20, 12), ['snow']],
  ])('zeigt im %s, was dazugehört', (_, day, expected) => {
    const active = Object.entries(lifeAt(GERMANY, day)).filter(([, amount]) => amount > 0);
    expect(active.map(([name]) => name)).toEqual(expected);
  });

  it('beginnt früher, wo der Frühling früher kommt', () => {
    const early: Region = { name: 'Süden', starts: GERMANY.starts.map((day) => day - 14) };
    expect(lifeAt(GERMANY, on(12, 3)).bees).toBe(0);
    expect(lifeAt(early, on(12, 3)).bees).toBeGreaterThan(0);
  });

  it('geht über den Jahreswechsel ohne Sprung', () => {
    expect(lifeAt(GERMANY, on(1, 1, 2028)).snow).toBeCloseTo(lifeAt(GERMANY, on(31, 12)).snow);
  });

  it('lässt Insekten bei den Blüten landen', () => {
    const blossom = new Vector3(0.4, 0.7, -0.3);
    const bees = new Insects(BEE);
    bees.amount = 1;
    bees.setSpots([blossom]);
    for (let step = 1; step <= 600; step++) bees.update(1 / 30, step / 30);
    expect(bees.positions.every((position) => position.distanceTo(blossom) < 0.05)).toBe(true);
  });

  it('lässt Laub nur über dem Garten fallen und auf ihm liegen', () => {
    const leaves = new Drift(LEAVES);
    leaves.amount = 1;
    leaves.setGround(BED);
    leaves.update(12.3);
    expect(leaves.mesh.count).toBe(LEAVES.count);
    for (const { x, y } of placesOf(leaves)) {
      expect(y).toBeGreaterThanOrEqual(0.2);
      expect(Math.abs(x)).toBeLessThan(2);
    }
  });

  it('lässt Laub im ganzen Garten rund um den Baum fallen', () => {
    const leaves = new Drift(LEAVES);
    leaves.amount = 1;
    const tree = { x: 3, z: -2, reach: 1, height: 5, shedsLeaves: true, shedsPetals: false };
    leaves.setGround({ ...BED, width: 12, depth: 10, isWholeGarden: true, highest: 6 }, [tree]);
    leaves.update(12.3);
    expect(leaves.mesh.count).toBeGreaterThan(LEAVES.count);
    for (const { x, y, z } of placesOf(leaves)) {
      expect(Math.hypot(x - tree.x, z - tree.z)).toBeLessThan(3);
      expect(y).toBeLessThan(tree.height);
    }
  });
});

describe('Takt', () => {
  const run = (gap: number): Pace => {
    const pace = new Pace();
    for (let frame = 1; frame <= 60; frame++) pace.measure(frame * gap);
    return pace;
  };

  it('gibt auf, wenn der Rechner nicht hinterherkommt', () => {
    expect(run(16).isTooSlow).toBe(false);
    expect(run(200).isTooSlow).toBe(true);
  });

  it('gibt schon nach wenigen Bildern auf, wenn fast alles steht', () => {
    const pace = new Pace();
    for (let frame = 1; frame <= 8; frame++) pace.measure(frame * 1500);
    expect(pace.isTooSlow).toBe(true);
  });

  it('verwechselt ein verdecktes Fenster nicht mit einem langsamen Rechner', () => {
    expect(run(5000).isTooSlow).toBe(false);
  });
});
