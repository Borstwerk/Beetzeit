import { describe, expect, it } from 'vitest';
import { EXAMPLE_GARDEN } from '../src/app/exampleGarden';
import { GardenFileError, readGarden, writeGarden } from '../src/domain/gardenFile';
import type { Bed } from '../src/domain/types';
import { BED, aGarden, aPlanting, drawnBed } from './builders';

type Json = Record<string, unknown>;

/** Schreibt den Beispielgarten, verändert die Datei und liest sie wieder ein. */
function readChanged(change: (file: { beds: Json[]; plantings: Json[] } & Json) => void): () => unknown {
  const file = JSON.parse(writeGarden(EXAMPLE_GARDEN)) as { beds: Json[]; plantings: Json[] } & Json;
  change(file);
  return () => readGarden(JSON.stringify(file));
}

const firstPlanting = (change: Json) =>
  readChanged((file) => {
    file.plantings[0] = { ...file.plantings[0], ...change };
  });

const firstBed = (change: Json) =>
  readChanged((file) => {
    file.beds[0] = { ...file.beds[0], ...change };
  });

const FULL_ROWS = Array<string>(3).fill('########');
const withSoil = (soil: readonly string[]) => firstBed({ cols: 8, rows: 4, soil });

describe('Sicherung', () => {
  it('liest genau das, was sie geschrieben hat', () => {
    expect(readGarden(writeGarden(EXAMPLE_GARDEN))).toEqual(EXAMPLE_GARDEN);
  });

  it('merkt sich, was abgehakt ist', () => {
    const garden = aGarden(aPlanting({ done: [{ kind: 'plantOut', year: 2027 }] }));
    expect(readGarden(writeGarden(garden))).toEqual(garden);
  });

  it('merkt sich die Form eines Beets', () => {
    const garden = { beds: [drawnBed('##..', '##..', '####')], plantings: [] };
    expect(readGarden(writeGarden(garden))).toEqual(garden);
  });

  it('merkt sich Töpfe und ihre Tiefe', () => {
    const pot: Bed = { ...BED, kind: 'pot', cols: 2, rows: 2, depthCm: 30 };
    const garden = { beds: [pot], plantings: [] };
    expect(readGarden(writeGarden(garden))).toEqual(garden);
  });

  it('merkt sich einen Rand aus Pflanzsteinen', () => {
    const garden = {
      beds: [
        { ...BED, stoneFields: 2 },
        { ...BED, id: 'rund', stoneFields: 1, stoneKind: 'round' },
      ] satisfies Bed[],
      plantings: [],
    };
    expect(readGarden(writeGarden(garden))).toEqual(garden);
  });

  it('schreibt lesbare Daten und lässt offene Enden leer', () => {
    const text = writeGarden(EXAMPLE_GARDEN);
    expect(text).toContain('"2027-05-17"');
    expect(text).toContain('"to": null');
    expect(text).not.toContain('9999');
  });

  it.each([
    ['keine JSON-Datei', () => readGarden('Hallo'), 'keine Sicherung'],
    ['fremdes Format', () => readGarden('{"format":"anderes"}'), 'keine Sicherung'],
    ['neuere Version', readChanged((file) => (file.version = 2)), 'neueren Version'],
    ['ohne Beete', readChanged((file) => (file.beds = [])), 'kein Beet'],
    ['unbekannte Pflanze', firstPlanting({ plantId: 'alraune' }), '„alraune“'],
    ['unbekanntes Beet', firstPlanting({ bedId: 'weg' }), 'beschädigt'],
    ['außerhalb des Beets', firstPlanting({ area: { x: 7, y: 0, w: 4, h: 1 } }), 'beschädigt'],
    ['Pflanze neben der Erde', withSoil(['.#######', ...FULL_ROWS]), 'beschädigt'],
    ['Form mit fehlender Reihe', withSoil(FULL_ROWS), 'beschädigt'],
    ['Form mit fremden Zeichen', withSoil(['#######?', ...FULL_ROWS]), 'beschädigt'],
    ['Form ganz ohne Erde', withSoil(Array<string>(4).fill('........')), 'beschädigt'],
    ['unbekannte Tiefe', firstBed({ depthCm: 17 }), 'beschädigt'],
    ['unbekannte Pflanzsteine', firstBed({ stoneFields: 1, stoneKind: 'oval' }), 'beschädigt'],
    ['unmögliche Zahl an Steinreihen', firstBed({ stoneFields: 9 }), 'beschädigt'],
    ['krumme Maße', firstPlanting({ area: { x: 0.5, y: 0, w: 1, h: 1 } }), 'beschädigt'],
    ['unbekannte Aufgabe', firstPlanting({ done: [{ kind: 'gießen', year: 2027 }] }), 'beschädigt'],
    ['unmögliches Datum', firstPlanting({ from: '2027-02-31' }), 'beschädigt'],
    ['doppelte Kennung', readChanged((file) => file.plantings.push({ ...file.plantings[0] })), 'beschädigt'],
  ])('weist ab: %s', (_, read, message) => {
    expect(read).toThrow(GardenFileError);
    expect(read).toThrow(message);
  });
});
