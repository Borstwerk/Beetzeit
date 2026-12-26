import { MONTH_NAMES } from '../../domain/calendar';
import { distanceCm } from '../../domain/guide';
import type { MonthRange, OwnPlant, Plant, Spacing } from '../../domain/types';
import { h } from '../dom';
import { field, selectOf } from './formParts';

export type OwnPlantDetails = Omit<OwnPlant, 'id'>;

const SPACINGS: readonly Spacing[] = [
  { perCell: 16 },
  { perCell: 9 },
  { perCell: 4 },
  { perCell: 2 },
  { perCell: 1 },
  { side: 2 },
  { side: 3 },
  { side: 4 },
  { side: 5 },
  { side: 6 },
];
const MAX_HEIGHT_CM = 500;
const MAX_DAYS = 400;

export interface ValueFields {
  readonly elements: readonly HTMLElement[];
  /** Nur was von der Grundlage abweicht. */
  readonly changes: () => Partial<OwnPlantDetails>;
}

/** Felder für alles, was auf einer Samentüte steht, vorausgefüllt mit den Werten der Grundlage. */
export function createValueFields(base: Plant, own?: OwnPlant): ValueFields {
  const { calendar, growth, perennial } = base;
  const usualStart = calendar.plantOut ?? calendar.sow ?? [1, 12];
  const height = numberInput(own?.heightCm ?? growth.heightCm, MAX_HEIGHT_CM);
  const days = numberInput(own?.daysToHarvest ?? growth.daysToHarvest, MAX_DAYS);
  const spacing = spacingSelect(base.spacing, own?.spacing);
  const start = monthFields(calendar.plantOut ? 'Pflanzen' : 'Säen', own?.start ?? usualStart);
  const harvest = calendar.harvest && monthFields('Ernten', own?.harvest ?? calendar.harvest);
  const color = h('input', {
    attributes: { type: 'color', value: own?.color ?? growth.accent ?? '#ffffff' },
  });
  return {
    elements: [
      h('p', { class: 'quiet' }, 'Das steht meistens auf der Samentüte oder auf dem Schild am Topf.'),
      h(
        'div',
        { class: 'field-row' },
        field('So hoch wird sie (cm)', height),
        field('Abstand', spacing.element),
      ),
      start.element,
      ...(harvest ? [harvest.element] : []),
      h(
        'div',
        { class: 'field-row' },
        !perennial && field(`Tage bis zur ${harvest ? 'ersten Ernte' : 'Blüte'}`, days),
        growth.accent !== undefined && field('Farbe', color),
      ),
    ],
    changes: () => ({
      ...changed('heightCm', Number(height.value), growth.heightCm),
      ...changed('daysToHarvest', Number(days.value), growth.daysToHarvest),
      ...changed('spacing', spacing.value(), base.spacing),
      ...changed('start', start.value(), usualStart),
      ...(harvest ? changed('harvest', harvest.value(), calendar.harvest) : {}),
      ...(growth.accent === undefined ? {} : changed('color', color.value, growth.accent)),
    }),
  };
}

function changed<K extends keyof OwnPlantDetails>(
  key: K,
  value: NonNullable<OwnPlantDetails[K]>,
  usual: OwnPlantDetails[K],
): Partial<OwnPlantDetails> {
  return JSON.stringify(value) === JSON.stringify(usual) ? {} : { [key]: value };
}

function numberInput(value: number, max: number): HTMLInputElement {
  const input = h('input', {
    attributes: { type: 'number', min: '1', max: String(max), step: '1', value: String(value) },
  });
  input.required = true;
  return input;
}

function spacingSelect(usual: Spacing, own?: Spacing): { element: HTMLElement; value: () => Spacing } {
  const keyOf = (spacing: Spacing): string => JSON.stringify(spacing);
  const isListed = SPACINGS.some((spacing) => keyOf(spacing) === keyOf(usual));
  const choices = (isListed ? SPACINGS : [...SPACINGS, usual]).toSorted(
    (a, b) => distanceCm(a) - distanceCm(b),
  );
  const element = selectOf(
    choices.map((spacing) => ({ value: keyOf(spacing), label: `etwa ${distanceCm(spacing)} cm` })),
    keyOf(own ?? usual),
  );
  return {
    element,
    value: () => choices.find((spacing) => keyOf(spacing) === element.value) ?? usual,
  };
}

function monthFields(
  label: string,
  [from, to]: MonthRange,
): { element: HTMLElement; value: () => MonthRange } {
  const [first, last] = [monthSelect(from), monthSelect(to)];
  return {
    element: h('div', { class: 'field-row' }, field(`${label} von`, first), field('bis', last)),
    value: () => [Number(first.value), Number(last.value)],
  };
}

function monthSelect(month: number): HTMLSelectElement {
  return selectOf(
    MONTH_NAMES.map((name, index) => ({ value: String(index + 1), label: name })),
    String(month),
  );
}
