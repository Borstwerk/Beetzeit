import { overlaps } from './area';
import type { Area, Bed, Garden, GardenSite, SiteThing, SiteThingKind, WoodyKind } from './types';

/** Der ganze Garten von oben: Jedes Beet hat einen Platz, auch wenn noch niemand einen gewählt hat. */
export interface GardenLayout {
  readonly cols: number;
  readonly rows: number;
  readonly beds: readonly PlacedBed[];
  readonly things: readonly SiteThing[];
}

type SiteSize = Pick<GardenLayout, 'cols' | 'rows'>;

export interface PlacedBed {
  readonly bed: Bed;
  readonly area: Area;
}

/** In Feldern zu 25 cm, also 3 bis 30 Meter. */
export const SITE_LIMITS = { min: 12, max: 120 } as const;
export const MAX_THINGS = 60;
const USUAL_SITE = { cols: 32, rows: 24 } as const;
/** So viel Platz bleibt um Beete, für die sich noch niemand einen Platz überlegt hat. */
const WALKWAY = 2;
const GROWTH_STEP = 8;

interface ThingKind {
  /** Größe beim Einfügen, in Feldern. */
  readonly w: number;
  readonly h: number;
  /** Höhen zur Auswahl in Metern, die übliche zuerst. Leer bei allem, was flach ist. */
  readonly heights: readonly number[];
  /** Steht im Weg: Hier kann nicht auch noch ein Beet sein. Unter Bäumen geht das. */
  readonly isSolid: boolean;
}

export const THING_KINDS: Readonly<Record<SiteThingKind, ThingKind>> = {
  house: { w: 20, h: 12, heights: [6, 3, 9], isSolid: true },
  shed: { w: 10, h: 8, heights: [2.5, 3], isSolid: true },
  tree: { w: 12, h: 12, heights: [6, 3, 10, 15], isSolid: false },
  hedge: { w: 16, h: 2, heights: [2, 1, 3], isSolid: true },
  fence: { w: 16, h: 1, heights: [2, 1], isSolid: true },
  path: { w: 4, h: 16, heights: [], isSolid: false },
};

/** Ordnet alles an. Was keinen gültigen Platz hat, bekommt einen freien, notfalls wächst der Garten. */
export function layoutOf({ beds, site }: Pick<Garden, 'beds' | 'site'>): GardenLayout {
  const things = site?.things ?? [];
  const solids = things.filter(({ kind }) => THING_KINDS[kind].isSolid).map(({ area }) => area);
  const chosen = site ? chosenPlaces(beds, site, solids) : [];
  const missing = beds.filter((bed) => !chosen.some((placed) => placed.bed === bed));
  const { size, placed } = placeMissing(missing, site ?? USUAL_SITE, chosen, solids);
  return { ...size, beds: inOrder(site ? placed : centred(size, placed), beds), things };
}

/** Beete an ihrem gewählten Platz, sofern er noch passt und frei ist. */
function chosenPlaces(beds: readonly Bed[], site: GardenSite, solids: readonly Area[]): PlacedBed[] {
  const placed: PlacedBed[] = [];
  for (const bed of beds) {
    const place = site.places[bed.id];
    const area = place && { ...place, w: bed.cols, h: bed.rows };
    const taken = [...solids, ...placed.map((other) => other.area)];
    if (area && isInside(site, area) && isFree(area, taken)) placed.push({ bed, area });
  }
  return placed;
}

/** Sucht für jedes übrige Beet einen freien Platz und macht den Garten dafür so groß wie nötig. */
function placeMissing(
  beds: readonly Bed[],
  { cols, rows }: SiteSize,
  chosen: readonly PlacedBed[],
  solids: readonly Area[],
): { readonly size: SiteSize; readonly placed: readonly PlacedBed[] } {
  const placed = [...chosen];
  let size = { cols, rows };
  for (const bed of beds) {
    const taken = [...solids, ...placed.map(({ area }) => area)];
    const area = freeSpot(size, { w: bed.cols, h: bed.rows }, taken);
    size = {
      cols: Math.max(size.cols, area.x + area.w + WALKWAY),
      rows: Math.max(size.rows, area.y + area.h + WALKWAY),
    };
    placed.push({ bed, area });
  }
  return { size, placed };
}

