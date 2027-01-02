import { GardenFileError } from '../domain/gardenFile';
import { readGift, type Gift } from '../domain/gift';

/** Kennung des Elements, in dem ein verschenkter Garten steckt. */
const ELEMENT_ID = 'geschenk';

type Received =
  { readonly kind: 'none' } | { readonly kind: 'gift'; readonly gift: Gift } | { readonly kind: 'damaged' };

let received: Received | undefined;

/** Der Garten, der in dieser Datei mitkam. Er ändert sich nie, gelesen wird er deshalb nur einmal. */
export function receivedGift(): Gift | undefined {
  received ??= read();
  return received.kind === 'gift' ? received.gift : undefined;
}

export function isGiftDamaged(): boolean {
  received ??= read();
  return received.kind === 'damaged';
}

/** Verpackt den Text so, dass nichts darin als Teil der Seite gelten kann. */
export function giftElement(text: string): string {
  return `<script type="application/json" id="${ELEMENT_ID}">${text.replaceAll('<', '\\u003c')}</script>`;
}

export function giftTextIn(page: Document): string {
  return page.getElementById(ELEMENT_ID)?.textContent ?? '';
}

function read(): Received {
  // Die Regeltests laufen ohne Seite.
  const text = typeof document === 'undefined' ? '' : giftTextIn(document);
  if (!text) return { kind: 'none' };
  try {
    return { kind: 'gift', gift: readGift(text) };
  } catch (error) {
    if (!(error instanceof GardenFileError)) throw error;
    return { kind: 'damaged' };
  }
}
