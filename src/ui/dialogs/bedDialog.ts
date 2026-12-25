import { CELL_CM, MAX_BED } from '../../domain/garden';
import type { Bed, BedKind } from '../../domain/types';
import { button, h } from '../dom';
import { openDialog } from './dialog';

export type BedDetails = Omit<Bed, 'id'>;
export type BedDialogResult =
  { readonly kind: 'save'; readonly details: BedDetails } | { readonly kind: 'remove' };

const NEW_BED: BedDetails = { name: '', kind: 'raised', cols: 8, rows: 4 };
const KIND_LABEL: Readonly<Record<BedKind, string>> = { raised: 'Hochbeet', ground: 'Beet am Boden' };

/** Fragt Name, Art und Größe ab. `findProblem` sagt, warum eine Größe nicht geht. */
export function openBedDialog(
  bed: Bed | undefined,
  findProblem: (details: BedDetails) => string | undefined,
): Promise<BedDialogResult | undefined> {
  const { name, kind, cols, rows } = bed ?? NEW_BED;
  return openDialog(bed ? 'Beet ändern' : 'Neues Beet', (close) => {
    const nameInput = h('input', {
      attributes: { value: name, maxlength: '60', placeholder: 'zum Beispiel Beet am Zaun' },
    });
    const kinds = (Object.keys(KIND_LABEL) as BedKind[]).map((id) => {
      const input = h('input', { attributes: { type: 'radio', name: 'bed-kind' } });
      input.checked = id === kind;
      return { id, input };
    });
    const width = sizeInput(cols, MAX_BED.cols);
    const depth = sizeInput(rows, MAX_BED.rows);
    const problem = h('p', { class: 'form-problem', attributes: { role: 'alert' } });

    const form = h(
      'form',
      { class: 'form', attributes: { method: 'dialog' } },
      h('label', { class: 'field' }, 'Name', nameInput),
      h(
        'fieldset',
        { class: 'choices' },
        h('legend', {}, 'Art'),
        ...kinds.map(({ id, input }) => h('label', {}, input, KIND_LABEL[id])),
      ),
      h(
        'div',
        { class: 'field-row' },
        h('label', { class: 'field' }, 'Breite in cm (West nach Ost)', width),
        h('label', { class: 'field' }, 'Tiefe in cm (Nord nach Süd)', depth),
      ),
      h('p', { class: 'quiet' }, 'In Schritten von 25 cm. Die Himmelsrichtung bestimmt Licht und Schatten.'),
      problem,
      h(
        'div',
        { class: 'dialog-actions' },
        bed &&
          button('Beet löschen', 'plain-button danger', () => {
            close({ kind: 'remove' });
          }),
        button('Abbrechen', 'plain-button', () => {
          close();
        }),
        h(
          'button',
          { class: 'primary-button', attributes: { type: 'submit' } },
          bed ? 'Übernehmen' : 'Beet anlegen',
        ),
      ),
    );
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const details: BedDetails = {
        name: nameInput.value.trim() || 'Mein Beet',
        kind: kinds.find(({ input }) => input.checked)?.id ?? kind,
        cols: Number(width.value) / CELL_CM,
        rows: Number(depth.value) / CELL_CM,
      };
      problem.textContent = findProblem(details) ?? '';
      if (!problem.textContent) close({ kind: 'save', details });
    });
    return [form];
  });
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
