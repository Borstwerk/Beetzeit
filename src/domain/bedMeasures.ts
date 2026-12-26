import { CELL_CM, MAX_BED } from './garden';
import { areStoneRowsEven } from './plantingStones';
import type { Bed, BedMeasures } from './types';

type Grid = Pick<Bed, 'cols' | 'rows'>;
type Stones = Pick<Bed, 'stoneFields' | 'stoneKind'>;

/** In Zentimetern. Auch ein schmaler Balkonkasten ist mindestens so breit. */
export const MEASURE_LIMITS = { min: 10, max: Math.min(MAX_BED.cols, MAX_BED.rows) * CELL_CM } as const;

export function measuresOf(bed: Pick<Bed, 'cols' | 'rows' | 'measuredCm'>): BedMeasures {
  return bed.measuredCm ?? { width: bed.cols * CELL_CM, length: bed.rows * CELL_CM };
}

/**
 * Wie viele Felder das Beet im Plan bekommt. Steinreihen quer durchs Beet teilen es in gleich große Stücke. Käme beim
 * Runden Ungleiches heraus, zählt deshalb das nächste Feld mehr oder weniger, sofern das gemessene Maß dazwischen liegt.
 */
export function gridFor({ width, length }: BedMeasures, stones: Stones): Grid {
  const nearest = { cols: fieldsIn(width), rows: fieldsIn(length) };
  const other =
    length > width ? { ...nearest, rows: otherFieldsIn(length) } : { ...nearest, cols: otherFieldsIn(width) };
  return !areStoneRowsEven({ ...nearest, ...stones }) && areStoneRowsEven({ ...other, ...stones })
    ? other
    : nearest;
}

/** Was vom Gemessenen zu speichern ist: nichts, wenn die Felder es schon genau sagen. */
export function measuredField(measures: BedMeasures, grid: Grid): Pick<Bed, 'measuredCm'> {
  const { width, length } = measuresOf(grid);
  return measures.width === width && measures.length === length ? {} : { measuredCm: measures };
}

/** Liest „154“, „1,54“ oder „1,54 m“ als Zentimeter – oder `undefined`, wenn kein brauchbares Maß dasteht. */
export function parseMeasure(text: string): number | undefined {
  const [, number, unit] = /^\s*(\d+(?:[.,]\d+)?)\s*(cm|m)?\s*$/i.exec(text) ?? [];
  if (number === undefined) return undefined;
  const value = Number(number.replace(',', '.'));
  // So kleine Beete gibt es nicht. Wer „1,54“ schreibt, meint Meter.
  const isInMetres = unit ? unit.toLowerCase() === 'm' : value < MEASURE_LIMITS.min;
  const cm = Math.round(isInMetres ? value * 100 : value);
  return cm >= MEASURE_LIMITS.min && cm <= MEASURE_LIMITS.max ? cm : undefined;
}

function fieldsIn(cm: number): number {
  return Math.max(1, Math.round(cm / CELL_CM));
}

/** Das Maß liegt zwischen zwei Feldzahlen, das hier ist die weiter entfernte. */
function otherFieldsIn(cm: number): number {
  return Math.max(1, Math.floor(cm / CELL_CM) + Math.ceil(cm / CELL_CM) - fieldsIn(cm));
}
