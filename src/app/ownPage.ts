import { giftElement } from './receivedGift';

/** So kennzeichnet `tools/singleFile.ts`, was zu Beetzeit gehört. Erweiterungen im Browser hängen gern eigenes dazu. */
const OWN_PARTS = 'meta, title, [data-beetzeit]';

/**
 * Beetzeit noch einmal als Datei, mit einem Garten darin. Die Seite liest sich dafür selbst aus, denn von der Festplatte
 * darf sie nichts laden. Fehlt beim Entwickeln, wo das Programm nicht in der Seite steckt.
 */
export function pageWithGift(gift: string): string | undefined {
  if (!document.head.querySelector('script[data-beetzeit]')) return undefined;
  const head = [...document.head.querySelectorAll(OWN_PARTS)].map(({ outerHTML }) => outerHTML);
  const hint = document.querySelector('noscript')?.outerHTML ?? '';
  return [
    '<!doctype html>',
    `<html lang="${document.documentElement.lang}">`,
    `<head>${head.join('\n')}</head>`,
    `<body><div id="app"></div>${hint}${giftElement(gift)}</body>`,
    '</html>',
  ].join('\n');
}
