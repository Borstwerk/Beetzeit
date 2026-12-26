import type { BedGround } from '../../domain/bedShape';
import { gridFor, measuredField, measuresOf } from '../../domain/bedMeasures';
import { hasRoomForStones } from '../../domain/plantingStones';
import type { Bed, BedKind, BedMeasures } from '../../domain/types';
import { button, h } from '../dom';
import { createCoverField, createDepthField, createKindField, createSizeFields } from './bedFields';
import { openDialog } from './dialog';
import { createEdgeSelect, type StoneBorder } from './edgeSelect';
import { closeButton, dialogActions, dialogForm, field, problemLine, submitButton } from './formParts';
import { USUAL_POT, createPotSizes, type BedSize } from './potSizes';
import { createShapeEditor, hasSoil } from './shapeEditor';

type BedDetails = Omit<Bed, 'id'>;
type BedDialogResult =
  | { readonly kind: 'save'; readonly details: BedDetails }
  | { readonly kind: 'copy' }
  | { readonly kind: 'remove' };

const NEW_BED: BedDetails = { name: '', kind: 'raised', cols: 8, rows: 4 };
const DEFAULT_NAME: Readonly<Record<BedKind, string>> = {
  raised: 'Mein Beet',
  ground: 'Mein Beet',
  pot: 'Mein Topf',
};

/** Fragt Name, Art, Größe und Form ab. `findProblem` sagt, warum etwas davon nicht geht. */
export function openBedDialog(
  bed: Bed | undefined,
  findProblem: (details: BedDetails) => string | undefined,
): Promise<BedDialogResult | undefined> {
  return openDialog<BedDialogResult>(bed ? 'Beet ändern' : 'Neues Beet', (close) => {
    const fields = createBedFields(bed);
    const problem = problemLine();
    const save = (): void => {
      const details = fields.details();
      problem.textContent = groundProblem(details) ?? findProblem(details) ?? '';
      if (!problem.textContent) close({ kind: 'save', details });
    };
    const copy = button('Beet kopieren', 'plain-button', () => {
      close({ kind: 'copy' });
    });
    const remove = button('Beet löschen', 'plain-button danger', () => {
      close({ kind: 'remove' });
    });
    return [
      dialogForm(
        save,
        ...fields.elements,
        problem,
        dialogActions(
          bed && remove,
          bed && copy,
          closeButton('Abbrechen', close),
          submitButton(bed ? 'Übernehmen' : 'Anlegen'),
        ),
      ),
    ];
  });
}

interface BedFields {
  readonly elements: readonly HTMLElement[];
  readonly details: () => BedDetails;
}

/** Alle Felder des Dialogs. Welche davon zu sehen sind, hängt von der Art des Beets ab. */
function createBedFields(bed: Bed | undefined): BedFields {
  const initial = bed ?? NEW_BED;
  const nameInput = h('input', {
    attributes: { value: initial.name, maxlength: '60', placeholder: 'zum Beispiel Beet am Zaun' },
  });
  const kind = createKindField(initial.kind, (chosen) => {
    // Ein Topf fängt klein an. Ein vorhandenes Beet behält dagegen seine Größe.
    if (!bed) applySize(chosen === 'pot' ? USUAL_POT : NEW_BED);
    showKind();
  });
  const depth = createDepthField(initial.depthCm);
  const cover = createCoverField(initial.cover);
  const { size, edge, shape, stones, fit } = createGroundFields(initial, kind.value);
  const applySize = (chosen: BedSize): void => {
    size.show(measuresOf(chosen));
    depth.show(chosen.depthCm);
    fit();
  };
  const potSizes = createPotSizes(applySize);
  const showKind = (): void => {
    const chosen = kind.value();
    shape.element.hidden = chosen === 'pot';
    potSizes.hidden = chosen !== 'pot';
    depth.element.hidden = chosen === 'ground';
    cover.element.hidden = chosen === 'pot';
    edge.element.hidden = chosen !== 'raised';
    fit();
    depth.explainFor(chosen);
  };
  showKind();

  return {
    elements: [
      field('Name', nameInput),
      kind.element,
      potSizes,
      size.element,
      h('p', { class: 'quiet' }, 'Die Himmelsrichtung bestimmt Licht und Schatten.'),
      edge.element,
      depth.element,
      cover.element,
      shape.element,
    ],
    details: () =>
      detailsOf({
        name: nameInput.value.trim(),
        kind: kind.value(),
        ground: shape.ground,
        measures: size.value(),
        depthCm: depth.value(),
        stones: stones(),
        cover: cover.value(),
      }),
  };
}

interface GroundFields {
  readonly size: ReturnType<typeof createSizeFields>;
  readonly edge: ReturnType<typeof createEdgeSelect>;
  readonly shape: ReturnType<typeof createShapeEditor>;
  readonly stones: () => StoneBorder;
  /** Bringt die gezeichnete Form auf die Maße und den Rand, die gerade eingetragen sind. */
  readonly fit: () => void;
}

/** Maße, Rand und Form gehören zusammen: Aus Maß und Steinreihen folgt, wie viele Felder das Beet hat. */
function createGroundFields(initial: BedDetails, kind: () => BedKind): GroundFields {
  const fit = (): void => {
    const grid = gridFor(size.value(), stones());
    if (grid.cols !== shape.ground.cols || grid.rows !== shape.ground.rows) shape.resize(grid);
    shape.showStones(stones());
    size.explain(grid);
  };
  const shape = createShapeEditor(groundOf(initial));
  const size = createSizeFields(measuresOf(initial), fit);
  const edge = createEdgeSelect(initial, fit);
  const stones = (): StoneBorder => (kind() === 'raised' ? edge.stones : {});
  return { size, edge, shape, stones, fit };
}

function groundOf({ cols, rows, soil }: BedDetails): BedGround {
  return { cols, rows, ...(soil && { soil }) };
}

interface Entered {
  readonly name: string;
  readonly kind: BedKind;
  readonly ground: BedGround;
  readonly measures: BedMeasures;
  readonly depthCm: Bed['depthCm'] | undefined;
  readonly stones: StoneBorder;
  readonly cover: Bed['cover'] | undefined;
}

/** Lässt weg, was zu dieser Art von Beet nicht passt. */
function detailsOf({ name, kind, ground, measures, depthCm, stones, cover }: Entered): BedDetails {
  const { cols, rows } = ground;
  return {
    name: name || DEFAULT_NAME[kind],
    kind,
    ...(kind === 'pot' ? { cols, rows } : ground),
    ...measuredField(measures, ground),
    ...(depthCm && kind !== 'ground' ? { depthCm } : {}),
    ...stones,
    ...(cover && kind !== 'pot' ? { cover } : {}),
  };
}

/** Warum auf dieser Fläche nichts wachsen kann – oder `undefined`. */
function groundProblem(details: BedDetails): string | undefined {
  if (!hasSoil(details)) return 'Lass mindestens ein Feld Erde übrig.';
  if (details.stoneFields && !hasRoomForStones(details)) {
    return 'Zwischen den Pflanzsteinen bleibt keine Erde übrig. Nimm weniger Reihen, schmalere Steine oder ein größeres Beet.';
  }
  return undefined;
}
