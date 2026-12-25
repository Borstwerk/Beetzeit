import { describe, expect, it } from 'vitest';
import { plantById } from '../src/domain/catalog';
import { SOURCES } from '../src/domain/catalog/sources';
import { followCover } from '../src/domain/followCover';
import { replacePlanting } from '../src/domain/garden';
import { readGarden, writeGarden } from '../src/domain/gardenFile';
import { guideFor } from '../src/domain/guide';
import { planNextYear } from '../src/domain/nextYear';
import { GERMANY } from '../src/domain/region';
import { schedulePlant } from '../src/domain/schedule';
import type { Bed, BedCover, Garden, Planting } from '../src/domain/types';
import { BED, aPlanting, on } from './builders';

const ALWAYS = { from: -Infinity, to: Infinity };
const COVERS: readonly BedCover[] = ['fleece', 'coldFrame', 'greenhouse'];

function startOf(plantId: string, cover?: BedCover): number {
  const schedule = schedulePlant(plantById(plantId), on(1, 1), ALWAYS, { region: GERMANY, cover });
  if ('reason' in schedule) throw new Error(schedule.reason);
  return schedule.period.from;
}

function moved(bed: Bed, before: BedCover | undefined, ...plantings: Planting[]): Planting[] {
  const garden: Garden = { beds: [bed], plantings };
  return followCover({ garden, bed, before, region: GERMANY, today: on(1, 2) }).map(({ after }) => after);
}

describe('Schutz vor Kälte', () => {
  it('bringt Salat je nach Schutz zwei, drei oder vier Wochen Vorsprung', () => {
    const outside = startOf('kopfsalat');
    expect(COVERS.map((cover) => outside - startOf('kopfsalat', cover))).toEqual([14, 21, 28]);
  });

  it('lässt Tomaten früher ins Beet, aber auch im Gewächshaus nicht vor Mitte April', () => {
    expect(COVERS.map((cover) => startOf('tomate', cover))).toEqual([on(8, 5), on(1, 5), on(24, 4)]);
  });

  it('ändert nichts für Gurken, Himbeeren und alles, was erst im Sommer beginnt', () => {
    for (const plantId of ['gurke', 'himbeere', 'feldsalat'])
      for (const cover of COVERS) expect(startOf(plantId, cover), plantId).toBe(startOf(plantId));
  });

  it('beginnt nie vor März, wenn es im Freien erst später losgeht', () => {
    for (const plantId of ['radieschen', 'spinat', 'erbse'])
      expect(startOf(plantId, 'greenhouse'), plantId).toBeGreaterThanOrEqual(on(1, 3));
  });
});

describe('Ein Beet bekommt einen Schutz', () => {
  const tomato = aPlanting();

  it('und Geplantes rückt vor, aber nichts, was schon im Beet ist oder erst im Sommer kommt', () => {
    const planted = aPlanting({ plantId: 'spinat', from: on(20, 1), area: { x: 2, y: 0, w: 1, h: 1 } });
    const late = aPlanting({ plantId: 'feldsalat', from: on(1, 8), area: { x: 3, y: 0, w: 1, h: 1 } });
    const moves = moved({ ...BED, cover: 'greenhouse' }, undefined, tomato, planted, late);
    expect(moves).toEqual([{ ...tomato, from: tomato.from - 21, to: tomato.to - 21 }]);
  });

  it('und ohne ihn wartet wieder, was sonst erfrieren könnte', () => {
    const early = { ...tomato, from: on(24, 4) };
    expect(moved(BED, 'greenhouse', early)[0]?.from).toBe(on(15, 5));
    expect(moved(BED, 'greenhouse', tomato)).toEqual([]);
  });

  it('und überholt dabei nicht, was vorher auf dem Platz steht', () => {
    const lettuce = aPlanting({ plantId: 'kopfsalat', from: on(5, 2), to: on(10, 5) });
    const moves = moved({ ...BED, cover: 'fleece' }, undefined, lettuce, tomato);
    const garden = moves.reduce(replacePlanting, { beds: [BED], plantings: [lettuce, tomato] });
    const [first, second] = garden.plantings;
    expect(second?.from).toBeGreaterThan(first?.to ?? Infinity);
  });
});

describe('Der Schutz', () => {
  it('bleibt in der Sicherung erhalten, Unbekanntes wird abgelehnt', () => {
    const garden: Garden = { beds: [{ ...BED, cover: 'coldFrame' }], plantings: [] };
    const file = writeGarden(garden);
    expect(readGarden(file).beds).toEqual(garden.beds);
    expect(() => readGarden(file.replace('coldFrame', 'zelt'))).toThrow('beschädigt');
  });

  it('steht in der Anleitung, solange es kalt werden kann', () => {
    const stepsOn = (from: number, cover: BedCover): string =>
      guideFor(
        { kind: 'plantOut', plantings: [aPlanting({ from })] },
        { kind: 'raised', cover },
      ).steps.join();
    expect(stepsOn(on(8, 5), 'fleece')).toContain('Leg das Vlies locker darüber');
    expect(stepsOn(on(10, 6), 'fleece')).not.toContain('Vlies');
    expect(stepsOn(on(24, 4), 'greenhouse')).toContain('Hier regnet es nicht hinein');
  });

  it('nennt in der Anleitung nur bekannte Quellen', () => {
    for (const cover of COVERS) {
      const { sources } = guideFor({ kind: 'plantOut', plantings: [aPlanting()] }, { kind: 'raised', cover });
      expect(sources.filter((source) => !(source in SOURCES))).toEqual([]);
    }
  });

  it('gilt auch im nächsten Jahr: Frühe Tomaten ziehen nicht ins Freie um', () => {
    const greenhouse: Bed = { ...BED, cols: 2, rows: 2, cover: 'greenhouse' };
    const garden: Garden = {
      beds: [greenhouse, { ...BED, id: 'draussen' }],
      plantings: [aPlanting({ from: on(24, 4) })],
    };
    const { plantings } = planNextYear({ garden, year: 2027, region: GERMANY, today: on(1, 11) });
    expect(plantings.map(({ bedId }) => bedId)).toEqual(['draussen']);
    expect(plantings[0]?.from).toBeGreaterThanOrEqual(on(15, 5, 2028));
  });
});
