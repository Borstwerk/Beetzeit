import { CELL_CM } from '../../domain/garden';
import { h } from '../dom';

const CELLS_PER_METRE = 100 / CELL_CM;

/** Eingabefeld in Metern für eine Länge in Feldern. */
export function metresInput(cells: number, min: number, max: number): HTMLInputElement {
  const input = h('input', {
    attributes: {
      type: 'number',
      inputmode: 'decimal',
      min: metres(min),
      max: metres(max),
      step: metres(1),
      value: metres(cells),
    },
  });
  input.required = true;
  return input;
}

export function metres(cells: number): string {
  return String(cells / CELLS_PER_METRE);
}

/** Länge in Feldern – oder `undefined`, wenn die Eingabe nicht stimmt. */
export function cellsIn(input: HTMLInputElement): number | undefined {
  return input.validity.valid ? Math.round(Number(input.value) * CELLS_PER_METRE) : undefined;
}
