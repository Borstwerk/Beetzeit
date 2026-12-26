import { sunHoursIn } from '../../domain/shade';
import {
  SITE_LIMITS,
  THING_KINDS,
  areaOf,
  keptInside,
  placeProblem,
  siteSizeProblem,
  stretchedTo,
  withArea,
  withPlant,
  withNewThing,
  withThings,
  type GardenLayout,
} from '../../domain/site';
import type { Area, SiteThing, SiteThingKind } from '../../domain/types';
import { button, h, svg } from '../dom';
import { DIRECTIONS } from '../gridKeys';
import { siteMapContent, thingIcon } from '../siteMap';
import { THING_LABEL } from '../wording';
import { field } from './formParts';
import { cellsIn, metres, metresInput } from './metresInput';
import { bedDetails, nothingSelected, thingDetails } from './siteDetails';
import { connectDragging } from './siteDragging';

/** Karte zum Schieben, daneben die Einzelheiten zum Gewählten und alles, was sich dazustellen lässt. */
export class SiteEditor {
  readonly element: HTMLElement;
  private selectedId: string | undefined;

  private readonly map = svg('svg', {
    class: 'site-map',
    role: 'group',
    'aria-label': 'Garten von oben, Norden ist oben. Mit den Pfeiltasten lässt sich alles verschieben.',
  });
  private readonly message = h('p', { class: 'form-problem', attributes: { role: 'status' } });
  private readonly details = h('div', { class: 'site-details' });
  private readonly width: HTMLInputElement;
  private readonly length: HTMLInputElement;

  constructor(
    private layout: GardenLayout,
    private readonly createId: () => string,
  ) {
    this.width = metresInput(layout.cols, SITE_LIMITS.min, SITE_LIMITS.max);
    this.length = metresInput(layout.rows, SITE_LIMITS.min, SITE_LIMITS.max);
    for (const input of [this.width, this.length]) {
      input.addEventListener('change', () => {
        this.resizeSite();
      });
    }
    this.connectMap();
    const tools = h('div', { class: 'site-tools' }, this.details, this.addSection(), this.sizeSection());
    this.element = h('div', { class: 'site-editor' }, this.createCanvas(), tools);
    this.select(undefined);
  }

  get currentLayout(): GardenLayout {
    return this.layout;
  }

  private createCanvas(): HTMLElement {
    const canvas = h(
      'div',
      { class: 'site-canvas' },
      h('p', { class: 'site-compass' }, 'Norden ist oben. Mittags steht die Sonne unten, im Süden.'),
      this.map,
      this.message,
    );
    // Hinge das an der Karte selbst, nähme Chrome auch sie in die Tab-Reihenfolge auf.
    canvas.addEventListener('focusin', (event) => {
      const { id } = (event.target as HTMLElement | SVGElement).dataset;
      if (id !== undefined && id !== this.selectedId) this.select(id);
    });
    return canvas;
  }

  private addSection(): HTMLElement {
    const buttons = (Object.keys(THING_KINDS) as SiteThingKind[]).map((kind) =>
      withIcon(
        button(THING_LABEL[kind], 'plain-button', () => {
          this.add(kind);
        }),
        thingIcon(kind),
      ),
    );
    return h('section', {}, h('h3', {}, 'Dazustellen'), h('div', { class: 'button-row' }, ...buttons));
  }

  private sizeSection(): HTMLElement {
    return h(
      'section',
      {},
      h('h3', {}, 'Größe des Gartens'),
      h('div', { class: 'field-row' }, field('Breite in m', this.width), field('Länge in m', this.length)),
    );
  }

  private connectMap(): void {
    connectDragging(this.map, {
      onGrab: (id) => {
        this.select(id);
        if (id !== undefined) this.focusItem(id);
      },
      areaOf: (id) => areaOf(this.layout, id),
      size: () => this.layout,
      onMove: (id, spot) => {
        const area = areaOf(this.layout, id);
        if (area) this.hover(id, keptInside(this.layout, { ...area, ...spot }));
      },
      onStretch: (id, corner) => {
        const area = areaOf(this.layout, id);
        if (area) this.hover(id, stretchedTo(this.layout, area, corner));
      },
      onDrop: (id, start) => {
        this.drop(id, start);
      },
    });
    this.map.addEventListener('keydown', (event) => {
      this.handleKey(event);
    });
  }

  private select(id: string | undefined): void {
    this.selectedId = id;
    this.draw();
    this.showDetails();
  }

  private draw(): void {
    const { layout, map, selectedId } = this;
    const focused = map.contains(document.activeElement) ? (document.activeElement as SVGElement) : undefined;
    const area = selectedId === undefined ? undefined : areaOf(layout, selectedId);
    const problem = area && selectedId !== undefined ? placeProblem(layout, selectedId, area) : undefined;
    map.setAttribute('viewBox', `-0.5 -0.5 ${layout.cols + 1} ${layout.rows + 1}`);
    map.replaceChildren(
      ...siteMapContent({
        layout,
        selectedId,
        isBlocked: problem !== undefined,
        hoursOf: ({ bed }) => sunHoursIn(layout, bed),
      }),
    );
    this.message.textContent = problem ?? '';
    if (focused?.dataset.id !== undefined) this.focusItem(focused.dataset.id);
  }

