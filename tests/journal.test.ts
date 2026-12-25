import { describe, expect, it } from 'vitest';
import { changedEntries } from '../src/app/backupReminder';
import { removeBed } from '../src/domain/garden';
import { readGarden, readPhotos, writeGarden } from '../src/domain/gardenFile';
import {
  harvestIn,
  journalOf,
  latestFirst,
  photoIdsIn,
  withEntry,
  withoutEntry,
} from '../src/domain/journal';
import type { Garden, JournalEntry } from '../src/domain/types';
import { harvestText } from '../src/ui/wording';
import { BED, aGarden, on } from './builders';

const PHOTO = `data:image/jpeg;base64,${'A'.repeat(1_000_000)}==`;

function anEntry(overrides: Partial<JournalEntry> = {}): JournalEntry {
  return { id: 'e1', day: on(3, 8), text: 'Erste reife Tomate', ...overrides };
}

function gardenWith(...journal: readonly JournalEntry[]): Garden {
  return { ...aGarden(), journal };
}

describe('Tagebuch', () => {
  it('legt Einträge an, ersetzt und löscht sie', () => {
    const written = withEntry(aGarden(), anEntry());
    expect(journalOf(written)).toEqual([anEntry()]);
    const changed = withEntry(written, anEntry({ text: 'Doch die zweite' }));
    expect(journalOf(changed).map(({ text }) => text)).toEqual(['Doch die zweite']);
    expect(journalOf(withoutEntry(changed, 'e1'))).toEqual([]);
  });

  it('zeigt Neues zuerst, am selben Tag das zuletzt Geschriebene', () => {
    const entries = [
      anEntry({ id: 'a' }),
      anEntry({ id: 'b' }),
      anEntry({ id: 'c', day: on(1, 9) }),
      anEntry({ id: 'd', day: on(1, 7) }),
    ];
    expect(latestFirst(entries).map(({ id }) => id)).toEqual(['c', 'b', 'a', 'd']);
  });

  it('zählt die Ernte je Pflanze und Jahr zusammen, Gewicht und Stück getrennt', () => {
    const grams = (amount: number) => ({ plantId: 'tomate', harvest: { amount, unit: 'gram' } }) as const;
    const entries = [
      anEntry(grams(800)),
      anEntry({ ...grams(450), day: on(10, 8) }),
      anEntry({ plantId: 'tomate', harvest: { amount: 6, unit: 'piece' }, day: on(12, 8) }),
      anEntry({ ...grams(5000), day: on(3, 8, 2026) }),
      anEntry({ plantId: 'zucchini', harvest: { amount: 2, unit: 'piece' }, day: on(1, 7) }),
      anEntry({ plantId: 'moehre' }),
    ];
    expect(harvestIn(entries, 2027)).toEqual([
      { plantId: 'zucchini', harvests: [{ amount: 2, unit: 'piece' }] },
      {
        plantId: 'tomate',
        harvests: [
          { amount: 1250, unit: 'gram' },
          { amount: 6, unit: 'piece' },
        ],
      },
    ]);
  });

  it('schreibt Mengen so, wie man sie sagt', () => {
    expect(harvestText({ amount: 450, unit: 'gram' })).toBe('450 g');
    expect(harvestText({ amount: 1250, unit: 'gram' })).toBe('1,25 kg');
    expect(harvestText({ amount: 6, unit: 'piece' })).toBe('6 Stück');
  });

  it('bleibt erhalten, wenn das Beet gelöscht wird', () => {
    const garden = gardenWith(anEntry({ plantId: 'tomate', bedId: BED.id }));
    expect(journalOf(removeBed(garden, BED.id))).toEqual([anEntry({ plantId: 'tomate' })]);
  });
});

describe('Tagebuch in der Sicherung', () => {
  const full = anEntry({
    plantId: 'tomate',
    bedId: BED.id,
    harvest: { amount: 450, unit: 'gram' },
    photoIds: ['foto1'],
  });
  const garden = gardenWith(full, anEntry({ id: 'e2', text: '' }));

  it('kommt mit Fotos genauso wieder heraus', () => {
    const text = writeGarden(garden, { foto1: PHOTO });
    expect(readGarden(text)).toEqual(garden);
    expect(readPhotos(text)).toEqual({ foto1: PHOTO });
    expect(photoIdsIn(garden)).toEqual(['foto1']);
  });

  it('fehlt in älteren Sicherungen, ohne zu stören', () => {
    const text = writeGarden(aGarden());
    expect(text).not.toContain('journal');
    expect(readGarden(text)).toEqual(aGarden());
    expect(readPhotos(text)).toEqual({});
  });

  it('zählt bei der Erinnerung ans Sichern mit', () => {
    expect(changedEntries(aGarden(), garden)).toBe(2);
  });

  it.each([
    ['unbekanntes Beet', { bedId: 'weg' }],
    ['unbekannte Einheit', { harvest: { amount: 1, unit: 'eimer' } }],
    ['krumme Menge', { harvest: { amount: 0.5, unit: 'gram' } }],
    ['fehlender Text', { text: 7 }],
  ])('weist ab: %s', (_, change) => {
    const file = JSON.parse(writeGarden(garden)) as { journal: object[] };
    file.journal[0] = { ...file.journal[0], ...change };
    expect(() => readGarden(JSON.stringify(file))).toThrow('beschädigt');
  });

  it.each(['https://example.org/bild.jpg', 'data:text/html;base64,AAAA', 'data:image/svg+xml;base64,AAAA'])(
    'lässt als Foto nichts anderes zu: %s',
    (photo) => {
      const text = writeGarden(garden, { foto1: photo });
      expect(() => readPhotos(text)).toThrow('beschädigt');
    },
  );
});
