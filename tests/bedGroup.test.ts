import { describe, expect, it } from 'vitest';
import { bedGroup, bedsShownWith } from '../src/domain/bedGroup';
import { GERMANY } from '../src/domain/region';
import type { Bed, Garden } from '../src/domain/types';
import { gardenLabel, placeText } from '../src/ui/wording';
import { BED, aPlanting, on } from './builders';

const bucket: Bed = { id: 'bucket', name: 'Eimer', kind: 'pot', cols: 2, rows: 2 };
const box: Bed = { id: 'box', name: 'Balkonkasten', kind: 'pot', cols: 4, rows: 1 };
const inBed = aPlanting();
const inBucket = aPlanting({ bedId: bucket.id });
const inBox = aPlanting({ bedId: box.id, plantId: 'kopfsalat', from: on(1, 4), to: on(1, 6) });
const garden: Garden = { beds: [bucket, BED, box], plantings: [inBed, inBucket, inBox] };

describe('Was zusammen im Bild steht', () => {
  it('sind alle Töpfe, egal welcher gewählt ist', () => {
    const group = bedGroup(garden, bedsShownWith(garden, box), 2027, GERMANY);
    expect(group.members.map(({ bed }) => bed)).toEqual([bucket, box]);
    expect(group.plantings).toEqual([inBucket, inBox]);
    expect(gardenLabel(box, garden)).toBe('Töpfe');
  });

  it('ist bei einem Beet nur es selbst', () => {
    const group = bedGroup(garden, bedsShownWith(garden, BED), 2027, GERMANY);
    expect(group.members.map(({ bed }) => bed)).toEqual([BED]);
    expect(group.plantings).toEqual([inBed]);
    expect(gardenLabel(BED, garden)).toBe('Beet');
    expect(placeText([inBed.bedId], group)).toBe('');
  });

  it('hat eine gemeinsame Aufgabenliste nach Datum, mit dem Namen des Topfs', () => {
    const group = bedGroup(garden, bedsShownWith(garden, bucket), 2027, GERMANY);
    const days = group.events.map(({ day }) => day);
    expect(days).toEqual([...days].sort((a, b) => a - b));
    expect(new Set(group.events.map(({ planting }) => planting))).toEqual(new Set([inBucket, inBox]));
    expect(placeText([inBox.bedId], group)).toBe('Balkonkasten');
    expect(placeText([inBucket.bedId, inBox.bedId], group)).toBe('Eimer, Balkonkasten');
  });
});
