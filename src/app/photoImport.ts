/** Reicht für den ganzen Bildschirm und hält die Sicherungsdatei klein. */
const LONGEST_SIDE = 1280;
const QUALITY = 0.8;

/**
 * Verkleinert ein Foto und gibt es als JPEG zurück – oder `undefined`, wenn der Browser das Bildformat nicht kennt.
 * Beim Neuzeichnen fallen auch Aufnahmeort und Kameradaten weg.
 */
export async function importPhoto(file: File): Promise<string | undefined> {
  const image = await window.createImageBitmap(file).catch(() => undefined);
  if (!image) return undefined;
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  if (!context) return undefined;
  // Durchsichtiges würde in einem JPEG schwarz.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL('image/jpeg', QUALITY);
}
