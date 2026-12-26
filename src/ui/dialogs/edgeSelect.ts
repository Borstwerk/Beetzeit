import { STONE_FIELDS, STONE_KINDS } from '../../domain/plantingStones';
import type { Bed, StoneFields, StoneKind } from '../../domain/types';
import { h } from '../dom';
import { field, selectOf } from './formParts';

/** Leer ohne Pflanzsteine. */
export type StoneBorder = Pick<Bed, 'stoneFields' | 'stoneKind'>;

interface EdgeSelect {
  readonly element: HTMLElement;
  readonly stones: StoneBorder;
}

const OTHER_EDGE = 'Holz, Metall oder etwas anderes';
const ROWS: Readonly<Record<StoneFields, string>> = {
  1: 'Pflanzsteine ringsum',
  2: 'Pflanzsteine ringsum und eine Reihe quer durch die Mitte',
  3: 'Pflanzsteine ringsum und zwei Reihen quer',
  4: 'Pflanzsteine ringsum und drei Reihen quer',
};
const ONE_OPENING = 'Eckig, etwa 50 × 25 cm, eine Öffnung';
const KINDS: Readonly<Record<StoneKind, string>> = {
  divided: 'Eckig, etwa 50 × 25 cm, zwei Öffnungen wie eine 8',
  large: 'Eckig und groß, etwa 60 × 40 cm',
  round: 'Rund, etwa 40 bis 50 cm',
  halfRound: 'Halbrund, etwa 40 × 35 cm',
};
const HINT =
  'Pflanzsteine sind hohle Steine mit Erde darin. Miss das Beet außen, samt den Steinen. In die Steine selbst ' +
  'kommt nur Kleines wie Kräuter, Salat und Blumen.';

/** Fragt, woraus der Rand eines Hochbeets ist, und bei Pflanzsteinen auch, wie sie aussehen. */
export function createEdgeSelect(initial: StoneBorder, onChange: () => void): EdgeSelect {
  const rows = selectOf(
    [
      { value: '', label: OTHER_EDGE },
      ...STONE_FIELDS.map((fields) => ({ value: String(fields), label: ROWS[fields] })),
    ],
    String(initial.stoneFields ?? ''),
  );
  const kinds = selectOf(
    [{ value: '', label: ONE_OPENING }, ...STONE_KINDS.map((kind) => ({ value: kind, label: KINDS[kind] }))],
    initial.stoneKind ?? '',
  );
  const chosen = (): StoneBorder => {
    const stoneFields = STONE_FIELDS.find((fields) => String(fields) === rows.value);
    const stoneKind = STONE_KINDS.find((kind) => kind === kinds.value);
    return stoneFields ? { stoneFields, ...(stoneKind ? { stoneKind } : {}) } : {};
  };
  const hint = h('span', { class: 'hint' });
  const kindField = field('Welche Steine sind es?', kinds);
  const explain = (): void => {
    const hasStones = chosen().stoneFields !== undefined;
    hint.textContent = hasStones ? HINT : '';
    kindField.hidden = !hasStones;
  };
  for (const select of [rows, kinds]) {
    select.addEventListener('change', () => {
      explain();
      onChange();
    });
  }
  explain();
  return {
    element: h('div', { class: 'edge-fields' }, field('Woraus ist der Rand?', rows, hint), kindField),
    get stones() {
      return chosen();
    },
  };
}
