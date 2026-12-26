import type { Harvest } from '../../domain/types';
import { h } from '../dom';
import { field, selectOf } from './formParts';

const GRAMS_PER_KILO = 1000;
/** Womit sich eine Ernte angeben lässt und wie viel eine Einheit in der gespeicherten ist. */
const UNITS = [
  { id: 'kilo', label: 'Kilo', unit: 'gram', factor: GRAMS_PER_KILO },
  { id: 'gram', label: 'Gramm', unit: 'gram', factor: 1 },
  { id: 'piece', label: 'Stück', unit: 'piece', factor: 1 },
] as const;

interface HarvestFields {
  readonly element: HTMLElement;
  readonly value: () => Harvest | undefined;
}

/** Wie viel geerntet wurde, in der Einheit, die gerade passt. */
export function createHarvestFields(harvest: Harvest | undefined): HarvestFields {
  const amount = h('input', {
    attributes: { type: 'number', min: '0', max: '1000', step: 'any', inputmode: 'decimal' },
  });
  const shown = harvest ? unitFor(harvest) : UNITS[0];
  const unit = selectOf(
    UNITS.map(({ id, label }) => ({ value: id, label })),
    shown.id,
  );
  if (harvest) amount.value = String(harvest.amount / shown.factor);
  const limitAmount = (): void => {
    amount.max = unit.value === 'kilo' ? '1000' : '100000';
  };
  limitAmount();
  unit.addEventListener('change', limitAmount);
  return {
    element: h(
      'div',
      { class: 'field-row' },
      field('Geerntet (wenn du magst)', amount),
      field('Gemessen in', unit),
    ),
    value: () => {
      const { unit: stored, factor } = UNITS.find(({ id }) => id === unit.value) ?? UNITS[0];
      const total = Math.round(Number(amount.value) * factor);
      return total > 0 ? { amount: total, unit: stored } : undefined;
    },
  };
}

/** Ab einem Kilo in Kilo, darunter in Gramm. */
function unitFor(harvest: Harvest): (typeof UNITS)[number] {
  return UNITS.find(({ unit, factor }) => unit === harvest.unit && harvest.amount >= factor) ?? UNITS[1];
}
