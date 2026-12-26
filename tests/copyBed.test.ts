import { describe, expect, it } from 'vitest';
import { withCopiedBed } from '../src/domain/copyBed';
import { GERMANY } from '../src/domain/region';
import { BED, aGarden, aPlanting, on, summerOf } from './builders';

describe('Beet kopieren', () => {
  const lastYear = aPlanting(summerOf(2026));
  const spinach = aPlanting({ plantId: 'spinat', from: on(20, 3), to: on(20, 5) });
  const tomato = aPlanting({ done: [{ kind: 'plantOut', year: 2027 }] });
  let count = 0;
  const copy = { ...BED, id: 'kopie', name: 'Testbeet 2' };
  const garden = withCopiedBed({
    garden: aGarden(lastYear, spinach, tomato),
    bed: BED,
    copy,
    today: on(20, 4),
    region: GERMANY,
    createId: () => `neu-${count++}`,
  });
  const copied = garden.plantings.filter(({ bedId }) => bedId === copy.id);

  it('nimmt mit, was in diesem Jahr und später wächst, und lässt das alte Beet in Ruhe', () => {
    expect(garden.beds).toEqual([BED, copy]);
    expect(copied.map(({ plantId }) => plantId)).toEqual(['spinat', 'tomate']);
    expect(garden.plantings.slice(0, 3)).toEqual([lastYear, spinach, tomato]);
  });

  it('hakt ab, was schon vorbei ist, und sonst nichts', () => {
    expect(copied.map(({ done }) => done)).toEqual([[{ kind: 'sow', year: 2027 }], []]);
  });
});
