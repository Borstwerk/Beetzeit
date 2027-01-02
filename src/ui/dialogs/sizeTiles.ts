import { measuresOf } from '../../domain/bedMeasures';
import type { Bed, BedKind, BedMeasures } from '../../domain/types';
import { bedDrawing } from '../bedDrawing';
import { button, h } from '../dom';

export type BedSize = Pick<Bed, 'cols' | 'rows'> & { readonly depthCm?: Bed['depthCm'] | undefined };

interface UsualSize extends BedSize {
  readonly label: string;
  readonly measure: string;
}

export const USUAL_POT: UsualSize = {
  label: 'Großer Topf, Eimer',
  measure: '30 bis 50 cm',
  cols: 2,
  rows: 2,
  depthCm: 30,
};

const POT_SIZES: readonly UsualSize[] = [
  { label: 'Kleiner Topf', measure: 'bis 30 cm', cols: 1, rows: 1, depthCm: 20 },
  USUAL_POT,
  { label: 'Kübel', measure: 'um 75 cm', cols: 3, rows: 3, depthCm: 40 },
  { label: 'Balkonkasten', measure: '100 cm lang', cols: 4, rows: 1, depthCm: 15 },
];

const BED_SIZES: readonly UsualSize[] = [
  { label: 'Klein', measure: '1 × 1 Meter', cols: 4, rows: 4 },
  { label: 'Mittel', measure: '2 × 1 Meter', cols: 8, rows: 4 },
  { label: 'Lang', measure: '3 × 1 Meter', cols: 12, rows: 4 },
  { label: 'Groß', measure: '4 × 2 Meter', cols: 16, rows: 8 },
];

interface SizeTiles {
  readonly element: HTMLElement;
  /** Hebt die Größe hervor, die gerade eingetragen ist. */
  readonly show: (measures: BedMeasures) => void;
}

interface SizeChoice {
  readonly elements: readonly HTMLElement[];
  readonly show: SizeTiles['show'];
  /** Zeigt die Größen, die es für diese Art gibt. */
  readonly showFor: (kind: BedKind) => void;
}

/** Ein vorhandenes Beet hat schon seine Maße, deshalb gibt es die Beetgrößen nur beim Anlegen. */
export function createSizeChoice(isNew: boolean, onChoose: (size: BedSize) => void): SizeChoice {
  const pots = createSizeTiles(POT_SIZES, 'pot', onChoose);
  const beds = createSizeTiles(BED_SIZES, 'raised', onChoose);
  return {
    elements: isNew ? [pots.element, beds.element] : [pots.element],
    show: (measures) => {
      pots.show(measures);
      beds.show(measures);
    },
    showFor: (kind) => {
      pots.element.hidden = kind !== 'pot';
      beds.element.hidden = kind === 'pot';
    },
  };
}

/** Übliche Größen zum Antippen, für alle, die nicht messen mögen. Die Maße lassen sich danach noch ändern. */
function createSizeTiles(
  sizes: readonly UsualSize[],
  kind: BedKind,
  onChoose: (size: BedSize) => void,
): SizeTiles {
  const tiles = sizes.map((size) => {
    const element = button('', 'shape-button', () => {
      onChoose(size);
    });
    element.append(
      bedDrawing({ cols: size.cols, rows: size.rows, kind }),
      size.label,
      h('span', { class: 'quiet' }, size.measure),
    );
    return { element, measures: measuresOf(size) };
  });
  return {
    element: h(
      'fieldset',
      { class: 'shape-editor' },
      h('legend', {}, 'Was hast du ungefähr?'),
      h('div', { class: 'shape-buttons size-tiles' }, ...tiles.map(({ element }) => element)),
    ),
    show: ({ width, length }) => {
      for (const { element, measures } of tiles) {
        const isChosen = measures.width === width && measures.length === length;
        element.setAttribute('aria-pressed', String(isChosen));
      }
    },
  };
}
