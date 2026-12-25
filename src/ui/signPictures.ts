import type { SignId } from '../domain/catalog/troubles';
import { svg } from './dom';

type Shape = readonly [tag: 'path' | 'circle' | 'ellipse', attributes: Readonly<Record<string, string>>];

const GREEN = '#5f9e4a';
const PALE = '#e3c545';
const BROWN = '#8a5a2b';
const BACKGROUND = '#ffffff';

const LEAF = 'M32 59C11 47 10 23 32 5c22 18 21 42 0 54Z';
const VEINS = 'M32 57V14M32 46 20 36M32 46l12-10M32 33l-10-9M32 33l10-9';

const path = (d: string, fill: string): Shape => ['path', { d, fill }];
const line = (d: string, stroke: string, width = 2.5): Shape => [
  'path',
  { d, fill: 'none', stroke, 'stroke-width': String(width), 'stroke-linecap': 'round' },
];
const dots = (fill: string, ...places: readonly (readonly [x: number, y: number, r: number])[]): Shape[] =>
  places.map(([x, y, r]) => ['circle', { cx: String(x), cy: String(y), r: String(r), fill }]);
const leaf = (fill = GREEN, veins = '#3f7a34'): Shape[] => [path(LEAF, fill), line(VEINS, veins, 1.8)];

const PICTURES: Readonly<Record<SignId, readonly Shape[]>> = {
  yellow: leaf(PALE, GREEN),
  holes: [...leaf(), ...dots(BACKGROUND, [23, 28, 5], [42, 38, 6], [27, 45, 3.5], [40, 22, 3])],
  coating: [
    ...leaf(),
    ...dots('#f4f4ee', [24, 30, 6], [30, 25, 5], [41, 40, 6], [36, 45, 4.5], [40, 24, 3.5]),
  ],
  spots: [...leaf(), ...dots(BROWN, [22, 34, 4.5], [40, 28, 5.5], [38, 45, 4], [29, 20, 3])],
  limp: [
    line('M32 60V26', GREEN, 4),
    path('M32 28C20 14 8 24 9 46c9-2 20-6 23-18Z', GREEN),
    path('M32 28c12-14 24-4 23 18-9-2-20-6-23-18Z', '#4f8a3d'),
  ],
  insects: [
    ...leaf(),
    ...dots(
      '#23331f',
      [30, 14, 2.6],
      [35, 18, 2.6],
      [29, 21, 2.6],
      [35, 25, 2.6],
      [30, 29, 2.6],
      [25, 25, 2.6],
    ),
  ],
  fruit: [
    ...dots('#d2452f', [32, 35, 23]),
    path('M32 14c-6-6-12-4-14-1 5 1 9 3 14 5 5-2 9-4 14-5-2-3-8-5-14 1Z', GREEN),
    ['ellipse', { cx: '32', cy: '51', rx: '12', ry: '6', fill: '#4a2c1c' }],
  ],
  tall: [
    line('M32 60V14', GREEN, 4),
    path('M32 58C18 58 9 52 7 42c12-1 22 5 25 16Z', GREEN),
    path('M32 58c14 0 23-6 25-16-12-1-22 5-25 16Z', '#4f8a3d'),
    ...dots(PALE, [32, 9, 5], [24, 16, 4], [40, 16, 4]),
  ],
  stunted: [
    line('M8 54h48', BROWN, 4),
    line('M32 53V41', GREEN, 3),
    path('M32 43c-3-8-10-9-14-7 1 5 7 9 14 7Z', GREEN),
    path('M32 43c3-8 10-9 14-7-1 5-7 9-14 7Z', '#4f8a3d'),
  ],
  tunnels: [
    path('M20 20h24c1 16-5 32-12 40-7-8-13-24-12-40Z', '#e8862e'),
    line('M32 19V5M27 19 22 8M37 19l5-11', GREEN, 3.5),
    line('M25 28c7 1 3 6 9 7s0 7 1 9', '#6b3a16', 3),
  ],
};

/** Kleine Zeichnung zum Vergleichen mit der eigenen Pflanze. */
export function signPicture(id: SignId): SVGSVGElement {
  return svg(
    'svg',
    { viewBox: '0 0 64 64', class: 'sign-picture', 'aria-hidden': 'true' },
    ...PICTURES[id].map(([tag, attributes]) => svg(tag, attributes)),
  );
}
