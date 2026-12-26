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
import { cellUnder, handleArrowKeys, keepOneCellReachable, type GridCell } from '../gridKeys';
import { SHAPE_LABEL } from '../wording';

type Cell = Pick<GridCell, 'x' | 'y'>;

export interface ShapeEditor {
  readonly element: HTMLElement;
  readonly ground: BedGround;
  resize(size: Pick<Bed, 'cols' | 'rows'>): void;
  /** Zeichnet Pflanzsteine ein oder nimmt sie wieder weg. */
  showStones(fields: StoneFields | undefined): void;
}

const ICON_SIZE = { cols: 8, rows: 6 };
const HARD_TO_REACH =
  'An die Mitte kommst du vom Rand aus schwer heran. Radier einen Weg hinein, dann trittst du die Erde nicht fest.';

/** Vorlage wählen und danach Feld für Feld malen oder radieren. */
export function createShapeEditor(initial: BedGround): ShapeEditor {
  let ground = initial;
  /** `undefined`, sobald die Form von Hand geändert ist. */
  let choice: ShapeChoice | undefined = recognizeShape(initial);
  let stoneFields: StoneFields | undefined;
  let cells: GridCell[] = [];
  /** Zug über das Raster. Das erste Feld entscheidet, ob gemalt oder radiert wird. */
  let stroke: { readonly paintsSoil: boolean; last: Cell } | undefined;

  const show = (next: BedGround, nextChoice: ShapeChoice | undefined): void => {
    const isResized = next.cols !== ground.cols || next.rows !== ground.rows;
    ground = next;
    choice = nextChoice;
    if (isResized) cells = createCells();
    draw();
  };
  const paint = (cell: Cell, hasSoil: boolean): void => {
    if (isSoil(ground, cell.x, cell.y) === hasSoil) return;
    const next = withCell(ground, cell, hasSoil);
    show(next, recognizeShape(next));
  };

  const templates = BED_SHAPES.map((shape) => {
    const element = button(SHAPE_LABEL[shape], 'shape-button', () => {
      const next = { shape, turns: 0 };
      show(shapedGround(ground, next), next);
    });
    element.prepend(bedDrawing(shapedGround(ICON_SIZE, { shape, turns: 0 })));
    return { shape, element };
  });
  const turnButton = button('Form drehen', 'plain-button', () => {
    if (!choice) return;
    const next = nextTurn(ground, choice);
    show(shapedGround(ground, next), next);
  });
  const grid = h('div', {
    class: 'shape-grid',
    attributes: { role: 'group', 'aria-label': 'Beet von oben, Norden ist oben' },
  });
  const advice = h('p', { class: 'hint', attributes: { role: 'status' } });

  const createCells = (): GridCell[] =>
    Array.from({ length: ground.cols * ground.rows }, (_, i) => {
      const cell = { x: i % ground.cols, y: Math.floor(i / ground.cols) };
      const element = button('', 'shape-cell', () => undefined);
      element.setAttribute('aria-label', `Reihe ${cell.y + 1}, Feld ${cell.x + 1}, Erde`);
      element.style.gridArea = `${cell.y + 1} / ${cell.x + 1}`;
      element.tabIndex = -1;
      element.addEventListener('click', (event) => {
        // Finger und Maus erledigt schon `pointerdown`; hier bleibt die Tastatur.
        if (event.detail === 0) paint(cell, !isSoil(ground, cell.x, cell.y));
      });
      return { ...cell, element };
    });
  const draw = (): void => {
    grid.style.setProperty('--cols', String(ground.cols));
    grid.style.setProperty('--rows', String(ground.rows));
    const drawing = bedDrawing({ ...ground, ...(stoneFields ? { stoneFields } : {}) });
    if (cells[0]?.element.parentElement === grid) grid.firstElementChild?.replaceWith(drawing);
    else grid.replaceChildren(drawing, ...cells.map(({ element }) => element));
    for (const { x, y, element } of cells) element.setAttribute('aria-pressed', String(isSoil(ground, x, y)));
    keepOneCellReachable(cells);
    for (const { shape, element } of templates) {
      element.setAttribute('aria-pressed', String(shape === choice?.shape));
    }
    turnButton.disabled = !choice || nextTurn(ground, choice).turns === choice.turns;
    // Mitten im Strich bliebe das Raster sonst nicht unter dem Finger, weil der Text Platz braucht.
    if (!stroke) showAdvice();
  };
  const showAdvice = (): void => {
    advice.textContent = isHardToReach(ground) ? HARD_TO_REACH : '';
  };
  const endStroke = (): void => {
    stroke = undefined;
    showAdvice();
  };

  grid.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const cell = cellUnder(grid, ground, event);
    stroke = { paintsSoil: !isSoil(ground, cell.x, cell.y), last: cell };
    grid.setPointerCapture(event.pointerId);
    paint(cell, stroke.paintsSoil);
  });
  const extendStroke = (event: PointerEvent): void => {
    if (!stroke) return;
    const cell = cellUnder(grid, ground, event);
    for (const passed of cellsBetween(stroke.last, cell)) paint(passed, stroke.paintsSoil);
    stroke.last = cell;
  };
  grid.addEventListener('pointermove', extendStroke);
  grid.addEventListener('pointerup', (event) => {
    extendStroke(event);
    endStroke();
  });
  grid.addEventListener('pointercancel', endStroke);
  grid.addEventListener('keydown', (event) => {
    handleArrowKeys(event, cells);
  });

  cells = createCells();
  draw();
  return {
    element: h(
      'fieldset',
      { class: 'shape-editor' },
      h('legend', {}, 'Form'),
      h('div', { class: 'shape-buttons' }, ...templates.map(({ element }) => element)),
      h(
        'p',
        { class: 'quiet' },
        'Passt keine genau? Zieh mit Finger oder Maus über die Felder: So radierst du Erde weg oder malst neue dazu.',
      ),
      grid,
      turnButton,
      advice,
    ),
    get ground() {
      return ground;
    },
    resize(size) {
      show(choice ? shapedGround(size, choice) : resizedGround(ground, size), choice);
    },
    showStones(fields) {
      stoneFields = fields;
      draw();
    },
  };
}

export function hasSoil(ground: BedGround): boolean {
  return soilCells(ground).length > 0;
}

/** Nächste Drehung, bei der sich wirklich etwas ändert. Ein rundes Beet sieht gedreht genauso aus. */
function nextTurn(ground: BedGround, { shape, turns }: { shape: BedShape; turns: number }): ShapeChoice {
  const cellsAt = (candidate: number): string | undefined =>
    shapedGround(ground, { shape, turns: candidate }).soil?.join();
  const next = [1, 2, 3].map((step) => (turns + step) % 4).find((turn) => cellsAt(turn) !== cellsAt(turns));
  return { shape, turns: next ?? turns };
}

/** Alle Felder auf dem Weg, damit auch schnelle Striche keine Lücken haben. */
function cellsBetween(from: Cell, to: Cell): Cell[] {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  return Array.from({ length: steps }, (_, i) => ({
    x: Math.round(from.x + ((to.x - from.x) * (i + 1)) / steps),
    y: Math.round(from.y + ((to.y - from.y) * (i + 1)) / steps),
  }));
}
