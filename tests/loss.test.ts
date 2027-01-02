import { describe, expect, it } from 'vitest';
import { occupantsOf } from '../src/domain/garden';
import { withLoss } from '../src/domain/loss';
import { isDone } from '../src/domain/progress';
import { soilIssues } from '../src/domain/rotation';
import { gapAround } from '../src/domain/schedule';
import { BED, aGarden, aPlanting, on } from './builders';

const TODAY = on(1, 7);

describe('Eine Pflanze geht ein', () => {
  const tomato = aPlanting();

  it('macht ihre Stelle ab heute frei', () => {
    const garden = withLoss(aGarden(tomato), tomato, TODAY);
    expect(gapAround(TODAY, occupantsOf(garden, BED.id, tomato.area))?.from).toBe(TODAY);
  });

  it('verlangt kein Abräumen mehr', () => {
    const [lost] = withLoss(aGarden(tomato), tomato, TODAY).plantings;
    expect(lost && isDone(lost, 'clear', 2027)).toBe(true);
  });

  it('vergisst nicht, was im Boden war', () => {
    const { plantings } = withLoss(aGarden(tomato), tomato, TODAY);
    const again = aPlanting({ from: on(15, 5, 2028), to: on(1, 10, 2028) });
    expect(soilIssues(BED, again, plantings)).not.toEqual([]);
  });

  it('verschwindet ganz, wenn sie erst heute kam', () => {
    const fresh = aPlanting({ from: TODAY });
    expect(withLoss(aGarden(fresh), fresh, TODAY).plantings).toEqual([]);
  });
});
