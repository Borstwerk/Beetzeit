import { receivedGift } from './receivedGift';

type SettingKey = `beetzeit.${string}`;

/**
 * Jede verschenkte Datei hat ihren eigenen Speicher. Chrome wirft alle Dateien auf der Festplatte in einen Topf, und
 * ohne das überschriebe ein Geschenk den Garten, den jemand schon hat.
 */
export function storageName(name: `beetzeit${string}`): string {
  const gift = receivedGift();
  return gift ? name.replace('beetzeit', `beetzeit.geschenk.${gift.id}`) : name;
}

/** Liest eine Einstellung. Leer, wenn es keine gibt oder der Browser das Speichern verbietet. */
export function readSetting(key: SettingKey): string {
  try {
    return window.localStorage.getItem(storageName(key)) ?? '';
  } catch {
    return '';
  }
}

/** Speichert eine Einstellung, `undefined` löscht sie. */
export function writeSetting(key: SettingKey, text: string | undefined): void {
  try {
    if (text === undefined) window.localStorage.removeItem(storageName(key));
    else window.localStorage.setItem(storageName(key), text);
  } catch (error) {
    // Ohne Speicher gilt die Einstellung bis zum Schließen der Seite. Dass nichts gespeichert wird, steht schon im Kopf.
    console.error('Speichern nicht möglich', error);
  }
}
