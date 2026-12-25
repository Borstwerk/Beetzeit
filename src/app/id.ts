/** Zufällige Kennung. `crypto.randomUUID` gibt es nur über HTTPS, dies funktioniert auch im Heimnetz. */
export function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return Array.from(bytes, (byte) => byte.toString(36).padStart(2, '0')).join('');
}
