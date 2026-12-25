import { describe, expect, it } from 'vitest';
import { changedEntries } from '../src/app/backupReminder';
import { readGarden, writeGarden } from '../src/domain/gardenFile';
import { aGarden, aPlanting } from './builders';

describe('Erinnerung ans Sichern', () => {
  const tomato = aPlanting();

  it('zählt Neues und Geändertes, aber nichts Entferntes', () => {
    const later = { ...tomato, to: tomato.to + 1 };
    expect(changedEntries(aGarden(), aGarden(tomato, aPlanting()))).toBe(2);
    expect(changedEntries(aGarden(tomato), aGarden(later))).toBe(1);
    expect(changedEntries(aGarden(tomato), aGarden())).toBe(0);
  });

  it('zählt denselben Garten nach dem Laden nicht neu', () => {
    const garden = aGarden(tomato);
    expect(changedEntries(garden, readGarden(writeGarden(garden)))).toBe(0);
  });
});
