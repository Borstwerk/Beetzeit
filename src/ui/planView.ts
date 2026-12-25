import { overlaps } from '../domain/area';
import type { BedYear } from '../domain/bedYear';
import { familyOf, plantById } from '../domain/catalog';
import { growthAt } from '../domain/growth';
import type { Area, Bed, GardenDay, Planting } from '../domain/types';
import { button, h } from './dom';
import { plantingLabel } from './wording';

export interface PlanViewOptions {
  readonly onSelect: (plantingId: string) => void;
  /** Eine freie Fläche wurde angetippt oder aufgezogen. */
  readonly onPickArea: (area: Area) => void;
}

export interface PlanViewState {
  readonly bedYear: BedYear;
  readonly day: GardenDay;
  readonly selectedId: string | undefined;
  readonly area: Area | undefined;
  readonly isMoving: boolean;
}

export interface PlanView {
  readonly element: HTMLElement;
  update(state: PlanViewState): void;
}

interface Cell {
  readonly x: number;
  readonly y: number;
  readonly element: HTMLButtonElement;
}

/** Das Beet von oben als Plan zum Bearbeiten. Funktioniert auch ohne 3D und mit der Tastatur. */
export function createPlanView(options: PlanViewOptions): PlanView {
  const grid = h('div', { class: 'plan-grid', attributes: { role: 'group' } });
  const highlight = h('div', { class: 'plan-highlight', attributes: { 'aria-hidden': 'true' } });
  let state: PlanViewState | undefined;
  let cells: Cell[] = [];
  let tiles = new Map<Planting, HTMLButtonElement>();
  /** Feld, von dem aus eine Fläche aufgezogen wird, und der bisher größte freie Bereich. */
  let drag: { readonly from: Cell; area: Area } | undefined;

  const showArea = (area: Area | undefined): void => {
    highlight.hidden = area === undefined;
    if (area) place(highlight, area);
  };
  const isFree = (area: Area): boolean =>
    [...tiles].every(([planting, tile]) => tile.hidden || !overlaps(planting.area, area));
  const extendTo = (cell: Pick<Cell, 'x' | 'y'>): void => {
    if (!drag || state?.isMoving) return;
    const area = spanning(drag.from, cell);
    if (!isFree(area)) return;
    drag.area = area;
    showArea(area);
  };

  grid.addEventListener('pointerdown', (event) => {
    const from = cells.find((cell) => cell.element === event.target);
    if (!from || event.button !== 0) return;
    drag = { from, area: spanning(from, from) };
    grid.setPointerCapture(event.pointerId);
    showArea(drag.area);
  });
  grid.addEventListener('pointermove', (event) => {
    if (drag && state) extendTo(cellUnder(grid, state.bedYear.bed, event));
  });
  grid.addEventListener('pointerup', () => {
    const picked = drag?.area;
    drag = undefined;
    if (picked) options.onPickArea(picked);
  });
  grid.addEventListener('pointercancel', () => {
    drag = undefined;
    showArea(state?.area);
  });
  grid.addEventListener('keydown', (event) => {
    const current = cells.find((cell) => cell.element === event.target);
    const next = current && nextCell(cells, current, event.key);
    if (!next) return;
    event.preventDefault();
    focusCell(cells, next);
  });

  const createCell = (x: number, y: number): Cell => {
    const element = button('', 'plan-cell', () => undefined);
    element.setAttribute('aria-label', `Reihe ${y + 1}, Feld ${x + 1}, frei`);
    element.tabIndex = -1;
    element.addEventListener('click', (event) => {
      // Finger und Maus erledigt schon `pointerup`; hier bleibt die Tastatur.
      if (event.detail !== 0) return;
      const start = event.shiftKey && state?.area ? { x: state.area.x, y: state.area.y } : { x, y };
      const area = spanning(start, { x, y });
      options.onPickArea(isFree(area) ? area : spanning({ x, y }, { x, y }));
    });
    place(element, { x, y, w: 1, h: 1 });
    return { x, y, element };
  };
  const createTile = (planting: Planting, { plantings }: BedYear): HTMLButtonElement => {
    const tile = button(plantingLabel(planting, plantings), 'plan-tile', () => {
      options.onSelect(planting.id);
    });
    place(tile, planting.area);
    tile.style.setProperty('--family', familyOf(plantById(planting.plantId)).color);
    return tile;
  };

  return {
    element: h('div', { class: 'plan' }, grid),
    update(next) {
      const { bedYear, day, selectedId, isMoving } = next;
      const { bed, plantings } = bedYear;
      if (bed !== state?.bedYear.bed) {
        grid.setAttribute('aria-label', `${bed.name} von oben, Norden ist oben`);
        grid.style.setProperty('--cols', String(bed.cols));
        grid.style.setProperty('--rows', String(bed.rows));
        cells = Array.from({ length: bed.cols * bed.rows }, (_, i) =>
          createCell(i % bed.cols, Math.floor(i / bed.cols)),
        );
      }
      if (bedYear !== state?.bedYear) {
        tiles = new Map(plantings.map((planting) => [planting, createTile(planting, bedYear)]));
        grid.replaceChildren(...cells.map((cell) => cell.element), highlight, ...tiles.values());
      }
      state = next;

      grid.dataset.moving = String(isMoving);
      for (const [planting, tile] of tiles) {
        const isSelected = planting.id === selectedId;
        const isStanding = growthAt(plantById(planting.plantId), planting, day) !== undefined;
        // Beim Versetzen gibt die Pflanzung ihren Platz frei, damit sie auch ein Stück rücken kann.
        tile.hidden = !isStanding || (isMoving && isSelected);
        tile.disabled = isMoving;
        tile.setAttribute('aria-pressed', String(isSelected));
      }
      for (const { x, y, element } of cells) element.hidden = !isFree({ x, y, w: 1, h: 1 });
      keepOneCellReachable(cells);
      if (!drag) {
        const selected = plantings.find((planting) => planting.id === selectedId);
        showArea(isMoving ? selected?.area : next.area);
      }
    },
  };
}

