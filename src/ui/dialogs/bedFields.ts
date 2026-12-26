import { MEASURE_LIMITS, measuredField, measuresOf, parseMeasure } from '../../domain/bedMeasures';
import { DEEP_ENOUGH_CM, SHALLOW_DEPTHS } from '../../domain/soilDepth';
import type { Bed, BedCover, BedKind, BedMeasures, ShallowDepth } from '../../domain/types';
import { h } from '../dom';
import { measuresText } from '../wording';
import { choices, field, selectOf } from './formParts';

const NO_MEASURE = `Trag hier ein Maß zwischen ${MEASURE_LIMITS.min} und ${MEASURE_LIMITS.max} cm ein.`;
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
  readonly value: () => BedMeasures;
  readonly show: (measures: BedMeasures) => void;
  /** Sagt dazu, womit der Plan rechnet, wenn das gemessene Maß nicht genau auf die Felder passt. */
  readonly explain: (planned: Pick<Bed, 'cols' | 'rows'>) => void;
}

/** Breite und Länge, so wie gemessen. */
export function createSizeFields(initial: BedMeasures, onChange: () => void): SizeFields {
  let measures = initial;
  const width = measureInput(initial.width);
  const length = measureInput(initial.length);
  const hint = h('p', { class: 'hint', attributes: { role: 'status' } });
  for (const input of [width, length]) {
    input.addEventListener('input', () => {
      const entered = { width: parseMeasure(width.value), length: parseMeasure(length.value) };
      input.setCustomValidity(parseMeasure(input.value) === undefined ? NO_MEASURE : '');
      // Beim Tippen steht zwischendurch auch Unfertiges im Feld.
      if (entered.width === undefined || entered.length === undefined) return;
      measures = { width: entered.width, length: entered.length };
      onChange();
    });
  }
  return {
    element: h(
      'div',
      { class: 'size-fields' },
      h(
        'div',
        { class: 'field-row' },
        field('Breite in cm (West nach Ost)', width),
        field('Länge in cm (Nord nach Süd)', length),
      ),
      hint,
    ),
    value: () => measures,
    show: (next) => {
      measures = next;
      for (const [input, cm] of [
        [width, next.width],
        [length, next.length],
      ] as const) {
        input.value = String(cm);
        input.setCustomValidity('');
      }
    },
    explain: (planned) => {
      const isExact = measuredField(measures, planned).measuredCm === undefined;
      hint.textContent = isExact
        ? ''
        : `Der Plan besteht aus Feldern von 25 cm und rechnet hier mit ${measuresText(measuresOf(planned))}.`;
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

function measureInput(cm: number): HTMLInputElement {
  const input = h('input', { attributes: { inputmode: 'decimal', value: String(cm), autocomplete: 'off' } });
  input.required = true;
  return input;
}
