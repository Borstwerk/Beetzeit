import { yearOf } from './calendar';
import type { Garden, Harvest, JournalEntry } from './types';

export function journalOf({ journal }: Garden): readonly JournalEntry[] {
  return journal ?? [];
}

/** Neuestes zuerst. Am selben Tag steht oben, was zuletzt dazukam. */
export function latestFirst(entries: readonly JournalEntry[]): JournalEntry[] {
  return entries.toReversed().sort((a, b) => b.day - a.day);
}

/** Legt den Eintrag an oder ersetzt den mit derselben Kennung. */
export function withEntry(garden: Garden, entry: JournalEntry): Garden {
  const journal = journalOf(garden);
  const isKnown = journal.some(({ id }) => id === entry.id);
  return {
    ...garden,
    journal: isKnown ? journal.map((other) => (other.id === entry.id ? entry : other)) : [...journal, entry],
  };
}

export function withoutEntry(garden: Garden, entryId: string): Garden {
  return { ...garden, journal: journalOf(garden).filter(({ id }) => id !== entryId) };
}

/** Nimmt ein Beet aus allen Einträgen, etwa weil es gelöscht wird. */
export function withoutBed(garden: Garden, bedId: string): Pick<Garden, 'journal'> {
  if (!garden.journal) return {};
  return {
    journal: garden.journal.map((entry) => {
      const { bedId: home, ...rest } = entry;
      return home === bedId ? rest : entry;
    }),
  };
}

export interface PlantHarvest {
  readonly plantId: string;
  /** Gewogenes und Gezähltes lässt sich nicht zusammenrechnen, deshalb höchstens eine Angabe je Einheit. */
  readonly harvests: readonly Harvest[];
}

/** Was ein Gartenjahr gebracht hat, in der Reihenfolge der ersten Ernte. */
export function harvestIn(entries: readonly JournalEntry[], year: number): PlantHarvest[] {
  const totals = new Map<string, Map<Harvest['unit'], number>>();
  for (const { day, plantId, harvest } of entries.toSorted((a, b) => a.day - b.day)) {
    if (!plantId || !harvest || yearOf(day) !== year) continue;
    const units = totals.get(plantId) ?? new Map<Harvest['unit'], number>();
    units.set(harvest.unit, (units.get(harvest.unit) ?? 0) + harvest.amount);
    totals.set(plantId, units);
  }
  return [...totals].map(([plantId, units]) => ({
    plantId,
    harvests: [...units].map(([unit, amount]) => ({ unit, amount })),
  }));
}

export function photoIdsIn(garden: Garden): string[] {
  return journalOf(garden).flatMap(({ photoIds }) => photoIds ?? []);
}
