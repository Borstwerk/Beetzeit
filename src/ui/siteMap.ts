import { WOODY_PLANTS } from '../domain/catalog/woodyPlants';
import { sunMap } from '../domain/shade';
import type { GardenLayout, PlacedBed } from '../domain/site';
import type { Area, SiteThing, SiteThingKind } from '../domain/types';
import { bedShapes } from './bedDrawing';
import { svg } from './dom';
import { thingLabel } from './wording';

/** So viel Sonne gilt auf der Karte als volle Sonne. */
const FULL_SUN_HOURS = 9;
const DARKEST = 0.6;
/** Schriftgröße in Feldern. In großen Gärten sind die Felder kleiner, dort muss sie mitwachsen. */
const SMALLEST_FONT = 1.25;
const CELLS_PER_FONT = 34;
/** Ein Buchstabe ist im Schnitt etwa halb so breit wie hoch. */
const LETTER_WIDTH = 0.55;
/** Ein wenig darf die Schrift über das Beet hinausstehen, der Weg daneben ist frei. */
const TEXT_OVERHANG = 0.8;
/** Kleiner ist auf dem Handy nicht mehr zu lesen. */
const SMALLEST_SHARE = 0.7;
/** Alle paar Felder sitzt eine Frucht im Laub. */
const CELLS_PER_FRUIT = 2.2;
/** Der sichtbare Punkt und die größere Fläche ringsum, die noch auf den Finger hört, in Schriftgrößen. */
const HANDLE = { dot: 0.5, touch: 1.4 } as const;
const SLAB = 2;
/** Wege unten, Baumkronen oben. */
const PAINT_ORDER: readonly SiteThing['kind'][] = ['path', 'house', 'shed', 'hedge', 'fence', 'tree'];

interface SiteMapState {
  readonly layout: GardenLayout;
  readonly selectedId: string | undefined;
  /** Steht gerade dort, wo es nicht stehen kann. */
  readonly isBlocked: boolean;
  readonly hoursOf: (placed: PlacedBed) => number;
}

/** Zeichnet den Garten von oben. Jedes Ding trägt seine Kennung in `data-id`. Ein Feld ist eine Einheit. */
export function siteMapContent({ layout, selectedId, isBlocked, hoursOf }: SiteMapState): SVGElement[] {
  const { cols, rows, beds, things } = layout;
  const fontSize = Math.max(SMALLEST_FONT, Math.max(cols, rows) / CELLS_PER_FONT);
  const ordered = [...things].sort((a, b) => PAINT_ORDER.indexOf(a.kind) - PAINT_ORDER.indexOf(b.kind));
  const drawn = ordered.map((thing) =>
    item(thing.id, thingLabel(thing), thing.area, `thing-${thing.kind}`, thingShapes(thing)),
  );
  const firstTree = ordered.findIndex(({ kind }) => kind === 'tree');
  const trees = firstTree === -1 ? [] : drawn.splice(firstTree);
  const all = [...drawn, ...beds.map((placed) => bedItem(placed, hoursOf(placed), fontSize)), ...trees];
  for (const element of all) {
    const isSelected = element.dataset.id === selectedId;
    element.setAttribute('aria-pressed', String(isSelected));
    element.classList.toggle('blocked', isSelected && isBlocked);
  }
  return [
    svg('rect', { class: 'site-lawn', width: String(cols), height: String(rows) }),
    shadeTiles(layout),
    ...all,
    ...things.filter(({ id }) => id === selectedId).map((thing) => stretchHandle(thing, fontSize)),
  ];
}

/** Kleines Bild für die Knöpfe, gezeichnet wie auf der Karte. */
export function thingIcon(kind: SiteThingKind): SVGElement {
  const area = ICON_AREA[kind];
  return svg(
    'svg',
    { class: 'thing-icon', viewBox: '0 0 12 12', 'aria-hidden': 'true' },
    svg('g', { class: `thing-${kind}` }, ...thingShapes({ kind, area })),
  );
}

const ICON_AREA: Readonly<Record<SiteThingKind, Area>> = {
  house: { x: 0, y: 2, w: 12, h: 8 },
  shed: { x: 2, y: 3, w: 8, h: 6 },
  tree: { x: 0, y: 0, w: 12, h: 12 },
  hedge: { x: 0, y: 4, w: 12, h: 4 },
  fence: { x: 0, y: 5, w: 12, h: 2 },
  path: { x: 3, y: 0, w: 6, h: 12 },
};

/** An diesem Punkt lässt sich die Größe ziehen. Mit der Tastatur geht das über die Zahlenfelder daneben. */
function stretchHandle({ id, area }: SiteThing, fontSize: number): SVGElement {
  const corner = { cx: String(area.x + area.w), cy: String(area.y + area.h) };
  return svg(
    'g',
    { class: 'site-handle', 'data-stretches': id, 'aria-hidden': 'true' },
    svg('circle', { ...corner, class: 'site-handle-touch', r: String(fontSize * HANDLE.touch) }),
    svg('circle', { ...corner, r: String(fontSize * HANDLE.dot) }),
  );
}

function shadeTiles(layout: GardenLayout): SVGElement {
  const { tile, cols, hours } = sunMap(layout);
  const tiles = hours.flatMap((value, i) => {
    const darkness = DARKEST * Math.max(0, 1 - value / FULL_SUN_HOURS);
    if (darkness < 0.02) return [];
    const [x, y] = [(i % cols) * tile, Math.floor(i / cols) * tile];
    return [
      svg('rect', {
        ...rectangle({
          x,
          y,
          w: Math.min(tile, layout.cols - x),
          h: Math.min(tile, layout.rows - y),
        }),
        opacity: darkness.toFixed(2),
      }),
    ];
  });
  return svg('g', { class: 'site-shade', 'aria-hidden': 'true' }, ...tiles);
}

