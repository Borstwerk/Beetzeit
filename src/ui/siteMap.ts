import { sunMap } from '../domain/shade';
import type { GardenLayout, PlacedBed } from '../domain/site';
import type { Area, SiteThing } from '../domain/types';
import { bedShapes } from './bedDrawing';
import { svg } from './dom';
import { THING_LABEL } from './wording';

/** So viel Sonne gilt auf der Karte als volle Sonne. */
const FULL_SUN_HOURS = 9;
const DARKEST = 0.6;
/** Schriftgröße in Feldern. In großen Gärten sind die Felder kleiner, dort muss sie mitwachsen. */
const SMALLEST_FONT = 1.25;
const CELLS_PER_FONT = 34;
/** Auf schmalen Beeten reicht der Platz nur für die Zahl. */
const NARROW = 6;
const SLAB = 2;
/** Wege unten, Baumkronen oben. */
const PAINT_ORDER: readonly SiteThing['kind'][] = ['path', 'house', 'shed', 'hedge', 'fence', 'tree'];

export interface SiteMapState {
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
    item(thing.id, THING_LABEL[thing.kind], thing.area, `thing-${thing.kind}`, thingShapes(thing)),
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
  ];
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
  const name = svg('text', { ...middle, y: String(y), 'font-size': String(fontSize) });
  name.textContent = bed.name;
  const sun = svg('text', { ...middle, y: String(y + fontSize * 1.15), 'font-size': String(fontSize) });
  sun.textContent = `${Math.round(hours)} Std.${area.w < NARROW ? '' : ' Sonne'}`;
  return item(bed.id, `${bed.name}, etwa ${Math.round(hours)} Stunden Sonne`, area, `site-bed ${bed.kind}`, [
    ground,
    name,
    sun,
  ]);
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

function thingShapes({ kind, area }: SiteThing): SVGElement[] {
  const { x, y, w, h } = area;
  switch (kind) {
    case 'tree':
      return [
        svg('ellipse', ellipse(area, 1)),
        svg('ellipse', { ...ellipse(area, 0.62), class: 'site-crown' }),
        svg('circle', { class: 'site-trunk', cx: String(x + w / 2), cy: String(y + h / 2), r: '0.7' }),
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
    case 'fence':
      return [svg('rect', { ...rectangle(area), rx: kind === 'hedge' ? '0.7' : '0.1' })];
  }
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
