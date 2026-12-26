import { describe, expect, it } from 'vitest';
import { withDone } from '../src/domain/progress';
import { onlyPlanned, withoutAll } from '../src/domain/replan';
import { aGarden, aPlanting, on } from './builders';

const TODAY = on(1, 6);

describe('Beet neu planen', () => {
  it('ersetzt, was in diesem Beet und Jahr noch kommt', () => {
    const coming = aPlanting({ from: on(15, 7), to: on(1, 10) });
    const garden = aGarden(coming, aPlanting({ bedId: 'anderes', from: on(15, 7), to: on(1, 10) }));
    expect(onlyPlanned(garden, 'bed', 2027, TODAY)).toEqual([coming]);
  });

  it('lässt stehen, was schon in der Erde ist', () => {
    const growing = aPlanting({ from: on(17, 5) });
    const coming = aPlanting({ from: on(3, 6) });
    const plantedEarly = withDone(coming, { kind: 'plantOut', day: coming.from }, true);
    expect(onlyPlanned(aGarden(growing, plantedEarly), 'bed', 2027, TODAY)).toEqual([]);
  });

  it('rührt andere Jahre nicht an', () => {
    const lastYear = aPlanting({ from: on(17, 5, 2026), to: on(10, 10, 2026) });
    const nextYear = aPlanting({ from: on(17, 5, 2028), to: on(10, 10, 2028) });
    expect(onlyPlanned(aGarden(lastYear, nextYear), 'bed', 2027, on(1, 1, 2026))).toEqual([]);
  });

  it('nimmt genau die genannten Pflanzungen heraus', () => {
    const [first, second] = [aPlanting(), aPlanting()];
    expect(withoutAll([first, second], [first])).toEqual([second]);
    expect(withoutAll([first, second], [])).toEqual([first, second]);
  });
});
