import {
  BED_SHAPES,
  isHardToReach,
  isSoil,
  recognizeShape,
  resizedGround,
  shapedGround,
  soilCells,
  withCell,
  type BedGround,
  type BedShape,
  type ShapeChoice,
} from '../../domain/bedShape';
import type { Bed, StoneFields } from '../../domain/types';
import { bedDrawing } from '../bedDrawing';
import { button, h } from '../dom';
import { SHAPE_LABEL } from '../wording';
import { createSoilGrid } from './soilGrid';

interface ShapeEditor {
  readonly element: HTMLElement;
  readonly ground: BedGround;
  readonly resize: (size: Pick<Bed, 'cols' | 'rows'>) => void;
  /** Zeichnet Pflanzsteine ein oder nimmt sie wieder weg. */
  readonly showStones: (fields: StoneFields | undefined) => void;
}

const ICON_SIZE = { cols: 8, rows: 6 };
const HARD_TO_REACH =
  'An die Mitte kommst du vom Rand aus schwer heran. Radier einen Weg hinein, dann trittst du die Erde nicht fest.';
const HOW_TO_PAINT =
  'Passt keine genau? Zieh mit Finger oder Maus über die Felder: So radierst du Erde weg oder malst neue dazu.';

/** Vorlage wählen und danach Feld für Feld malen oder radieren. */
export function createShapeEditor(initial: BedGround): ShapeEditor {
  let ground = initial;
  /** `undefined`, sobald die Form von Hand geändert ist. */
  let choice: ShapeChoice | undefined = recognizeShape(initial);
  let stoneFields: StoneFields | undefined;

  const show = (next: BedGround, nextChoice: ShapeChoice | undefined): void => {
    ground = next;
    choice = nextChoice;
    draw();
  };
  const choose = (next: ShapeChoice): void => {
    show(shapedGround(ground, next), next);
  };
  const templates = createTemplates((shape) => {
    choose({ shape, turns: 0 });
  });
  const turnButton = button('Form drehen', 'plain-button', () => {
    if (choice) choose(nextTurn(ground, choice));
  });
  const advice = h('p', { class: 'hint', attributes: { role: 'status' } });
  const showAdvice = (): void => {
    advice.textContent = isHardToReach(ground) ? HARD_TO_REACH : '';
  };
  const grid = createSoilGrid({
    onPaint: (cell, hasSoil) => {
      if (isSoil(ground, cell.x, cell.y) === hasSoil) return;
      const next = withCell(ground, cell, hasSoil);
      show(next, recognizeShape(next));
    },
    onStrokeEnd: showAdvice,
  });
  const draw = (): void => {
    grid.draw(ground, stoneFields);
    templates.mark(choice?.shape);
    turnButton.disabled = !choice || nextTurn(ground, choice).turns === choice.turns;
    // Mitten im Strich bliebe das Raster sonst nicht unter dem Finger, weil der Text Platz braucht.
    if (!grid.isPainting) showAdvice();
  };
  draw();

  return {
    element: fieldset(templates.element, grid.element, turnButton, advice),
    get ground() {
      return ground;
    },
    resize: (size) => {
      show(choice ? shapedGround(size, choice) : resizedGround(ground, size), choice);
    },
    showStones: (fields) => {
      stoneFields = fields;
      draw();
    },
  };
}

function fieldset(
  templates: HTMLElement,
  grid: HTMLElement,
  turnButton: HTMLElement,
  advice: HTMLElement,
): HTMLElement {
  return h(
    'fieldset',
    { class: 'shape-editor' },
    h('legend', {}, 'Form'),
    templates,
    h('p', { class: 'quiet' }, HOW_TO_PAINT),
    grid,
    turnButton,
    advice,
  );
}

export function hasSoil(ground: BedGround): boolean {
  return soilCells(ground).length > 0;
}

interface Templates {
  readonly element: HTMLElement;
  readonly mark: (chosen: BedShape | undefined) => void;
}

/** Fertige Formen zum Antippen, jede mit kleinem Bild. */
function createTemplates(onChoose: (shape: BedShape) => void): Templates {
  const templates = BED_SHAPES.map((shape) => {
    const element = button(SHAPE_LABEL[shape], 'shape-button', () => {
      onChoose(shape);
    });
    element.prepend(bedDrawing(shapedGround(ICON_SIZE, { shape, turns: 0 })));
    return { shape, element };
  });
  return {
    element: h('div', { class: 'shape-buttons' }, ...templates.map(({ element }) => element)),
    mark: (chosen) => {
      for (const { shape, element } of templates) {
        element.setAttribute('aria-pressed', String(shape === chosen));
      }
    },
  };
}

/** Nächste Drehung, bei der sich wirklich etwas ändert. Ein rundes Beet sieht gedreht genauso aus. */
function nextTurn(ground: BedGround, { shape, turns }: { shape: BedShape; turns: number }): ShapeChoice {
  const cellsAt = (candidate: number): string | undefined =>
    shapedGround(ground, { shape, turns: candidate }).soil?.join();
  const next = [1, 2, 3].map((step) => (turns + step) % 4).find((turn) => cellsAt(turn) !== cellsAt(turns));
  return { shape, turns: next ?? turns };
}
