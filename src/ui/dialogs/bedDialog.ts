import type { BedGround } from '../../domain/bedShape';
import { MAX_BED } from '../../domain/garden';
import { hasRoomForStones } from '../../domain/plantingStones';
import type { Bed, BedKind, StoneFields } from '../../domain/types';
import { button, h } from '../dom';
import { createCoverField, createDepthField, createKindField, createSizeFields } from './bedFields';
import { openDialog } from './dialog';
import { createEdgeSelect } from './edgeSelect';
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
  const { name, kind: firstKind, depthCm, stoneFields, cover: firstCover, ...ground } = bed ?? NEW_BED;
  const nameInput = h('input', {
    attributes: { value: name, maxlength: '60', placeholder: 'zum Beispiel Beet am Zaun' },
  });
  const kind = createKindField(firstKind, (chosen) => {
    // Ein Topf fängt klein an. Ein vorhandenes Beet behält dagegen seine Größe.
    if (!bed) applySize(chosen === 'pot' ? USUAL_POT : NEW_BED);
    showKind();
  });
  const depth = createDepthField(depthCm);
  const cover = createCoverField(firstCover);
  const shape = createShapeEditor(ground);
  const size = createSizeFields(ground, MAX_BED, shape.resize);
  const edge = createEdgeSelect(stoneFields, () => {
    shape.showStones(edge.stoneFields);
  });
  const chosenStones = (): StoneFields | undefined =>
    kind.value() === 'raised' ? edge.stoneFields : undefined;
  const applySize = (chosen: BedSize): void => {
    size.show(chosen);
    depth.show(chosen.depthCm);
    shape.resize(chosen);
  };
  const potSizes = createPotSizes(applySize);
  const showKind = (): void => {
    const chosen = kind.value();
    shape.element.hidden = chosen === 'pot';
    potSizes.hidden = chosen !== 'pot';
    depth.element.hidden = chosen === 'ground';
    cover.element.hidden = chosen === 'pot';
    edge.element.hidden = chosen !== 'raised';
    shape.showStones(chosenStones());
    depth.explainFor(chosen);
  };
  showKind();

  return {
    elements: [
      field('Name', nameInput),
      kind.element,
      potSizes,
      size.element,
      h('p', { class: 'quiet' }, 'In Schritten von 25 cm. Die Himmelsrichtung bestimmt Licht und Schatten.'),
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
        depthCm: depth.value(),
        stoneFields: chosenStones(),
        cover: cover.value(),
      }),
  };
}

interface Entered {
  readonly name: string;
  readonly kind: BedKind;
  readonly ground: BedGround;
  readonly depthCm: Bed['depthCm'] | undefined;
  readonly stoneFields: StoneFields | undefined;
  readonly cover: Bed['cover'] | undefined;
}

/** Lässt weg, was zu dieser Art von Beet nicht passt. */
function detailsOf({ name, kind, ground, depthCm, stoneFields, cover }: Entered): BedDetails {
  const { cols, rows } = ground;
  return {
    name: name || DEFAULT_NAME[kind],
    kind,
    ...(kind === 'pot' ? { cols, rows } : ground),
    ...(depthCm && kind !== 'ground' ? { depthCm } : {}),
    ...(stoneFields ? { stoneFields } : {}),
    ...(cover && kind !== 'pot' ? { cover } : {}),
  };
}

/** Warum auf dieser Fläche nichts wachsen kann – oder `undefined`. */
function groundProblem(details: BedDetails): string | undefined {
  if (!hasSoil(details)) return 'Lass mindestens ein Feld Erde übrig.';
  if (details.stoneFields && !hasRoomForStones(details)) {
    return 'Zwischen den Pflanzsteinen bleibt keine Erde übrig. Nimm weniger Reihen oder ein größeres Beet.';
  }
  return undefined;
}
