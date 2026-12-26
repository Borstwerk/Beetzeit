import { overlaps } from '../domain/area';
import type { BedYear } from '../domain/bedYear';
import { familyOf, plantById } from '../domain/catalog';
import { standsOn } from '../domain/season';
import { soilCells } from '../domain/bedShape';
import { fitsInBed } from '../domain/garden';
import { isStone } from '../domain/plantingStones';
import type { Area, Bed, GardenDay, Planting } from '../domain/types';
import { connectAreaDragging, spanning } from './areaDragging';
import { bedDrawing } from './bedDrawing';
import { button, h } from './dom';
import { cellUnder, handleArrowKeys, keepOneCellReachable, type GridCell } from './gridKeys';
import { createPanning } from './planPanning';
import { plantingLabel } from './wording';

interface PlanViewOptions {
  readonly onSelect: (plantingId: string) => void;
  /** Eine freie Fläche wurde angetippt oder aufgezogen. */
  readonly onPickArea: (area: Area) => void;
}

interface PlanViewState {
  readonly bedYear: BedYear;
  readonly day: GardenDay;
  readonly selectedId: string | undefined;
  readonly area: Area | undefined;
  readonly isMoving: boolean;
}

/** Das Beet von oben als Plan zum Bearbeiten. Funktioniert auch ohne 3D und mit der Tastatur. */
export class PlanView {
  readonly element: HTMLElement;
  private readonly grid = h('div', { class: 'plan-grid', attributes: { role: 'group' } });
  private readonly highlight = h('div', { class: 'plan-highlight', attributes: { 'aria-hidden': 'true' } });
  private state: PlanViewState | undefined;
  private cells: readonly GridCell[] = [];
  private tiles: ReadonlyMap<Planting, HTMLButtonElement> = new Map();
  private readonly drag: { readonly isActive: () => boolean };

  constructor(private readonly options: PlanViewOptions) {
    this.element = h('div', { class: 'plan' }, ...createPanning(this.grid));
    this.drag = connectAreaDragging(this.grid, {
      cellOf: (target) => this.cells.find((cell) => cell.element === target),
      cellAt: (event) => this.state && cellUnder(this.grid, this.state.bedYear.bed, event),
      canStretchTo: (area) => this.state?.isMoving === false && this.isFree(area),
      onStretch: (area) => {
        this.showArea(area);
      },
      onPick: options.onPickArea,
      onCancel: () => {
        this.showArea(this.state?.area);
      },
    });
    this.grid.addEventListener('keydown', (event) => {
      handleArrowKeys(event, this.cells);
    });
  }

  update(next: PlanViewState): void {
    const { state: previous } = this;
    const { bedYear, isMoving, selectedId } = next;
    this.state = next;
    if (bedYear.bed !== previous?.bedYear.bed) this.drawBed(bedYear.bed);
    if (bedYear !== previous?.bedYear) this.drawPlantings(bedYear);
    this.grid.dataset.moving = String(isMoving);
    this.updateTiles(next);
    for (const { x, y, element } of this.cells) element.hidden = !this.isFree({ x, y, w: 1, h: 1 });
    keepOneCellReachable(this.cells);
    if (this.drag.isActive()) return;
    const selected = bedYear.plantings.find((planting) => planting.id === selectedId);
    this.showArea(isMoving ? selected?.area : next.area);
  }

  private drawBed(bed: Bed): void {
    this.grid.setAttribute('aria-label', `${bed.name} von oben, Norden ist oben`);
    this.element.style.setProperty('--cols', String(bed.cols));
    this.element.style.setProperty('--rows', String(bed.rows));
    this.cells = soilCells(bed).map(({ x, y }) => this.createCell(bed, x, y));
  }

  private drawPlantings(bedYear: BedYear): void {
    this.tiles = new Map(bedYear.plantings.map((planting) => [planting, this.createTile(planting, bedYear)]));
    this.grid.replaceChildren(
      bedDrawing(bedYear.bed),
      ...this.cells.map((cell) => cell.element),
      this.highlight,
      ...this.tiles.values(),
    );
  }

  private updateTiles({ day, isMoving, selectedId }: PlanViewState): void {
    for (const [planting, tile] of this.tiles) {
      const isSelected = planting.id === selectedId;
      const isStanding = standsOn(planting, day);
      // Beim Versetzen gibt die Pflanzung ihren Platz frei, damit sie auch ein Stück rücken kann.
      tile.hidden = !isStanding || (isMoving && isSelected);
      tile.disabled = isMoving;
      tile.setAttribute('aria-pressed', String(isSelected));
    }
  }

  private createCell(bed: Bed, x: number, y: number): GridCell {
    const element = button('', 'plan-cell', () => undefined);
    element.setAttribute(
      'aria-label',
      `Reihe ${y + 1}, Feld ${x + 1}, ${isStone(bed, x, y) ? 'Pflanzstein, ' : ''}frei`,
    );
    element.tabIndex = -1;
    element.addEventListener('click', (event) => {
      // Finger und Maus erledigt schon `pointerup`; hier bleibt die Tastatur.
      if (event.detail === 0) this.pickWithKeyboard({ x, y }, event.shiftKey);
    });
    place(element, { x, y, w: 1, h: 1 });
    return { x, y, element };
  }

  /** Mit der Umschalttaste reicht die Fläche von der gewählten Stelle bis hierher. */
  private pickWithKeyboard(cell: Pick<Area, 'x' | 'y'>, isExtending: boolean): void {
    const start = isExtending && this.state?.area ? this.state.area : cell;
    const area = spanning(start, cell);
    this.options.onPickArea(this.isFree(area) ? area : spanning(cell, cell));
  }

  private createTile(planting: Planting, { plantings }: BedYear): HTMLButtonElement {
    const tile = button(plantingLabel(planting, plantings), 'plan-tile', () => {
      this.options.onSelect(planting.id);
    });
    place(tile, planting.area);
    tile.classList.toggle('upright', planting.area.w === 1 && planting.area.h > 1);
    tile.style.setProperty('--family', familyOf(plantById(planting.plantId)).color);
    return tile;
  }

  private isFree(area: Area): boolean {
    return (
      this.state !== undefined &&
      fitsInBed(this.state.bedYear.bed, area) &&
      [...this.tiles].every(([planting, tile]) => tile.hidden || !overlaps(planting.area, area))
    );
  }

  private showArea(area: Area | undefined): void {
    this.highlight.hidden = area === undefined;
    if (area) place(this.highlight, area);
  }
}

function place(element: HTMLElement, { x, y, w, h: height }: Area): void {
  element.style.gridArea = `${y + 1} / ${x + 1} / span ${height} / span ${w}`;
}
