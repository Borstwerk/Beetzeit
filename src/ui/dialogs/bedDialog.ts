import { CELL_CM, MAX_BED } from '../../domain/garden';
import type { Bed, BedKind } from '../../domain/types';
import { button, h } from '../dom';
import { openDialog } from './dialog';
import { createShapeEditor, hasSoil } from './shapeEditor';

export type BedDetails = Omit<Bed, 'id'>;
export type BedDialogResult =
  { readonly kind: 'save'; readonly details: BedDetails } | { readonly kind: 'remove' };

const NEW_BED: BedDetails = { name: '', kind: 'raised', cols: 8, rows: 4 };
const KIND_LABEL: Readonly<Record<BedKind, string>> = { raised: 'Hochbeet', ground: 'Beet am Boden' };

/** Fragt Name, Art, Größe und Form ab. `findProblem` sagt, warum etwas davon nicht geht. */
export function openBedDialog(
  bed: Bed | undefined,
  findProblem: (details: BedDetails) => string | undefined,
): Promise<BedDialogResult | undefined> {
  const { name, kind, ...ground } = bed ?? NEW_BED;
  return openDialog(bed ? 'Beet ändern' : 'Neues Beet', (close) => {
    const nameInput = h('input', {
      attributes: { value: name, maxlength: '60', placeholder: 'zum Beispiel Beet am Zaun' },
    });
    const kinds = (Object.keys(KIND_LABEL) as BedKind[]).map((id) => {
      const input = h('input', { attributes: { type: 'radio', name: 'bed-kind' } });
      input.checked = id === kind;
      return { id, input };
    });
    const width = sizeInput(ground.cols, MAX_BED.cols);
    const depth = sizeInput(ground.rows, MAX_BED.rows);
    const shape = createShapeEditor(ground);
    for (const input of [width, depth]) {
      input.addEventListener('input', () => {
        // Beim Tippen steht zwischendurch auch Unfertiges im Feld.
        if (!width.validity.valid || !depth.validity.valid) return;
        shape.resize({ cols: Number(width.value) / CELL_CM, rows: Number(depth.value) / CELL_CM });
      });
    }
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
      shape.element,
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
        ...shape.ground,
      };
      problem.textContent = hasSoil(details)
        ? (findProblem(details) ?? '')
        : 'Lass mindestens ein Feld Erde übrig.';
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
