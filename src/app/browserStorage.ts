/** Liest eine Einstellung. Leer, wenn es keine gibt oder der Browser das Speichern verbietet. */
export function readSetting(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

/** Speichert eine Einstellung, `undefined` löscht sie. */
export function writeSetting(key: string, text: string | undefined): void {
  try {
    if (text === undefined) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, text);
  } catch (error) {
    // Ohne Speicher gilt die Einstellung bis zum Schließen der Seite. Dass nichts gespeichert wird, steht schon im Kopf.
    console.error('Speichern nicht möglich', error);
  }
}