/** So lässt sich eine Anordnung speichern. */
export function siteFrom({ cols, rows, beds, things }: GardenLayout): GardenSite {
  return {
    cols,
    rows,
    places: Object.fromEntries(beds.map(({ bed, area: { x, y } }) => [bed.id, { x, y }])),
    things,
  };
}

/** Fläche eines Beets oder einer Sache. */
export function areaOf({ beds, things }: GardenLayout, id: string): Area | undefined {
  return (beds.find(({ bed }) => bed.id === id) ?? things.find((thing) => thing.id === id))?.area;
}

export function withThings(layout: GardenLayout, things: readonly SiteThing[]): GardenLayout {
  return { ...layout, things };
}

/** Sagt, was für ein Baum oder was für eine Hecke es ist. Was an der alten Art erledigt war, gilt dann nicht mehr. */
export function withPlant(thing: SiteThing, plant: WoodyKind | undefined): SiteThing {
  const { id, kind, area, heightM } = thing;
  if (plant === thing.plant) return thing;
  return {
    id,
    kind,
    area,
    ...(heightM === undefined ? {} : { heightM }),
    ...(plant === undefined ? {} : { plant }),
  };
}

/** Schiebt eine Fläche vom Rand zurück in den Garten, soweit sie hineinpasst. */
export function keptInside({ cols, rows }: SiteSize, area: Area): Area {
  const within = (start: number, limit: number): number => Math.max(0, Math.min(start, limit));
  return { ...area, x: within(area.x, cols - area.w), y: within(area.y, rows - area.h) };
}

/** Zieht eine Fläche an ihrer Südostecke auf, höchstens bis zum Rand des Gartens. */
export function stretchedTo({ cols, rows }: SiteSize, area: Area, corner: Pick<Area, 'x' | 'y'>): Area {
  const length = (start: number, end: number, limit: number): number =>
    Math.max(1, Math.min(end, limit) - start);
  return { ...area, w: length(area.x, corner.x, cols), h: length(area.y, corner.y, rows) };
}

/** Setzt ein Beet oder eine Sache auf eine andere Fläche. Ob das geht, sagt `placeProblem`. */
export function withArea(layout: GardenLayout, id: string, area: Area): GardenLayout {
  return {
    ...layout,
    beds: layout.beds.map((placed) => (placed.bed.id === id ? { ...placed, area } : placed)),
    things: layout.things.map((thing) => (thing.id === id ? { ...thing, area } : thing)),
  };
}

/** Warum das Beet oder die Sache dort nicht stehen kann – oder `undefined`. */
export function placeProblem(layout: GardenLayout, id: string, area: Area): string | undefined {
  if (!isInside(layout, area)) return 'Das ragt aus dem Garten hinaus.';
  const solids = solidItems(layout);
  const isSolid = solids.some((item) => item.id === id);
  const others = solids.filter((item) => item.id !== id).map((item) => item.area);
  return isSolid && !isFree(area, others) ? 'Hier steht schon etwas.' : undefined;
}

/** Warum der Garten nicht so klein sein kann – oder `undefined`. */
export function siteSizeProblem(layout: GardenLayout, size: SiteSize): string | undefined {
  const isOutside = [...layout.beds, ...layout.things].some(({ area }) => !isInside(size, area));
  return isOutside ? 'So klein geht es nicht, am Rand steht noch etwas.' : undefined;
}

/**
 * Stellt etwas Neues an einen freien Platz. Fehlt der, wächst der Garten nach Norden: Dorthin fällt der
 * Schatten, und die Beete behalten vorerst ihre Sonne. `undefined`, wenn der Garten schon zu groß ist.
 */
