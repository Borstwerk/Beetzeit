import { toIsoDate } from '../domain/calendar';
import { readGarden, writeGarden } from '../domain/gardenFile';
import type { Garden, GardenDay } from '../domain/types';

/** Bietet den Garten als Datei zum Speichern an. */
export function downloadBackup(garden: Garden, today: GardenDay): void {
  const url = URL.createObjectURL(new Blob([writeGarden(garden)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `beetzeit-${toIsoDate(today)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function readBackup(file: File): Promise<Garden> {
  return readGarden(await file.text());
}
