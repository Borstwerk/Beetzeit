import type { Bed } from '../../domain/types';
import { bedDrawing } from '../bedDrawing';
import { button, h } from '../dom';

export type BedSize = Pick<Bed, 'cols' | 'rows' | 'depthCm'>;

interface PotSize extends BedSize {
  readonly label: string;
  readonly measure: string;
}

export const USUAL_POT: PotSize = {
  label: 'Großer Topf, Eimer',
  measure: '30 bis 50 cm',
  cols: 2,
  rows: 2,
  depthCm: 30,
};

/** Wer nicht messen mag, wählt, was ungefähr passt. */
const POT_SIZES: readonly PotSize[] = [
  { label: 'Kleiner Topf', measure: 'bis 30 cm', cols: 1, rows: 1, depthCm: 20 },
  USUAL_POT,
  { label: 'Kübel', measure: 'um 75 cm', cols: 3, rows: 3, depthCm: 40 },
  { label: 'Balkonkasten', measure: '100 cm lang', cols: 4, rows: 1, depthCm: 15 },
];

/** Übliche Gefäße zum Antippen. Die Maße lassen sich danach noch ändern. */
export function createPotSizes(onChoose: (size: BedSize) => void): HTMLElement {
  return h(
    'fieldset',
    { class: 'shape-editor' },
    h('legend', {}, 'Was hast du ungefähr?'),
    h(
      'div',
      { class: 'shape-buttons pot-buttons' },
      ...POT_SIZES.map((size) => {
        const element = button('', 'shape-button', () => {
          onChoose(size);
        });
        element.append(
          bedDrawing({ cols: size.cols, rows: size.rows, kind: 'pot' }),
          size.label,
          h('span', { class: 'quiet' }, size.measure),
        );
        return element;
      }),
    ),
  );
}
