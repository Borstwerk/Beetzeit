import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { GERMANY, type Region } from '../src/domain/region';
import { Drift } from '../src/scene/life/drift';
import { Insects } from '../src/scene/life/insects';
import { lifeAt } from '../src/scene/life/lifeAt';
import { BEE, LEAVES } from '../src/scene/life/models';
import { Pace } from '../src/scene/life/pace';
import { on } from './builders';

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
    leaves.setGround({ width: 3, depth: 2, heightAt: () => 0.2 });
    leaves.update(12.3);
    const { array } = leaves.mesh.instanceMatrix;
    for (let i = 0; i < LEAVES.count; i++) {
      expect(array[i * 16 + 13]).toBeGreaterThanOrEqual(0.2);
      expect(Math.abs(array[i * 16 + 12] ?? NaN)).toBeLessThan(2);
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

  it('verwechselt ein verdecktes Fenster nicht mit einem langsamen Rechner', () => {
    expect(run(5000).isTooSlow).toBe(false);
  });
});
