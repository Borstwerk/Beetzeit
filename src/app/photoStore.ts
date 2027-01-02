import { storageName } from './browserStorage';

const STORE = 'fotos';

/**
 * Fotos fürs Tagebuch, im Browser gespeichert. Der übliche Speicher fasst nur wenige Megabyte, deshalb liegen sie
 * in einer eigenen kleinen Datenbank. Nichts davon verlässt das Gerät.
 */
export class PhotoStore {
  private database: Promise<IDBDatabase> | undefined;

  async add(id: string, photo: string): Promise<void> {
    await this.run('readwrite', (photos) => photos.put(photo, id));
  }

  async find(id: string): Promise<string | undefined> {
    const photo: unknown = await this.run('readonly', (photos) => photos.get(id));
    return typeof photo === 'string' ? photo : undefined;
  }

  /** Räumt auf, was in keinem Eintrag mehr vorkommt. */
  async keepOnly(ids: readonly string[]): Promise<void> {
    const wanted = new Set<IDBValidKey>(ids);
    const known = await this.run('readonly', (photos) => photos.getAllKeys());
    for (const id of known) if (!wanted.has(id)) await this.run('readwrite', (photos) => photos.delete(id));
  }

  /** Erst wenn die Transaktion abgeschlossen ist, ist wirklich gespeichert. */
  private async run<T>(
    mode: IDBTransactionMode,
    action: (photos: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    this.database ??= openDatabase();
    const transaction = (await this.database).transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    return new Promise((resolve, reject) => {
      const fail = (): void => {
        reject(transaction.error ?? new Error('Der Fotospeicher antwortet nicht.'));
      };
      transaction.oncomplete = () => {
        resolve(request.result);
      };
      transaction.onerror = fail;
      transaction.onabort = fail;
    });
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(storageName('beetzeit'), 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error('Der Fotospeicher lässt sich nicht öffnen.'));
    };
  });
}
