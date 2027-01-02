/** Bietet einen Text als Datei zum Speichern an. */
export function downloadFile(name: string, text: string, type: string): void {
  downloadBlob(name, new Blob([text], { type }));
}

/** Ohne Zeichen, die Windows in Dateinamen verbietet. */
export function fileNameOf(text: string): string {
  return text.replace(/[\\/:*?"<>|]/g, '').trim();
}

const KEEP_MS = 60_000;

export function downloadBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Manche Browser lesen die Datei erst nach dem Klick.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, KEEP_MS);
}
