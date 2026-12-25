import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three';
import { bedOutline } from '../domain/bedOutline';
import type { Bed } from '../domain/types';
import type { Arrangement } from './arrangement';
import { disposeTree } from './dispose';
import { GREEN_SIGN, YELLOW_SIGN, enamelSign } from './enamelSign';
import { CELL, noise, soilLevel } from './layout';

/** So hoch liegen die Dielen über der Wiese. */
export const DECK_HEIGHT = 0.04;
/** So weit reicht das Holz über die Töpfe hinaus. */
export const DECK_MARGIN = 0.34;
const BOARD = 0.14;
const BOARD_GAP = 0.008;
const SIGN_HEIGHT = 0.12;
/** Das Schild hängt knapp vor dem Wulst am oberen Rand. */
const RIM_THICKNESS = 0.05;
/** Etwas breiter als sein Topf darf ein Schild sein, ohne das nächste zu berühren. */
const SIGN_OVERHANG = 0.18;

/** Holzboden unter den Töpfen. Bei mehreren hängt an jedem ein Schild mit seinem Namen. */
export class Terrace {
  readonly group = new Group();
  private readonly signs = new Group();

  constructor(private readonly arrangement: Arrangement) {
    this.group.add(createDeck(arrangement), this.signs);
  }

  /** Das Schild des gewählten Topfs leuchtet gelb. */
  highlight(bedId: string): void {
    disposeTree(this.signs);
    this.signs.clear();
    const { places } = this.arrangement;
    if (places.length < 2) return;
    for (const { bed, x, z } of places) {
      const colors = bed.id === bedId ? YELLOW_SIGN : GREEN_SIGN;
      const sign = enamelSign(bed.name, SIGN_HEIGHT, colors, bed.cols * CELL + SIGN_OVERHANG);
      // Oben am Rand, damit die vordere Reihe es nicht verdeckt.
      const y = DECK_HEIGHT + Math.max(soilLevel(bed) - SIGN_HEIGHT / 2, SIGN_HEIGHT / 2);
      sign.position.set(x, y, z + frontOf(bed) + RIM_THICKNESS);
      this.signs.add(sign);
    }
  }

  dispose(): void {
    disposeTree(this.group);
  }
}

/** Wie weit der Rand nach vorn reicht. Rundes ragt etwas über sein Raster hinaus. */
function frontOf(bed: Bed): number {
  const front = Math.max(...bedOutline(bed).flatMap((loop) => loop.map(({ y }) => y)));
  return (front - bed.rows / 2) * CELL;
}

function createDeck({ width, depth }: Arrangement): InstancedMesh {
  const count = Math.ceil((depth + 2 * DECK_MARGIN) / BOARD);
  const deck = new InstancedMesh(
    new BoxGeometry(width + 2 * DECK_MARGIN, DECK_HEIGHT, BOARD - BOARD_GAP),
    new MeshStandardMaterial({ roughness: 0.9 }),
    count,
  );
  for (let i = 0; i < count; i++) {
    const z = (i + 0.5 - count / 2) * BOARD;
    deck.setMatrixAt(i, new Matrix4().makeTranslation(0, DECK_HEIGHT / 2, z));
    deck.setColorAt(i, new Color('#a8937a').multiplyScalar(0.86 + noise(i + 0.2) * 0.24));
  }
  deck.receiveShadow = true;
  return deck;
}