function bedItem(placed: PlacedBed, hours: number, fontSize: number): SVGGElement {
  const { bed, area } = placed;
  const ground = svg('g', { transform: `translate(${area.x} ${area.y})` }, ...bedShapes(bed));
  const middle = { x: String(area.x + area.w / 2), 'text-anchor': 'middle' };
  const y = area.y + area.h / 2;
  const line = (text: string, below: number): SVGElement => {
    const size = fittingFont(text, area.w, fontSize);
    const element = svg('text', { ...middle, y: String(y + below), 'font-size': String(size) });
    element.textContent = text;
    return element;
  };
  const long = `${Math.round(hours)} Std. Sonne`;
  const isRoomy = fittingFont(long, area.w, fontSize) === fontSize;
  const name = line(bed.name, 0);
  const sun = line(isRoomy ? long : `${Math.round(hours)} Std.`, fontSize * 1.15);
  return item(bed.id, `${bed.name}, etwa ${Math.round(hours)} Stunden Sonne`, area, `site-bed ${bed.kind}`, [
    ground,
    name,
    sun,
  ]);
}

/** Schreibt kleiner, wenn der Text sonst in das Beet nebenan ragte. */
function fittingFont(text: string, width: number, usual: number): number {
  const fitting = (width + TEXT_OVERHANG) / (text.length * LETTER_WIDTH);
  return Math.max(usual * SMALLEST_SHARE, Math.min(usual, fitting));
}

/** Der unsichtbare Rahmen macht auch schmale Dinge gut greifbar. */
function item(
  id: string,
  label: string,
  area: Area,
  className: string,
  shapes: readonly SVGElement[],
): SVGGElement {
  const element = svg(
    'g',
    { class: `site-item ${className}`, role: 'button', tabindex: '0', 'aria-label': label, 'data-id': id },
    ...shapes,
    svg('rect', {
      class: 'site-frame',
      ...rectangle({ x: area.x - 0.3, y: area.y - 0.3, w: area.w + 0.6, h: area.h + 0.6 }),
      rx: '0.4',
    }),
  );
  return element;
}

/** Früchte als bunte Punkte, damit man eine Beerenhecke von einer grünen unterscheidet. */
function fruitDots({ area, plant }: Pick<SiteThing, 'area' | 'plant'>): SVGElement[] {
  const color = plant && WOODY_PLANTS[plant].fruitColor;
  if (!color) return [];
  const { x, y, w, h } = area;
  const count = Math.max(3, Math.round(Math.max(w, h) / CELLS_PER_FRUIT));
  return Array.from({ length: count }, (_, i) => {
    // Zwei gegenläufige Reihen sehen zufällig genug aus und bleiben beim Verschieben gleich.
    const [along, across] = [(i + 0.5) / count, i % 2 === 0 ? 0.32 : 0.68];
    const [shareX, shareY] = w >= h ? [along, across] : [across, along];
    return svg('circle', {
      cx: String(x + w * shareX),
      cy: String(y + h * shareY),
      r: '0.3',
      fill: color,
    });
  });
}

function thingShapes({ kind, area, plant }: Pick<SiteThing, 'kind' | 'area' | 'plant'>): SVGElement[] {
  const { x, y, w, h } = area;
  switch (kind) {
    case 'tree':
      return [
        svg('ellipse', ellipse(area, 1)),
        svg('ellipse', { ...ellipse(area, 0.62), class: 'site-crown' }),
        svg('circle', { class: 'site-trunk', cx: String(x + w / 2), cy: String(y + h / 2), r: '0.7' }),
        ...fruitDots({ area: inner(area), ...(plant && { plant }) }),
      ];
    case 'house':
    case 'shed': {
      // Der First läuft wie im 3D-Bild über die lange Seite.
      const [dx, dy] = w >= h ? [w / 2, 0] : [0, h / 2];
      const [cx, cy] = [x + w / 2, y + h / 2];
      const ridge = { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy };
      return [
        svg('rect', rectangle(area)),
        svg('line', Object.fromEntries(Object.entries(ridge).map(([key, value]) => [key, String(value)]))),
      ];
    }
    case 'path':
      return Array.from({ length: Math.ceil(w / SLAB) * Math.ceil(h / SLAB) }, (_, i) => {
        const across = Math.ceil(w / SLAB);
        const [dx, dy] = [(i % across) * SLAB, Math.floor(i / across) * SLAB];
        const gap = 0.12;
        return svg(
          'rect',
          rectangle({
            x: x + dx + gap,
            y: y + dy + gap,
            w: Math.min(SLAB, w - dx) - 2 * gap,
            h: Math.min(SLAB, h - dy) - 2 * gap,
          }),
        );
      });
    case 'hedge':
      return [
        svg('rect', { ...rectangle(area), rx: '0.7' }),
        ...fruitDots({ area, ...(plant && { plant }) }),
      ];
    case 'fence':
      return [svg('rect', { ...rectangle(area), rx: '0.1' })];
  }
}

/** Die Mitte einer Krone, dort sitzen die Früchte. */
function inner({ x, y, w, h }: Area): Area {
  return { x: x + w * 0.2, y: y + h * 0.2, w: w * 0.6, h: h * 0.6 };
}

function rectangle({ x, y, w, h }: Area): Record<string, string> {
  return { x: String(x), y: String(y), width: String(w), height: String(h) };
}

function ellipse({ x, y, w, h }: Area, scale: number): Record<string, string> {
  return {
    cx: String(x + w / 2),
    cy: String(y + h / 2),
    rx: String((w / 2) * scale),
    ry: String((h / 2) * scale),
  };
}