export function withNewThing(
  layout: GardenLayout,
  id: string,
  kind: SiteThingKind,
): GardenLayout | undefined {
  const { w, h, heights } = THING_KINDS[kind];
  const [heightM] = heights;
  const size = { w: Math.min(w, layout.cols), h };
  const taken = [...layout.beds, ...layout.things].map(({ area }) => withWalkway(area));
  const spot = positions(layout, size, 0).find((area) => isFree(area, taken));
  const rowsAdded = spot ? 0 : h + WALKWAY;
  if (layout.rows + rowsAdded > SITE_LIMITS.max || layout.things.length >= MAX_THINGS) return undefined;
  const roomy = shiftedSouth(layout, rowsAdded);
  const thing: SiteThing = {
    id,
    kind,
    area: spot ?? { x: 0, y: 0, ...size },
    ...(heightM === undefined ? {} : { heightM }),
  };
  return { ...roomy, things: [...roomy.things, thing] };
}

function shiftedSouth(layout: GardenLayout, rows: number): GardenLayout {
  const shift = <Item extends { readonly area: Area }>(item: Item): Item => ({
    ...item,
    area: { ...item.area, y: item.area.y + rows },
  });
  return {
    cols: layout.cols,
    rows: layout.rows + rows,
    beds: layout.beds.map(shift),
    things: layout.things.map(shift),
  };
}

function withWalkway({ x, y, w, h }: Area): Area {
  return { x: x - WALKWAY, y: y - WALKWAY, w: w + 2 * WALKWAY, h: h + 2 * WALKWAY };
}

function solidItems({ beds, things }: GardenLayout): { readonly id: string; readonly area: Area }[] {
  return [
    ...beds.map(({ bed, area }) => ({ id: bed.id, area })),
    ...things.filter(({ kind }) => THING_KINDS[kind].isSolid),
  ];
}

export function isInside({ cols, rows }: SiteSize, { x, y, w, h }: Area): boolean {
  return x >= 0 && y >= 0 && x + w <= cols && y + h <= rows;
}

function isFree(area: Area, taken: readonly Area[]): boolean {
  return !taken.some((other) => overlaps(other, area));
}

type Size = Pick<Area, 'w' | 'h'>;

/** Sucht reihenweise von Nordwesten, mit etwas Abstand zu allem. Unterhalb ist immer Platz. */
function freeSpot(size: SiteSize, wanted: Size, taken: readonly Area[]): Area {
  const spacious = taken.map(withWalkway);
  for (let growth = 0; ; growth += GROWTH_STEP) {
    const site = {
      cols: Math.max(size.cols, wanted.w + 2 * WALKWAY, Math.min(size.cols + growth, SITE_LIMITS.max)),
      rows: size.rows + growth,
    };
    const spot = positions(site, wanted, WALKWAY).find((area) => isFree(area, spacious));
    if (spot) return spot;
  }
}

function positions(site: SiteSize, { w, h }: Size, margin: number): Area[] {
  const across = Math.max(0, site.cols - w - 2 * margin + 1);
  const down = Math.max(0, site.rows - h - 2 * margin + 1);
  return Array.from({ length: across * down }, (_, i) => ({
    x: margin + (i % across),
    y: margin + Math.floor(i / across),
    w,
    h,
  }));
}

function centred(size: SiteSize, placed: readonly PlacedBed[]): PlacedBed[] {
  const right = Math.max(0, ...placed.map(({ area }) => area.x + area.w));
  const bottom = Math.max(0, ...placed.map(({ area }) => area.y + area.h));
  const dx = Math.floor((size.cols - WALKWAY - right) / 2);
  const dy = Math.floor((size.rows - WALKWAY - bottom) / 2);
  return placed.map(({ bed, area }) => ({ bed, area: { ...area, x: area.x + dx, y: area.y + dy } }));
}

function inOrder(placed: readonly PlacedBed[], beds: readonly Bed[]): PlacedBed[] {
  return [...placed].sort((a, b) => beds.indexOf(a.bed) - beds.indexOf(b.bed));
}
