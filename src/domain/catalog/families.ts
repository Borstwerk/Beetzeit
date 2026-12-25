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

/** Anbaupausen: bei Spannen zählt der untere Wert, die Spanne steht im Text. */
export const FAMILIES: Readonly<Record<string, PlantFamily>> = {
  nachtschatten: family('Nachtschattengewächse', 4, '4 Jahre', SBB, '#c8452f'),
  kreuzbluetler: family('Kreuzblütler', 4, '4–5 Jahre', SBB, '#4f7fb0'),
  kuerbis: family('Kürbisgewächse', 4, '4–5 Jahre', SBB, '#e08a2e'),
  schmetterling: family('Schmetterlingsblütler', 3, '3–4 Jahre, Erbse 5–6 Jahre', SBB, '#5f9e4a'),
  dolden: family('Doldenblütler', 4, '4–5 Jahre', SBB, '#e8b23a'),
  korb: family('Korbblütler', 3, '3 Jahre', SBB, '#9ab83c'),
  gaensefuss: family('Gänsefußgewächse', 3, '3–4 Jahre', SBB, '#a8366a'),
  lauch: family('Lauchgewächse', 4, '4 Jahre', SBB, '#b99bd1'),
  suessgraeser: family('Süßgräser', 2, '2 Jahre (Richtwert)', PRACTICE, '#d9cc5a'),
  baldrian: family('Baldriangewächse', 2, '2 Jahre (Richtwert)', PRACTICE, '#3f8f7a'),
  lippen: family('Lippenblütler', 2, '2 Jahre (Richtwert)', PRACTICE, '#7d6fc0'),
  kapuzinerkresse: family('Kapuzinerkressengewächse', 0, 'keine nötig', PRACTICE, '#ec7a45'),
  raublatt: family('Raublattgewächse', 0, 'keine nötig', PRACTICE, '#4668c4'),
  wasserblatt: family('Wasserblattgewächse', 0, 'keine nötig', PRACTICE, '#8d86c9'),
  rosen: family('Rosengewächse', 4, '4 Jahre (Richtwert)', PRACTICE, '#e2607a'),
  winden: family('Windengewächse', 3, '3 Jahre (Richtwert)', PRACTICE, '#b85c8e'),
  knoeterich: family('Knöterichgewächse', 2, '2 Jahre (Richtwert)', PRACTICE, '#b0574a'),
  quellkraut: family('Quellkrautgewächse', 0, 'keine nötig', PRACTICE, '#6bb08a'),
};
