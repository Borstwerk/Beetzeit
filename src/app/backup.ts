import { toIsoDate } from '../domain/calendar';
import { readGarden, readPhotos, writeGarden, type Photos } from '../domain/gardenFile';
import { photoIdsIn } from '../domain/journal';
import type { Garden, GardenDay } from '../domain/types';
import type { PhotoStore } from './photoStore';

/** Bietet den Garten samt Fotos als Datei zum Speichern an. Gibt zurück, ob alle Fotos dabei sind. */
export async function downloadBackup(garden: Garden, today: GardenDay, store: PhotoStore): Promise<boolean> {
  const ids = photoIdsIn(garden);
  const photos = await collectPhotos(ids, store);
  const url = URL.createObjectURL(new Blob([writeGarden(garden, photos)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `beetzeit-${toIsoDate(today)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  return Object.keys(photos).length === ids.length;
}

export interface Backup {
  readonly garden: Garden;
  readonly photos: Photos;
}

export async function readBackup(file: File): Promise<Backup> {
  const text = await file.text();
  return { garden: readGarden(text), photos: readPhotos(text) };
}

async function collectPhotos(ids: readonly string[], store: PhotoStore): Promise<Photos> {
  const photos: Record<string, string> = {};
  try {
    for (const id of ids) {
      const photo = await store.find(id);
      if (photo) photos[id] = photo;
    }
  } catch (error) {
    // Ohne Fotos ist die Sicherung immer noch besser als keine.
    console.error('Fotos nicht lesbar', error);
  }
  return photos;
}
