import { notesOf } from '../domain/gardenNotes';
import { journalOf } from '../domain/journal';
import { ownPlantsOf } from '../domain/ownPlants';
import type { Garden } from '../domain/types';
import { readSetting, writeSetting } from './browserStorage';
import { EXAMPLE_GARDEN } from './exampleGarden';
import type { AppState, Store } from './state';

const KEY = 'beetzeit.ungesichert';
/** So viele neue oder geänderte Einträge wären ärgerlich zu verlieren. Ein fertiger Plan allein hat 20 bis 30. */
const MANY_CHANGES = 40;

/** Ohne Angabe wurde dieser Garten noch nie gesichert. Dann zählt alles, was darin steht. */
export function loadUnsecuredChanges(garden: Garden): number {
  const text = readSetting(KEY);
  return /^\d+$/.test(text) ? Number(text) : changedEntries(EXAMPLE_GARDEN, garden);
}

export function needsBackup({ garden, unsecuredChanges }: AppState): boolean {
  return garden !== EXAMPLE_GARDEN && unsecuredChanges >= MANY_CHANGES;
}

/** Zählt mit, was seit der letzten Sicherungsdatei dazugekommen ist. */
export function connectBackupReminder(store: Store): void {
  store.subscribe((state, previous) => {
    if (state.unsecuredChanges !== previous.unsecuredChanges) {
      writeSetting(KEY, String(state.unsecuredChanges));
    }
    if (state.garden === previous.garden) return;
    const changes = changedEntries(previous.garden, state.garden);
    if (changes > 0) store.update({ unsecuredChanges: state.unsecuredChanges + changes });
  });
}

/** Wie viele Beete, Pflanzungen, eigene Pflanzen, Tagebucheinträge und Notizen neu sind oder anders aussehen als vorher. */
export function changedEntries(before: Garden, after: Garden): number {
  const entries = (garden: Garden): string[] =>
    [
      ...garden.beds,
      ...garden.plantings,
      ...ownPlantsOf(garden),
      ...journalOf(garden),
      ...notesOf(garden),
    ].map((entry) => JSON.stringify(entry));
  const known = new Set(entries(before));
  return entries(after).filter((entry) => !known.has(entry)).length;
}
