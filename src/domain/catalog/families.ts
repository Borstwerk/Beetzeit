import type { PlantFamily } from '../types';

const SBB = 'sbb-fruchtfolge';
const PRACTICE = 'praxis';

function family(
  name: string,
  breakYears: number,
  breakText: string,
  source: string,
  color: string,
): PlantFamily {
  return { name, breakYears, breakText, source, color };
}

/**
 * Anbaupausen, mit der botanischen Familie als Schlüssel. Angezeigt wird ein Name, unter dem sich auch
 * Anfänger etwas vorstellen können. Bei Spannen zählt der untere Wert, die Spanne steht im Text.
 */
export const FAMILIES: Readonly<Record<string, PlantFamily>> = {
  nachtschatten: family('Tomatenfamilie', 4, '4 Jahre', SBB, '#c8452f'),
  kreuzbluetler: family('Kohlfamilie', 4, '4–5 Jahre', SBB, '#4f7fb0'),
  kuerbis: family('Kürbisfamilie', 4, '4–5 Jahre', SBB, '#e08a2e'),
  schmetterling: family('Bohnenfamilie', 3, '3–4 Jahre, bei Erbsen 5–6 Jahre', SBB, '#5f9e4a'),
  dolden: family('Möhrenfamilie', 4, '4–5 Jahre', SBB, '#e8b23a'),
  korb: family('Salatfamilie', 3, '3 Jahre', SBB, '#9ab83c'),
  gaensefuss: family('Spinatfamilie', 3, '3–4 Jahre', SBB, '#a8366a'),
  lauch: family('Zwiebelfamilie', 4, '4 Jahre', SBB, '#b99bd1'),
  suessgraeser: family('Maisfamilie', 2, 'etwa 2 Jahre', PRACTICE, '#d9cc5a'),
  baldrian: family('Feldsalatfamilie', 2, 'etwa 2 Jahre', PRACTICE, '#3f8f7a'),
  lippen: family('Basilikumfamilie', 2, 'etwa 2 Jahre', PRACTICE, '#7d6fc0'),
  kapuzinerkresse: family('Kapuzinerkressefamilie', 0, 'keine nötig', PRACTICE, '#ec7a45'),
  raublatt: family('Borretschfamilie', 0, 'keine nötig', PRACTICE, '#4668c4'),
  wasserblatt: family('Phaceliafamilie', 0, 'keine nötig', PRACTICE, '#8d86c9'),
  rosen: family('Erdbeerfamilie', 4, 'etwa 4 Jahre', PRACTICE, '#e2607a'),
  winden: family('Süßkartoffelfamilie', 3, 'etwa 3 Jahre', PRACTICE, '#b85c8e'),
  knoeterich: family('Rhabarberfamilie', 2, 'etwa 2 Jahre', PRACTICE, '#b0574a'),
  quellkraut: family('Winterportulakfamilie', 0, 'keine nötig', PRACTICE, '#6bb08a'),
};
