import { toIsoDate } from '../domain/calendar';
import { GardenFileError, readGarden, readPhotos, writeGarden, type Photos } from '../domain/gardenFile';
import { readGift } from '../domain/gift';
import { photoIdsIn } from '../domain/journal';
import type { Garden, GardenDay } from '../domain/types';
import { downloadFile } from './download';
import type { PhotoStore } from './photoStore';
import { giftTextIn } from './receivedGift';

/** Bietet den Garten samt Fotos als Datei zum Speichern an. Gibt zurück, ob alle Fotos dabei sind. */
export async function downloadBackup(garden: Garden, today: GardenDay, store: PhotoStore): Promise<boolean> {
  const ids = photoIdsIn(garden);
  const photos = await collectPhotos(ids, store);
  downloadFile(`beetzeit-${toIsoDate(today)}.json`, writeGarden(garden, photos), 'application/json');
  return Object.keys(photos).length === ids.length;
}

interface Backup {
  readonly garden: Garden;
  readonly photos: Photos;
}

export async function readBackup(file: File): Promise<Backup> {
  const text = await file.text();
  if (isPage(text)) return gardenInPage(text);
  return { garden: readGarden(text), photos: readPhotos(text) };
}

function isPage(text: string): boolean {
  return text.trimStart().startsWith('<');
}

/** Ein verschenkter Garten steckt in einer ganzen Seite. So lässt er sich auch in ein neueres Beetzeit holen. */
function gardenInPage(html: string): Backup {
  const text = giftTextIn(new DOMParser().parseFromString(html, 'text/html'));
  if (!text) throw new GardenFileError('In dieser Datei steckt kein Garten.');
  return readGift(text);
}

export async function collectPhotos(ids: readonly string[], store: PhotoStore): Promise<Photos> {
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
