import { overlaps } from '../domain/area';
import type { BedYear } from '../domain/bedYear';
import { familyOf, plantById } from '../domain/catalog';
import { standsOn } from '../domain/season';
import { soilCells } from '../domain/bedShape';
import { fitsInBed } from '../domain/garden';
import { isStone } from '../domain/plantingStones';
import type { Area, Bed, GardenDay, Planting } from '../domain/types';
import { bedDrawing } from './bedDrawing';
import { button, h } from './dom';
import { cellUnder, handleArrowKeys, keepOneCellReachable, type GridCell } from './gridKeys';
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

/** Das Beet von oben als Plan zum Bearbeiten. Funktioniert auch ohne 3D und mit der Tastatur. */
export function createPlanView(options: PlanViewOptions): PlanView {
  const grid = h('div', { class: 'plan-grid', attributes: { role: 'group' } });
  const highlight = h('div', { class: 'plan-highlight', attributes: { 'aria-hidden': 'true' } });
  let state: PlanViewState | undefined;
  let drawing: SVGSVGElement | undefined;
  let cells: GridCell[] = [];
  let tiles = new Map<Planting, HTMLButtonElement>();
  /** Feld, von dem aus eine Fläche aufgezogen wird, und der bisher größte freie Bereich. */
  let drag: { readonly from: GridCell; area: Area } | undefined;

  const showArea = (area: Area | undefined): void => {
    highlight.hidden = area === undefined;
    if (area) place(highlight, area);
  };
  const isFree = (area: Area): boolean =>
    state !== undefined &&
    fitsInBed(state.bedYear.bed, area) &&
    [...tiles].every(([planting, tile]) => tile.hidden || !overlaps(planting.area, area));
  const extendTo = (cell: Pick<GridCell, 'x' | 'y'>): void => {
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
    handleArrowKeys(event, cells);
  });

  const createCell = (bed: Bed, x: number, y: number): GridCell => {
    const element = button('', 'plan-cell', () => undefined);
    element.setAttribute(
      'aria-label',
      `Reihe ${y + 1}, Feld ${x + 1}, ${isStone(bed, x, y) ? 'Pflanzstein, ' : ''}frei`,
    );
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
    tile.classList.toggle('upright', planting.area.w === 1 && planting.area.h > 1);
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
        cells = soilCells(bed).map(({ x, y }) => createCell(bed, x, y));
        drawing = bedDrawing(bed);
      }
      if (bedYear !== state?.bedYear) {
        tiles = new Map(plantings.map((planting) => [planting, createTile(planting, bedYear)]));
        grid.replaceChildren(
          ...(drawing ? [drawing] : []),
          ...cells.map((cell) => cell.element),
          highlight,
          ...tiles.values(),
        );
      }
      state = next;

      grid.dataset.moving = String(isMoving);
      for (const [planting, tile] of tiles) {
        const isSelected = planting.id === selectedId;
        const isStanding = standsOn(planting, day);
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

function spanning(a: Pick<GridCell, 'x' | 'y'>, b: Pick<GridCell, 'x' | 'y'>): Area {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x) + 1,
    h: Math.abs(a.y - b.y) + 1,
  };
}