  private focusItem(id: string): void {
    const items = [...this.map.querySelectorAll<SVGElement>('.site-item')];
    items.find((item) => item.dataset.id === id)?.focus({ preventScroll: true });
  }

  private showDetails(): void {
    this.details.replaceChildren(...this.detailsOfSelected());
  }

  private detailsOfSelected(): HTMLElement[] {
    const placed = this.layout.beds.find(({ bed }) => bed.id === this.selectedId);
    if (placed) return bedDetails(placed.bed, sunHoursIn(this.layout, placed.bed));
    const thing = this.layout.things.find(({ id }) => id === this.selectedId);
    return thing ? this.detailsOf(thing) : nothingSelected();
  }

  private detailsOf(thing: SiteThing): HTMLElement[] {
    const { id } = thing;
    return thingDetails(thing, this.layout.things, {
      onResize: (size) => this.reshape(id, () => size),
      onChangeHeight: (heightM) => {
        this.setThings((other) => (other.id === id ? { ...other, heightM } : other));
        this.draw();
      },
      onChangePlant: (plant) => {
        this.setThings((other) => (other.id === id ? withPlant(other, plant) : other));
        this.draw();
        this.showDetails();
        this.details.querySelector('select')?.focus();
      },
      onTurn: () => {
        if (this.reshape(id, ({ w, h: height }) => ({ w: height, h: w }))) this.showDetails();
      },
      onRemove: () => {
        this.remove(id);
      },
    });
  }

  /** Ändert Breite oder Länge. Am Rand wächst es in den Garten hinein. */
  private reshape(id: string, sizeFrom: (area: Area) => Partial<Area>): boolean {
    const area = areaOf(this.layout, id);
    return area !== undefined && this.change(id, keptInside(this.layout, { ...area, ...sizeFrom(area) }));
  }

  /** Übernimmt eine neue Fläche, wenn dort Platz ist. Sonst steht da, warum nicht. */
  private change(id: string, area: Area): boolean {
    const problem = placeProblem(this.layout, id, area);
    if (problem) {
      this.message.textContent = problem;
      return false;
    }
    this.layout = withArea(this.layout, id, area);
    this.draw();
    return true;
  }

  private add(kind: SiteThingKind): void {
    const id = this.createId();
    const next = withNewThing(this.layout, id, kind);
    if (!next) {
      this.message.textContent = 'Mehr passt nicht hinein. Räum erst etwas weg.';
      return;
    }
    this.layout = next;
    this.length.value = metres(next.rows);
    this.select(id);
    this.focusItem(id);
  }

  private remove(id: string): void {
    const { layout } = this;
    this.layout = withThings(
      layout,
      layout.things.filter((thing) => thing.id !== id),
    );
    this.select(undefined);
  }

  private setThings(update: (thing: SiteThing) => SiteThing): void {
    this.layout = withThings(this.layout, this.layout.things.map(update));
  }

  private resizeSite(): void {
    const { layout } = this;
    const size = { cols: cellsIn(this.width) ?? layout.cols, rows: cellsIn(this.length) ?? layout.rows };
    const problem = siteSizeProblem(layout, size);
    if (!problem) this.layout = { ...layout, ...size };
    this.width.value = metres(this.layout.cols);
    this.length.value = metres(this.layout.rows);
    this.draw();
    this.message.textContent = problem ?? '';
  }

  /** Unterwegs darf es über anderem schweben, erst beim Loslassen zählt es. */
  private hover(id: string, wanted: Area): void {
    const area = areaOf(this.layout, id);
    if (area && isSameArea(area, wanted)) return;
    this.layout = withArea(this.layout, id, wanted);
    this.draw();
  }

  private drop(id: string, start: Area): void {
    const area = areaOf(this.layout, id);
    if (area && placeProblem(this.layout, id, area) !== undefined) {
      this.layout = withArea(this.layout, id, start);
      this.draw();
      this.message.textContent = 'Dort steht schon etwas. Es ist wieder wie vorher.';
    }
    this.showDetails();
  }

  private handleKey(event: KeyboardEvent): void {
    const { layout, selectedId } = this;
    const area = selectedId === undefined ? undefined : areaOf(layout, selectedId);
    if (selectedId === undefined || !area) return;
    const step = DIRECTIONS[event.key];
    if (step) {
      event.preventDefault();
      if (this.change(selectedId, { ...area, x: area.x + step[0], y: area.y + step[1] })) this.showDetails();
    }
    if (event.key === 'Delete' && layout.things.some(({ id }) => id === selectedId)) this.remove(selectedId);
  }
}

function withIcon(element: HTMLButtonElement, icon: SVGElement): HTMLButtonElement {
  element.classList.add('thing-button');
  element.prepend(icon);
  return element;
}

function isSameArea(a: Area, b: Area): boolean {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
}
