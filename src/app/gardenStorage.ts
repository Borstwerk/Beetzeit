import { GardenFileError, readGarden, writeGarden } from '../domain/gardenFile';
import type { Garden } from '../domain/types';
import { storageName } from './browserStorage';

const KEY = storageName('beetzeit.garten');
/** Hierhin wandert ein unlesbarer Stand, statt beim nächsten Speichern überschrieben zu werden. */
const RESCUE_KEY = storageName('beetzeit.garten.unlesbar');

type StoredGarden =
  | { readonly kind: 'none' }
  | { readonly kind: 'garden'; readonly garden: Garden }
  | { readonly kind: 'unreadable' };

/** Speichert den Garten im Browser. Nichts davon verlässt das Gerät. */
export class GardenStorage {
  constructor(private readonly storage: Storage) {}

  load(): StoredGarden {
    const text = this.storage.getItem(KEY);
    if (text === null) return { kind: 'none' };
    try {
      return { kind: 'garden', garden: readGarden(text) };
    } catch (error) {
      if (!(error instanceof GardenFileError)) throw error;
      this.storage.setItem(RESCUE_KEY, text);
      return { kind: 'unreadable' };
    }
  }

  save(garden: Garden): void {
    this.storage.setItem(KEY, writeGarden(garden));
  }

  clear(): void {
    this.storage.removeItem(KEY);
  }

  /** Meldet, wenn der Garten in einem anderen Tab geändert wurde. */
  onExternalChange(listener: () => void): void {
    window.addEventListener('storage', (event) => {
      if (event.key === KEY) listener();
    });
  }
}
