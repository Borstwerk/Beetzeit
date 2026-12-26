import { describe, expect, it } from 'vitest';
import { BED_IDEAS } from '../src/domain/catalog/bedIdeas';
import { neighboursOf } from '../src/domain/neighbours';
import { planBed } from '../src/domain/planner';
import { GERMANY } from '../src/domain/region';
import type { Bed } from '../src/domain/types';
import { BED, on } from './builders';

const WINDOW_BOX: Bed = { id: 'kasten', name: 'Kasten', kind: 'pot', cols: 4, rows: 1, depthCm: 20 };

function planFor(bed: Bed, wishes: readonly string[]) {
  const garden = { beds: [bed], plantings: [] };
  return planBed({ garden, bed, region: GERMANY, from: on(1, 1), wishes, fillGaps: false });
}

describe('Beet-Ideen', () => {
  it.each(BED_IDEAS.map(({ name, plantIds }) => [name, plantIds] as const))(
    '„%s“ passt in ein übliches Beet und verträgt sich',
    (_, plantIds) => {
      const { wanted, leftOut } = planFor({ ...BED, rows: 5 }, plantIds);
      expect(leftOut.map(({ plant }) => plant.name)).toEqual([]);
      const quarrels = wanted.filter((planting) =>
        neighboursOf(planting, wanted).some(({ relation }) => relation.kind === 'bad'),
      );
      expect(quarrels.map(({ plantId }) => plantId)).toEqual([]);
    },
  );

  it('bringt die Kräuter auch in einem Balkonkasten unter', () => {
    const herbs = BED_IDEAS.find(({ name }) => name.includes('Balkon'));
    expect(planFor(WINDOW_BOX, herbs?.plantIds ?? []).leftOut).toEqual([]);
    expect(herbs?.plantIds).toHaveLength(4);
  });
});
