import type { StoneFields } from '../../domain/types';
import { STONE_FIELDS } from '../../domain/plantingStones';
import { h } from '../dom';

export interface EdgeSelect {
  readonly element: HTMLElement;
  /** `undefined` ohne Pflanzsteine. */
  readonly stoneFields: StoneFields | undefined;
}

const OTHER_EDGE = 'Holz, Metall oder etwas anderes';
const CHOICE: Readonly<Record<StoneFields, string>> = {
  1: 'Pflanzsteine ringsum',
  2: 'Pflanzsteine ringsum und eine Reihe quer durch die Mitte',
  3: 'Pflanzsteine ringsum und zwei Reihen quer',
  4: 'Pflanzsteine ringsum und drei Reihen quer',
};
const HINT =
  'Pflanzsteine sind hohle Steine mit Erde darin. Miss das Beet außen, samt den Steinen. In die Steine selbst ' +
  'kommt nur Kleines wie Kräuter, Salat und Blumen.';

/** Fragt, woraus der Rand eines Hochbeets ist. */
export function createEdgeSelect(initial: StoneFields | undefined, onChange: () => void): EdgeSelect {
  const select = h(
    'select',
    {},
    h('option', { attributes: { value: '' } }, OTHER_EDGE),
    ...STONE_FIELDS.map((fields) => h('option', { attributes: { value: String(fields) } }, CHOICE[fields])),
  );
  select.value = String(initial ?? '');
  const chosen = (): StoneFields | undefined =>
    STONE_FIELDS.find((fields) => String(fields) === select.value);
  const hint = h('span', { class: 'hint' });
  const explain = (): void => {
    hint.textContent = chosen() ? HINT : '';
  };
  select.addEventListener('change', () => {
    explain();
    onChange();
  });
  explain();
  return {
    element: h('label', { class: 'field' }, 'Woraus ist der Rand?', select, hint),
    get stoneFields() {
      return chosen();
    },
  };
}