function place(element: HTMLElement, { x, y, w, h: height }: Area): void {
  element.style.gridArea = `${y + 1} / ${x + 1} / span ${height} / span ${w}`;
}

function spanning(a: Pick<Cell, 'x' | 'y'>, b: Pick<Cell, 'x' | 'y'>): Area {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x) + 1,
    h: Math.abs(a.y - b.y) + 1,
  };
}

function cellUnder(grid: HTMLElement, bed: Bed, event: PointerEvent): { x: number; y: number } {
  const bounds = grid.getBoundingClientRect();
  const left = bounds.left + grid.clientLeft;
  const top = bounds.top + grid.clientTop;
  const clamp = (value: number, count: number): number => Math.min(count - 1, Math.max(0, Math.floor(value)));
  return {
    x: clamp(((event.clientX - left) / grid.clientWidth) * bed.cols, bed.cols),
    y: clamp(((event.clientY - top) / grid.clientHeight) * bed.rows, bed.rows),
  };
}

const DIRECTIONS: Readonly<Record<string, readonly [dx: number, dy: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Nächstes freies Feld in Pfeilrichtung. Bepflanzte Felder werden übersprungen. */
function nextCell(cells: readonly Cell[], from: Cell, key: string): Cell | undefined {
  const [dx, dy] = DIRECTIONS[key] ?? [0, 0];
  if (dx === 0 && dy === 0) return undefined;
  const distance = (cell: Cell): number => (cell.x - from.x) * dx + (cell.y - from.y) * dy;
  return cells
    .filter((cell) => !cell.element.hidden && distance(cell) > 0)
    .filter((cell) => (dx === 0 ? cell.x === from.x : cell.y === from.y))
    .sort((a, b) => distance(a) - distance(b))[0];
}

function focusCell(cells: readonly Cell[], cell: Cell): void {
  for (const other of cells) other.element.tabIndex = -1;
  cell.element.tabIndex = 0;
  cell.element.focus();
}

/** Mit Tab erreicht man genau ein Feld, die übrigen mit den Pfeiltasten. */
function keepOneCellReachable(cells: readonly Cell[]): void {
  const free = cells.filter((cell) => !cell.element.hidden);
  const [reachable = free[0]] = free.filter((cell) => cell.element.tabIndex === 0);
  for (const cell of cells) cell.element.tabIndex = cell === reachable ? 0 : -1;
}
