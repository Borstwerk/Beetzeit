import { Group, MathUtils, MeshStandardMaterial } from 'three';
import { dayOf } from '../../domain/calendar';
import type { Bed, DayOfYear } from '../../domain/types';
import { soilLevel } from '../layout';
import type { Cover } from './cover';
import { bar, halfSize, panes, type Point } from './parts';

/** Hinten höher als vorn, damit die Sonne hineinscheint und Regen abläuft. */
const BACK = 0.3;
const FRONT = 0.16;
/** Der Kasten steht auf dem Rand des Beets. */
const RIM = 0.04;
const BOARD = 0.03;
const LID_WIDTH = 1;
const LID_BAR = 0.035;
const OPEN_ANGLE = 62;
/** Zwischen diesen Tagen sind die Nächte warm genug für einen offenen Deckel. */
const WARM_NIGHTS = { from: dayOf(15, 5), to: dayOf(15, 10) } as const;

/** Holzkasten mit gläsernen Deckeln, die hinten aufklappen. */
export class ColdFrame implements Cover {
  readonly object = new Group();
  private readonly lids = new Group();

  constructor(bed: Bed) {
    const { x, z } = halfSize(bed);
    const bottom = soilLevel(bed) + RIM;
    const wood = new MeshStandardMaterial({ color: '#8f6a45', roughness: 0.9 });
    const [outerX, outerZ] = [x + BOARD / 2, z + BOARD / 2];
    this.object.position.y = bottom;
    // Aufeinandergelegte Leisten ergeben die Wände, die seitlichen schräg abgeschnitten.
    for (let height = BOARD / 2; height < BACK; height += BOARD) {
      const isAboveFront = height > FRONT;
      const front = isAboveFront ? MathUtils.mapLinear(height, FRONT, BACK, outerZ, -outerZ) : outerZ;
      this.object.add(
        bar([-outerX, height, -outerZ], [outerX, height, -outerZ], BOARD, wood),
        ...[-outerX, outerX].map((side) => bar([side, height, -outerZ], [side, height, front], BOARD, wood)),
        ...(isAboveFront ? [] : [bar([-outerX, height, outerZ], [outerX, height, outerZ], BOARD, wood)]),
      );
    }
    this.lids.position.set(0, BACK, -outerZ);
    this.lids.add(...createLids(2 * outerX, Math.hypot(2 * outerZ, BACK - FRONT), wood));
    this.object.add(this.lids);
    this.closedAngle = Math.atan2(BACK - FRONT, 2 * outerZ);
  }

  private readonly closedAngle: number;

  readonly update = (day: DayOfYear, tallest: number): void => {
    const isWarm = day >= WARM_NIGHTS.from && day <= WARM_NIGHTS.to;
    this.lids.rotation.x = isWarm || tallest > FRONT ? -MathUtils.degToRad(OPEN_ANGLE) : this.closedAngle;
  };
}

/** Rahmen mit Glas, nebeneinander über die ganze Breite. Die Aufhängung liegt bei z = 0. */
function createLids(width: number, depth: number, wood: MeshStandardMaterial): Group[] {
  const count = Math.max(1, Math.round(width / LID_WIDTH));
  return Array.from({ length: count }, (_, i) => {
    const [left, right] = [i, i + 1].map((edge) => -width / 2 + (width * edge) / count) as [number, number];
    const corners: readonly Point[] = [
      [left, 0, 0],
      [right, 0, 0],
      [right, 0, depth],
      [left, 0, depth],
    ];
    const lid = new Group();
    corners.forEach((corner, index) => {
      lid.add(bar(corner, corners[(index + 1) % corners.length] ?? corner, LID_BAR, wood));
    });
    lid.add(panes([corners], 0.22));
    return lid;
  });
}
