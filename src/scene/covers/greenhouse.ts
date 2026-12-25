import { Group, MeshStandardMaterial } from 'three';
import type { Bed } from '../../domain/types';
import type { Cover } from './cover';
import { bar, halfSize, panes, type Point } from './parts';

/** So viel Platz bleibt rings um das Beet. */
const MARGIN = 0.18;
/** Hoch genug für Tomaten an ihren Stäben. */
const EAVES = 1.95;
/** Steigung des Dachs. */
const PITCH = 0.55;
const BAR = 0.03;
const BAR_DISTANCE = 0.7;
const GLASS = 0.1;

export function houseHeight(bed: Bed): number {
  const { x, z } = halfSize(bed);
  return EAVES + (Math.min(x, z) + MARGIN) * PITCH;
}

/** Glashaus mit Satteldach. Der First läuft über die lange Seite. */
export class Greenhouse implements Cover {
  readonly object = new Group();

  constructor(bed: Bed) {
    const size = halfSize(bed);
    const isWide = size.x >= size.z;
    const long = Math.max(size.x, size.z) + MARGIN;
    const short = Math.min(size.x, size.z) + MARGIN;
    const top = houseHeight(bed);
    const frame = new MeshStandardMaterial({ color: '#dfe6df', roughness: 0.5 });
    /** `along` zählt entlang des Firsts, `across` quer dazu. */
    const at = (along: number, height: number, across: number): Point =>
      isWide ? [along, height, across] : [across, height, along];

    const count = Math.max(1, Math.round((2 * long) / BAR_DISTANCE));
    for (let i = 0; i <= count; i++) {
      const along = -long + (2 * long * i) / count;
      for (const side of [-short, short]) {
        this.object.add(
          bar(at(along, 0, side), at(along, EAVES, side), BAR, frame),
          bar(at(along, EAVES, side), at(along, top, 0), BAR, frame),
        );
      }
    }
    for (const [height, across] of [
      [EAVES, -short],
      [EAVES, short],
      [top, 0],
    ] as const) {
      this.object.add(bar(at(-long, height, across), at(long, height, across), BAR, frame));
    }
    for (const end of [-long, long]) {
      this.object.add(bar(at(end, EAVES, -short), at(end, EAVES, short), BAR, frame));
    }
    this.object.add(
      panes(
        [
          ...[-short, short].flatMap((side) => [
            [at(-long, 0, side), at(long, 0, side), at(long, EAVES, side), at(-long, EAVES, side)],
            [at(-long, EAVES, side), at(long, EAVES, side), at(long, top, 0), at(-long, top, 0)],
          ]),
          ...[-long, long].flatMap((end) => [
            [at(end, 0, -short), at(end, 0, short), at(end, EAVES, short), at(end, EAVES, -short)],
            [at(end, EAVES, -short), at(end, EAVES, short), at(end, top, 0)],
          ]),
        ],
        GLASS,
      ),
    );
  }

  /** Ein Gewächshaus steht das ganze Jahr. */
  readonly update = (): void => undefined;
}
