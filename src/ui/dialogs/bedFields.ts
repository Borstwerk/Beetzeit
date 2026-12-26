import { CELL_CM } from '../../domain/garden';
import { DEEP_ENOUGH_CM, SHALLOW_DEPTHS } from '../../domain/soilDepth';
import type { Bed, BedCover, BedKind, ShallowDepth } from '../../domain/types';
import { h } from '../dom';
import { choices, field, selectOf } from './formParts';

const KIND_LABEL: Readonly<Record<BedKind, string>> = {
  raised: 'Hochbeet',
  ground: 'Beet am Boden',
  pot: 'Topf, Kübel oder Balkonkasten',
};
const DEPTH_HINT: Readonly<Record<BedKind, string>> = {
  raised:
    'Steck einen Stock hinein und miss nach. Ist das Beet unten offen, zählt die Gartenerde darunter mit.',
  ground: '',
  pot: 'Miss den Topf innen und zieh etwa 3 cm ab, denn bis zum Rand füllt man ihn nicht.',
};

const COVER_CHOICE: Readonly<Record<BedCover, string>> = {
  fleece: 'Vlies: leichtes Tuch über den Pflanzen',
  coldFrame: 'Frühbeet: Kasten mit durchsichtigem Deckel',
  greenhouse: 'Gewächshaus oder Folientunnel, ungeheizt',
};
const COVERS = Object.keys(COVER_CHOICE) as BedCover[];
const NO_COVER_HINT = 'Mit einem Schutz darf vieles früher ins Beet.';
const WARMTH_LOVERS = 'Gurken, Kürbisse und Zucchini warten trotzdem bis Mitte Mai.';
const COVER_HINT: Readonly<Record<BedCover, string>> = {
  fleece: `Salat und Radieschen dürfen etwa zwei Wochen früher hinein, Tomaten eine. ${WARMTH_LOVERS}`,
  coldFrame: `Salat und Radieschen dürfen etwa drei Wochen früher hinein, Tomaten zwei. ${WARMTH_LOVERS}`,
  greenhouse: `Salat und Radieschen dürfen etwa vier Wochen früher hinein, Tomaten drei. ${WARMTH_LOVERS}`,
};

type Size = Pick<Bed, 'cols' | 'rows'>;

interface KindField {
  readonly element: HTMLElement;
  readonly value: () => BedKind;
}

/** Hochbeet, Beet am Boden oder Topf. */
export function createKindField(initial: BedKind, onChange: (kind: BedKind) => void): KindField {
  const kinds = (Object.keys(KIND_LABEL) as BedKind[]).map((id) => {
    const input = h('input', { attributes: { type: 'radio', name: 'bed-kind' } });
    input.checked = id === initial;
    input.addEventListener('change', () => {
      onChange(id);
    });
    return { id, label: KIND_LABEL[id], input };
  });
  return {
    element: choices('Art', kinds),
    value: () => kinds.find(({ input }) => input.checked)?.id ?? initial,
  };
}

interface SizeFields {
  readonly element: HTMLElement;
  readonly show: (size: Size) => void;
}

/** Breite und Länge in Zentimetern. */
export function createSizeFields(initial: Size, limits: Size, onResize: (size: Size) => void): SizeFields {
  const width = sizeInput(initial.cols, limits.cols);
  const length = sizeInput(initial.rows, limits.rows);
  for (const input of [width, length]) {
    input.addEventListener('input', () => {
      // Beim Tippen steht zwischendurch auch Unfertiges im Feld.
      if (!width.validity.valid || !length.validity.valid) return;
      onResize({ cols: Number(width.value) / CELL_CM, rows: Number(length.value) / CELL_CM });
    });
  }
  return {
    element: h(
      'div',
      { class: 'field-row' },
      field('Breite in cm (West nach Ost)', width),
      field('Länge in cm (Nord nach Süd)', length),
    ),
    show: ({ cols, rows }) => {
      width.value = String(cols * CELL_CM);
      length.value = String(rows * CELL_CM);
    },
  };
}

interface DepthField {
  readonly element: HTMLElement;
  /** `undefined` heißt: tief genug für alles. */
  readonly value: () => ShallowDepth | undefined;
  readonly show: (depthCm: ShallowDepth | undefined) => void;
  readonly explainFor: (kind: BedKind) => void;
}

export function createDepthField(initial: ShallowDepth | undefined): DepthField {
  const select = selectOf(
    [
      { value: '', label: `${DEEP_ENOUGH_CM} cm oder tiefer` },
      ...SHALLOW_DEPTHS.toReversed().map((depth) => ({ value: String(depth), label: `etwa ${depth} cm` })),
    ],
    String(initial ?? ''),
  );
  const hint = h('span', { class: 'hint' });
  return {
    element: field('Wie tief ist die Erde?', select, hint),
    value: () => SHALLOW_DEPTHS.find((depth) => String(depth) === select.value),
    show: (depthCm) => {
      select.value = String(depthCm ?? '');
    },
    explainFor: (kind) => {
      hint.textContent = DEPTH_HINT[kind];
    },
  };
}

interface CoverField {
  readonly element: HTMLElement;
  readonly value: () => BedCover | undefined;
}

export function createCoverField(initial: BedCover | undefined): CoverField {
  const select = selectOf(
    [
      { value: '', label: 'Nein, es liegt im Freien' },
      ...COVERS.map((id) => ({ value: id, label: COVER_CHOICE[id] })),
    ],
    initial ?? '',
  );
  const hint = h('span', { class: 'hint' });
  const value = (): BedCover | undefined => COVERS.find((id) => id === select.value);
  const explain = (): void => {
    const chosen = value();
    hint.textContent = chosen ? COVER_HINT[chosen] : NO_COVER_HINT;
  };
  select.addEventListener('change', explain);
  explain();
  return { element: field('Schützt etwas das Beet vor Kälte?', select, hint), value };
}

function sizeInput(cells: number, maxCells: number): HTMLInputElement {
  const input = h('input', {
    attributes: {
      type: 'number',
      inputmode: 'numeric',
      min: String(CELL_CM),
      max: String(maxCells * CELL_CM),
      step: String(CELL_CM),
      value: String(cells * CELL_CM),
    },
  });
  input.required = true;
  return input;
}
