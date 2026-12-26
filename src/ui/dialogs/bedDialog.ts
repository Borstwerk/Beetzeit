import { CELL_CM, MAX_BED } from '../../domain/garden';
import { hasRoomForStones } from '../../domain/plantingStones';
import { DEEP_ENOUGH_CM, SHALLOW_DEPTHS } from '../../domain/soilDepth';
import type { Bed, BedCover, BedKind, ShallowDepth, StoneFields } from '../../domain/types';
import { button, h } from '../dom';
import { openDialog } from './dialog';
import { createEdgeSelect } from './edgeSelect';
import { USUAL_POT, createPotSizes, type BedSize } from './potSizes';
import { createShapeEditor, hasSoil } from './shapeEditor';

export type BedDetails = Omit<Bed, 'id'>;
export type BedDialogResult =
  { readonly kind: 'save'; readonly details: BedDetails } | { readonly kind: 'remove' };

const NEW_BED: BedDetails = { name: '', kind: 'raised', cols: 8, rows: 4 };
const KIND_LABEL: Readonly<Record<BedKind, string>> = {
  raised: 'Hochbeet',
  ground: 'Beet am Boden',
  pot: 'Topf, Kübel oder Balkonkasten',
};
const DEFAULT_NAME: Readonly<Record<BedKind, string>> = {
  raised: 'Mein Beet',
  ground: 'Mein Beet',
  pot: 'Mein Topf',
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

/** Fragt Name, Art, Größe und Form ab. `findProblem` sagt, warum etwas davon nicht geht. */
export function openBedDialog(
  bed: Bed | undefined,
  findProblem: (details: BedDetails) => string | undefined,
): Promise<BedDialogResult | undefined> {
  const { name, kind: firstKind, depthCm, stoneFields, cover: firstCover, ...ground } = bed ?? NEW_BED;
  return openDialog(bed ? 'Beet ändern' : 'Neues Beet', (close) => {
    const nameInput = h('input', {
      attributes: { value: name, maxlength: '60', placeholder: 'zum Beispiel Beet am Zaun' },
    });
    const kinds = (Object.keys(KIND_LABEL) as BedKind[]).map((id) => {
      const input = h('input', { attributes: { type: 'radio', name: 'bed-kind' } });
      input.checked = id === firstKind;
      input.addEventListener('change', () => {
        // Ein Topf fängt klein an. Ein vorhandenes Beet behält dagegen seine Größe.
        if (!bed) applySize(id === 'pot' ? USUAL_POT : NEW_BED);
        showKind();
      });
      return { id, input };
    });
    const currentKind = (): BedKind => kinds.find(({ input }) => input.checked)?.id ?? firstKind;
    const width = sizeInput(ground.cols, MAX_BED.cols);
    const length = sizeInput(ground.rows, MAX_BED.rows);
    const soilDepth = depthSelect(depthCm);
    const depthHint = h('span', { class: 'hint' });
    const depthField = h('label', { class: 'field' }, 'Wie tief ist die Erde?', soilDepth, depthHint);
    const cover = coverSelect(firstCover);
    const coverHint = h('span', { class: 'hint' });
    const coverField = h('label', { class: 'field' }, 'Schützt etwas das Beet vor Kälte?', cover, coverHint);
    const chosenCover = (): BedCover | undefined => COVERS.find((id) => id === cover.value);
    const explainCover = (): void => {
      const chosen = chosenCover();
      coverHint.textContent = chosen ? COVER_HINT[chosen] : NO_COVER_HINT;
    };
    cover.addEventListener('change', explainCover);
    explainCover();
    const shape = createShapeEditor(ground);
    const edge = createEdgeSelect(stoneFields, () => {
      shape.showStones(edge.stoneFields);
    });
    const chosenStones = (): StoneFields | undefined =>
      currentKind() === 'raised' ? edge.stoneFields : undefined;
    const applySize = (size: BedSize): void => {
      width.value = String(size.cols * CELL_CM);
      length.value = String(size.rows * CELL_CM);
      soilDepth.value = String(size.depthCm ?? '');
      shape.resize(size);
    };
    const potSizes = createPotSizes(applySize);
    const showKind = (): void => {
      const kind = currentKind();
      shape.element.hidden = kind === 'pot';
      potSizes.hidden = kind !== 'pot';
      depthField.hidden = kind === 'ground';
      coverField.hidden = kind === 'pot';
      edge.element.hidden = kind !== 'raised';
      shape.showStones(chosenStones());
      depthHint.textContent = DEPTH_HINT[kind];
    };
    showKind();
    for (const input of [width, length]) {
      input.addEventListener('input', () => {
        // Beim Tippen steht zwischendurch auch Unfertiges im Feld.
        if (!width.validity.valid || !length.validity.valid) return;
        shape.resize({ cols: Number(width.value) / CELL_CM, rows: Number(length.value) / CELL_CM });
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
      potSizes,
      h(
        'div',
        { class: 'field-row' },
        h('label', { class: 'field' }, 'Breite in cm (West nach Ost)', width),
        h('label', { class: 'field' }, 'Länge in cm (Nord nach Süd)', length),
      ),
      h('p', { class: 'quiet' }, 'In Schritten von 25 cm. Die Himmelsrichtung bestimmt Licht und Schatten.'),
      edge.element,
      depthField,
      coverField,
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
          bed ? 'Übernehmen' : 'Anlegen',
        ),
      ),
    );
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const kind = currentKind();
      const { cols, rows } = shape.ground;
      const chosenDepth = SHALLOW_DEPTHS.find((depth) => String(depth) === soilDepth.value);
      const cover = kind === 'pot' ? undefined : chosenCover();
      const stones = chosenStones();
      const details: BedDetails = {
        name: nameInput.value.trim() || DEFAULT_NAME[kind],
        kind,
        ...(kind === 'pot' ? { cols, rows } : shape.ground),
        ...(chosenDepth && kind !== 'ground' ? { depthCm: chosenDepth } : {}),
        ...(stones ? { stoneFields: stones } : {}),
        ...(cover ? { cover } : {}),
      };
      problem.textContent = groundText(details) ?? findProblem(details) ?? '';
      if (!problem.textContent) close({ kind: 'save', details });
    });
    return [form];
  });
}

/** Warum auf dieser Fläche nichts wachsen kann – oder `undefined`. */
function groundText(details: BedDetails): string | undefined {
  if (!hasSoil(details)) return 'Lass mindestens ein Feld Erde übrig.';
  if (details.stoneFields && !hasRoomForStones(details)) {
    return 'Zwischen den Pflanzsteinen bleibt keine Erde übrig. Nimm weniger Reihen oder ein größeres Beet.';
  }
  return undefined;
}

/** Leer heißt: tief genug für alles. */
function depthSelect(depthCm: ShallowDepth | undefined): HTMLSelectElement {
  const select = h(
    'select',
    {},
    h('option', { attributes: { value: '' } }, `${DEEP_ENOUGH_CM} cm oder tiefer`),
    ...SHALLOW_DEPTHS.toReversed().map((depth) =>
      h('option', { attributes: { value: String(depth) } }, `etwa ${depth} cm`),
    ),
  );
  select.value = String(depthCm ?? '');
  return select;
}

function coverSelect(cover: BedCover | undefined): HTMLSelectElement {
  const select = h(
    'select',
    {},
    h('option', { attributes: { value: '' } }, 'Nein, es liegt im Freien'),
    ...COVERS.map((id) => h('option', { attributes: { value: id } }, COVER_CHOICE[id])),
  );
  select.value = cover ?? '';
  return select;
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
