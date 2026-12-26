import { sunHoursIn } from '../../domain/shade';
import {
  SITE_LIMITS,
  THING_KINDS,
  areaOf,
  keptInside,
  placeProblem,
  siteFrom,
  siteSizeProblem,
  withArea,
  withNewThing,
  withThings,
  type GardenLayout,
} from '../../domain/site';
import type { Area, GardenSite, SiteThing, SiteThingKind } from '../../domain/types';
import { button, h, svg } from '../dom';
import { siteMapContent } from '../siteMap';
import { THING_LABEL } from '../wording';
import { openDialog } from './dialog';
import { cellsIn, metres, metresInput } from './metresInput';
import { bedDetails, nothingSelected, thingDetails } from './siteDetails';
import { connectDragging } from './siteDragging';

const ARROWS: Readonly<Record<string, readonly [dx: number, dy: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Der Garten von oben zum Anordnen: Beete schieben, Haus und Bäume eintragen und dabei sehen, wo Schatten ist. */
export function openSiteDialog(
  initial: GardenLayout,
  createId: () => string,
): Promise<GardenSite | undefined> {
  return openDialog('Dein Garten von oben', (close) => {
    const editor = createSiteEditor(initial, createId);
    return [
      h(
        'p',
        { class: 'quiet' },
        'Trag ein, was Schatten wirft. Je dunkler die Wiese, desto weniger Sonne kommt dort im Sommerhalbjahr an.',
      ),
      editor.element,
      h(
        'div',
        { class: 'dialog-actions' },
        button('Abbrechen', 'plain-button', () => {
          close();
        }),
        button('Übernehmen', 'primary-button', () => {
          close(siteFrom(editor.layout()));
        }),
      ),
    ];
  });
}

interface SiteEditor {
  readonly element: HTMLElement;
  readonly layout: () => GardenLayout;
}

function createSiteEditor(initial: GardenLayout, createId: () => string): SiteEditor {
  let layout = initial;
  let selectedId: string | undefined;

  const map = svg('svg', {
    class: 'site-map',
    role: 'group',
    'aria-label': 'Garten von oben, Norden ist oben. Mit den Pfeiltasten lässt sich alles verschieben.',
  });
  const message = h('p', { class: 'form-problem', attributes: { role: 'status' } });
  const details = h('div', { class: 'site-details' });
  const width = metresInput(layout.cols, SITE_LIMITS.min, SITE_LIMITS.max);
  const length = metresInput(layout.rows, SITE_LIMITS.min, SITE_LIMITS.max);

  const focusItem = (id: string): void => {
    const items = [...map.querySelectorAll<SVGElement>('.site-item')];
    items.find((item) => item.dataset.id === id)?.focus({ preventScroll: true });
  };
  const draw = (): void => {
    const focused = map.contains(document.activeElement) ? (document.activeElement as SVGElement) : undefined;
    const area = selectedId === undefined ? undefined : areaOf(layout, selectedId);
    const problem = area && selectedId !== undefined ? placeProblem(layout, selectedId, area) : undefined;
    const { cols, rows } = layout;
    map.setAttribute('viewBox', `-0.5 -0.5 ${cols + 1} ${rows + 1}`);
    map.replaceChildren(
      ...siteMapContent({
        layout,
        selectedId,
        isBlocked: problem !== undefined,
        hoursOf: ({ bed }) => sunHoursIn(layout, bed),
      }),
    );
    message.textContent = problem ?? '';
    if (focused?.dataset.id !== undefined) focusItem(focused.dataset.id);
  };
  const showDetails = (): void => {
    const placed = layout.beds.find(({ bed }) => bed.id === selectedId);
    const thing = layout.things.find(({ id }) => id === selectedId);
    details.replaceChildren(
      ...(placed
        ? bedDetails(placed.bed, sunHoursIn(layout, placed.bed))
        : thing
          ? detailsOf(thing)
          : nothingSelected()),
    );
  };
  const select = (id: string | undefined): void => {
    selectedId = id;
    draw();
    showDetails();
  };

  /** Übernimmt eine neue Fläche, wenn dort Platz ist. Sonst steht da, warum nicht. */
  const change = (id: string, area: Area): boolean => {
    const problem = placeProblem(layout, id, area);
    if (problem) {
      message.textContent = problem;
      return false;
    }
    layout = withArea(layout, id, area);
    draw();
    return true;
  };
  const remove = (id: string): void => {
    layout = withThings(
      layout,
      layout.things.filter((thing) => thing.id !== id),
    );
    select(undefined);
  };
  const add = (kind: SiteThingKind): void => {
    const id = createId();
    const next = withNewThing(layout, id, kind);
    if (!next) {
      message.textContent = 'Mehr passt nicht hinein. Räum erst etwas weg.';
      return;
    }
    layout = next;
    length.value = metres(layout.rows);
    select(id);
    focusItem(id);
  };
  const resizeSite = (): void => {
    const size = { cols: cellsIn(width) ?? layout.cols, rows: cellsIn(length) ?? layout.rows };
    const problem = siteSizeProblem(layout, size);
    if (!problem) layout = { ...layout, ...size };
    width.value = metres(layout.cols);
    length.value = metres(layout.rows);
    draw();
    message.textContent = problem ?? '';
  };
  const detailsOf = ({ id }: SiteThing): HTMLElement[] => {
    const current = (): SiteThing | undefined => layout.things.find((thing) => thing.id === id);
    const thing = current();
    if (!thing) return [];
    return thingDetails(thing, {
      onResize: (size) => {
        const area = current()?.area;
        // Am Rand wächst es in den Garten hinein.
        return area !== undefined && change(id, keptInside(layout, { ...area, ...size }));
      },
      onChangeHeight: (heightM) => {
        layout = withThings(
          layout,
          layout.things.map((other) => (other.id === id ? { ...other, heightM } : other)),
        );
        draw();
      },
      onTurn: () => {
        const area = current()?.area;
        if (area && change(id, keptInside(layout, { ...area, w: area.h, h: area.w }))) showDetails();
      },
      onRemove: () => {
        remove(id);
      },
    });
  };

  for (const input of [width, length]) input.addEventListener('change', resizeSite);
  connectDragging(map, {
    onGrab: (id) => {
      select(id);
      if (id !== undefined) focusItem(id);
    },
    areaOf: (id) => areaOf(layout, id),
    size: () => layout,
    onMove: (id, spot) => {
      const area = areaOf(layout, id);
      if (!area) return;
      const moved = keptInside(layout, { ...area, ...spot });
      if (moved.x === area.x && moved.y === area.y) return;
      // Unterwegs darf es über anderem schweben, erst beim Loslassen zählt es.
      layout = withArea(layout, id, moved);
      draw();
    },
    onDrop: (id, start) => {
      const area = areaOf(layout, id);
      const isBlocked = area !== undefined && placeProblem(layout, id, area) !== undefined;
      if (isBlocked) {
        layout = withArea(layout, id, start);
        draw();
        message.textContent = 'Dort steht schon etwas. Es steht wieder am alten Platz.';
      }
      showDetails();
    },
  });
  map.addEventListener('keydown', (event) => {
    const area = selectedId === undefined ? undefined : areaOf(layout, selectedId);
    const step = ARROWS[event.key];
    if (selectedId === undefined || !area) return;
    if (step) {
      event.preventDefault();
      if (change(selectedId, { ...area, x: area.x + step[0], y: area.y + step[1] })) showDetails();
    }
    if (event.key === 'Delete' && layout.things.some(({ id }) => id === selectedId)) remove(selectedId);
  });

  const canvas = h(
    'div',
    { class: 'site-canvas' },
    h('p', { class: 'site-compass' }, 'Norden ist oben. Mittags steht die Sonne unten, im Süden.'),
    map,
    message,
  );
  // Hinge das an der Karte selbst, nähme Chrome auch sie in die Tab-Reihenfolge auf.
  canvas.addEventListener('focusin', (event) => {
    const { id } = (event.target as HTMLElement | SVGElement).dataset;
    if (id !== undefined && id !== selectedId) select(id);
  });
  select(undefined);
  const tools = h('div', { class: 'site-tools' }, details, addSection(add), sizeSection(width, length));
  return { element: h('div', { class: 'site-editor' }, canvas, tools), layout: () => layout };
}

function addSection(onAdd: (kind: SiteThingKind) => void): HTMLElement {
  const buttons = (Object.keys(THING_KINDS) as SiteThingKind[]).map((kind) =>
    button(THING_LABEL[kind], 'plain-button', () => {
      onAdd(kind);
    }),
  );
  return h('section', {}, h('h3', {}, 'Dazustellen'), h('div', { class: 'button-row' }, ...buttons));
}

function sizeSection(width: HTMLInputElement, length: HTMLInputElement): HTMLElement {
  return h(
    'section',
    {},
    h('h3', {}, 'Größe des Gartens'),
    h(
      'div',
      { class: 'field-row' },
      h('label', { class: 'field' }, 'Breite in m', width),
      h('label', { class: 'field' }, 'Länge in m', length),
    ),
  );
}
