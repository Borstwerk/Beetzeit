import type { Place, Position } from '../../domain/places';
import { APPLE_BLOSSOM, GERMANY } from '../../domain/region';
import { svg } from '../dom';

/** So viele Tage vor oder nach dem Durchschnitt ist eine Farbe voll gesättigt. */
const FULL_COLOR_DAYS = 10;

const WEST = 5.7;
const NORTH = 55.2;
const UNITS_PER_DEGREE = 100;
/** Auf der Höhe von Kassel ist ein Längengrad so viel kürzer als ein Breitengrad. */
const LON_SCALE = Math.cos((51.3 * Math.PI) / 180);
const SIZE = { width: 600, height: 810 };

/** Zur Orientierung, damit man sich auf der Karte findet. */
const CITIES: readonly (Position & { name: string })[] = [
  { name: 'Hamburg', lat: 53.55, lon: 10.0 },
  { name: 'Rostock', lat: 54.09, lon: 12.1 },
  { name: 'Berlin', lat: 52.52, lon: 13.4 },
  { name: 'Köln', lat: 50.94, lon: 6.96 },
  { name: 'Leipzig', lat: 51.34, lon: 12.37 },
  { name: 'Frankfurt', lat: 50.11, lon: 8.68 },
  { name: 'Stuttgart', lat: 48.78, lon: 9.18 },
  { name: 'München', lat: 48.14, lon: 11.58 },
];

export interface RegionMap {
  readonly element: SVGSVGElement;
  mark(place: Place | undefined): void;
}

/** Karte aus Punkten: jeder Beobachtungsort, gefärbt danach, wie früh dort der Apfel blüht. */
export function createRegionMap(places: readonly Place[], onPick: (position: Position) => void): RegionMap {
  const marker = svg('circle', { class: 'map-marker', r: '15' });
  const element = svg(
    'svg',
    { class: 'region-map', viewBox: `0 0 ${SIZE.width} ${SIZE.height}`, 'aria-hidden': 'true' },
    ...places.map((place) => {
      const { x, y } = project(place);
      const dot = svg('circle', { cx: x.toFixed(0), cy: y.toFixed(0), r: '8' });
      dot.style.setProperty('--late', `${lateness(place)}%`);
      return dot;
    }),
    ...CITIES.map((city) => {
      const { x, y } = project(city);
      const label = svg('text', { x: x.toFixed(0), y: y.toFixed(0) });
      label.textContent = city.name;
      return label;
    }),
    marker,
  );
  element.addEventListener('click', (event) => {
    const box = element.getBoundingClientRect();
    onPick(
      unproject({
        x: ((event.clientX - box.left) / box.width) * SIZE.width,
        y: ((event.clientY - box.top) / box.height) * SIZE.height,
      }),
    );
  });
  return {
    element,
    mark(place) {
      marker.style.display = place ? '' : 'none';
      if (!place) return;
      const { x, y } = project(place);
      marker.setAttribute('cx', x.toFixed(0));
      marker.setAttribute('cy', y.toFixed(0));
    },
  };
}

/** 0 für sehr frühe, 100 für sehr späte Orte. */
function lateness({ starts }: Place): number {
  const shift = (starts[APPLE_BLOSSOM] ?? 0) - (GERMANY.starts[APPLE_BLOSSOM] ?? 0);
  return Math.min(100, Math.max(0, Math.round(50 + (shift / FULL_COLOR_DAYS) * 50)));
}

function project({ lat, lon }: Position): { x: number; y: number } {
  return { x: (lon - WEST) * LON_SCALE * UNITS_PER_DEGREE, y: (NORTH - lat) * UNITS_PER_DEGREE };
}

function unproject({ x, y }: { x: number; y: number }): Position {
  return { lat: NORTH - y / UNITS_PER_DEGREE, lon: WEST + x / UNITS_PER_DEGREE / LON_SCALE };
}
