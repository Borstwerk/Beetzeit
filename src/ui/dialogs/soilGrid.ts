import { isSoil, type BedGround } from '../../domain/bedShape';
import type { StoneFields } from '../../domain/types';
import { bedDrawing } from '../bedDrawing';
import { button, h } from '../dom';
import { cellUnder, handleArrowKeys, keepOneCellReachable, type GridCell } from '../gridKeys';

type Cell = Pick<GridCell, 'x' | 'y'>;

interface PaintHandlers {
  readonly onPaint: (cell: Cell, hasSoil: boolean) => void;
  /** Finger oder Maus sind losgelassen. */
  readonly onStrokeEnd: () => void;
}

interface SoilGrid {
  readonly element: HTMLElement;
  /** Ein Zug mit Finger oder Maus ist gerade im Gang. */
  readonly isPainting: boolean;
  draw(ground: BedGround, stoneFields: StoneFields | undefined): void;
}

/** Das Beet von oben, Feld für Feld zu malen oder zu radieren. Erst `draw` füllt es. */
export function createSoilGrid({ onPaint, onStrokeEnd }: PaintHandlers): SoilGrid {
  const element = h('div', {
    class: 'shape-grid',
    attributes: { role: 'group', 'aria-label': 'Beet von oben, Norden ist oben' },
  });
  let ground: BedGround = { cols: 0, rows: 0 };
  let cells: GridCell[] = [];
  const hasSoilAt = ({ x, y }: Cell): boolean => isSoil(ground, x, y);
  const stroke = connectPainting(element, {
    cellAt: (event) => cellUnder(element, ground, event),
    hasSoilAt,
    onPaint,
    onStrokeEnd,
  });
  element.addEventListener('keydown', (event) => {
    handleArrowKeys(event, cells);
  });

  return {
    element,
    get isPainting() {
      return stroke.isActive();
    },
    draw(next, stoneFields) {
      const isResized = next.cols !== ground.cols || next.rows !== ground.rows;
      ground = next;
      const drawing = bedDrawing({ ...ground, ...(stoneFields ? { stoneFields } : {}) });
      if (isResized) {
        element.style.setProperty('--cols', String(ground.cols));
        element.style.setProperty('--rows', String(ground.rows));
        cells = createCells(ground, (cell) => {
          onPaint(cell, !hasSoilAt(cell));
        });
        element.replaceChildren(drawing, ...cells.map((cell) => cell.element));
      } else {
        element.firstElementChild?.replaceWith(drawing);
      }
      for (const cell of cells) cell.element.setAttribute('aria-pressed', String(hasSoilAt(cell)));
      keepOneCellReachable(cells);
    },
  };
}

function createCells({ cols, rows }: BedGround, onToggle: (cell: Cell) => void): GridCell[] {
  return Array.from({ length: cols * rows }, (_, i) => {
    const cell = { x: i % cols, y: Math.floor(i / cols) };
    const element = button('', 'shape-cell', () => undefined);
    element.setAttribute('aria-label', `Reihe ${cell.y + 1}, Feld ${cell.x + 1}, Erde`);
    element.style.gridArea = `${cell.y + 1} / ${cell.x + 1}`;
    element.tabIndex = -1;
    element.addEventListener('click', (event) => {
      // Finger und Maus erledigt schon `pointerdown`; hier bleibt die Tastatur.
      if (event.detail === 0) onToggle(cell);
    });
    return { ...cell, element };
  });
}

interface PaintSurface extends PaintHandlers {
  readonly cellAt: (event: PointerEvent) => Cell;
  readonly hasSoilAt: (cell: Cell) => boolean;
}

/** Malt beim Ziehen über das Raster. Das erste Feld entscheidet, ob gemalt oder radiert wird. */
function connectPainting(
  grid: HTMLElement,
  { cellAt, hasSoilAt, onPaint, onStrokeEnd }: PaintSurface,
): { readonly isActive: () => boolean } {
  let stroke: { readonly paintsSoil: boolean; last: Cell } | undefined;

  const extend = (event: PointerEvent): void => {
    if (!stroke) return;
    const cell = cellAt(event);
    for (const passed of cellsBetween(stroke.last, cell)) onPaint(passed, stroke.paintsSoil);
    stroke.last = cell;
  };
  const end = (): void => {
    stroke = undefined;
    onStrokeEnd();
  };
  grid.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const cell = cellAt(event);
    stroke = { paintsSoil: !hasSoilAt(cell), last: cell };
    grid.setPointerCapture(event.pointerId);
    onPaint(cell, stroke.paintsSoil);
  });
  grid.addEventListener('pointermove', extend);
  grid.addEventListener('pointerup', (event) => {
    extend(event);
    end();
  });
  grid.addEventListener('pointercancel', end);
  return { isActive: () => stroke !== undefined };
}

/** Alle Felder auf dem Weg, damit auch schnelle Striche keine Lücken haben. */
function cellsBetween(from: Cell, to: Cell): Cell[] {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  return Array.from({ length: steps }, (_, i) => ({
    x: Math.round(from.x + ((to.x - from.x) * (i + 1)) / steps),
    y: Math.round(from.y + ((to.y - from.y) * (i + 1)) / steps),
  }));
}
