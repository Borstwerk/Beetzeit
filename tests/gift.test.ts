import { describe, expect, it } from 'vitest';
import { changedEntries } from '../src/app/backupReminder';
import { giftElement } from '../src/app/receivedGift';
import { removeBed } from '../src/domain/garden';
import { GardenFileError, readGarden, writeGarden } from '../src/domain/gardenFile';
import { withNote, withoutNote } from '../src/domain/gardenNotes';
import { gardenToGive, readGift, showpiece, writeGift, type Gift } from '../src/domain/gift';
import { GERMANY } from '../src/domain/region';
import type { Garden } from '../src/domain/types';
import { BED, aGarden, aPlanting, on } from './builders';

const PHOTO = 'data:image/jpeg;base64,AAAA';
const FULL: Garden = {
  ...aGarden(aPlanting()),
  journal: [{ id: 't1', day: on(1, 6), text: 'Streit mit dem Nachbarn', photoIds: ['f1'] }],
  ownTasks: [{ id: 'a1', text: 'Schlüssel bei Kurt holen', day: on(1, 6) }],
  seeds: [{ id: 's1', plantId: 'tomate', year: 2026 }],
  notes: [
    { id: 'n1', text: 'Hinten links liegt Bauschutt.' },
    { id: 'n2', text: 'Der Apfelbaum ist von 1974.', by: 'Uroma', bedId: BED.id },
  ],
};
const GIFT: Gift = {
  id: 'abc123',
  to: 'Lena',
  from: 'Oma',
  words: 'Gieß die Tomaten.\nUnd ruf mal an!',
  garden: gardenToGive(FULL, 'Oma', false),
  photos: {},
};

function readChanged(change: Record<string, unknown>): () => unknown {
  const file = JSON.parse(writeGift(GIFT)) as Record<string, unknown>;
  return () => readGift(JSON.stringify({ ...file, ...change }));
}

describe('Garten verschenken', () => {
  it('lässt zu Hause, was persönlich ist', () => {
    const text = writeGift(GIFT);
    for (const secret of ['Nachbarn', 'Kurt', 'seeds', 'region']) expect(text).not.toContain(secret);
  });

  it('gibt Tagebuch und eigene Aufgaben nur auf Wunsch mit, Samen nie', () => {
    const given = gardenToGive(FULL, 'Oma', true);
    expect(given.journal).toEqual(FULL.journal);
    expect(given.ownTasks).toEqual(FULL.ownTasks);
    expect(given.seeds).toBeUndefined();
  });

  it('schreibt dazu, von wem das Wissen stammt, und behält ältere Namen', () => {
    expect(GIFT.garden.notes?.map(({ by }) => by)).toEqual(['Oma', 'Uroma']);
    expect(gardenToGive(FULL, '', false).notes?.map(({ by }) => by)).toEqual([undefined, 'Uroma']);
  });

  it('kommt beim Öffnen genauso an, auch mit Fotos und Gegend', () => {
    expect(readGift(writeGift(GIFT))).toEqual(GIFT);
    const complete = { ...GIFT, photos: { f1: PHOTO }, region: GERMANY };
    expect(readGift(writeGift(complete))).toEqual(complete);
  });

  it('weist Beschädigtes und Untergeschobenes ab', () => {
    for (const change of [
      { format: 'beetzeit' },
      { version: 2 },
      { id: '../garten' },
      { to: 7 },
      { region: { name: 'Nirgendwo' } },
      { garden: {} },
    ]) {
      expect(readChanged(change)).toThrow(GardenFileError);
    }
  });

  it('steckt so in der Seite, dass kein Text daraus zu Programm wird', () => {
    const element = giftElement(writeGift({ ...GIFT, words: '</script><script>alert(1)</script>' }));
    expect(element.match(/<\/?script/g)).toHaveLength(2);
  });
});

describe('Womit sich ein geschenkter Garten zeigt', () => {
  const second = { ...BED, id: 'zwei' };
  const garden: Garden = {
    beds: [BED, second],
    plantings: [
      aPlanting(),
      aPlanting({ id: 'b', bedId: 'zwei' }),
      aPlanting({ id: 'c', bedId: 'zwei', area: { x: 4, y: 0, w: 2, h: 2 } }),
    ],
  };

  it('nimmt das vollste Beet', () => {
    expect(showpiece(garden, 2027)).toEqual({ bedId: 'zwei', year: 2027 });
  });

  it('zeigt Jahre später das letzte Jahr, in dem etwas wuchs', () => {
    expect(showpiece(garden, 2090)?.year).toBe(2027);
    expect(showpiece(garden, 2020)?.year).toBe(2027);
    expect(showpiece(aGarden(), 2027)).toBeUndefined();
  });
});

describe('Wissen über den Garten', () => {
  it('bleibt in der Sicherung und zählt als Änderung', () => {
    expect(readGarden(writeGarden(FULL)).notes).toEqual(FULL.notes);
    expect(changedEntries({ ...FULL, notes: [] }, FULL)).toBe(2);
  });

  it('lässt sich ändern und löschen', () => {
    const changed = withNote(FULL, { id: 'n1', text: 'Bauschutt ist weg.' });
    expect(changed.notes?.map(({ text }) => text)).toEqual([
      'Bauschutt ist weg.',
      'Der Apfelbaum ist von 1974.',
    ]);
    expect(withoutNote(changed, 'n1').notes).toHaveLength(1);
  });

  it('überlebt das Beet, zu dem es gehört', () => {
    expect(removeBed(FULL, BED.id).notes?.[1]).toEqual({
      id: 'n2',
      text: 'Der Apfelbaum ist von 1974.',
      by: 'Uroma',
    });
  });
});
