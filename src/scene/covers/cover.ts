import type { Object3D } from 'three';
import type { Bed, DayOfYear } from '../../domain/types';
import { ColdFrame } from './coldFrame';
import { FleeceTunnel } from './fleeceTunnel';
import { Greenhouse, houseHeight } from './greenhouse';

/** Der Schutz über einem Beet. Steht im selben Koordinatensystem wie das Beet, Höhe 0 ist der Rasen. */
export interface Cover {
  readonly object: Object3D;
  /** `tallest` ist die Höhe der größten Pflanze über der Erde, in Metern. */
  readonly update: (day: DayOfYear, tallest: number) => void;
}

export function createCover(bed: Bed): Cover | undefined {
  switch (bed.cover) {
    case 'fleece':
      return new FleeceTunnel(bed);
    case 'coldFrame':
      return new ColdFrame(bed);
    case 'greenhouse':
      return new Greenhouse(bed);
    case undefined:
      return undefined;
  }
}

/** So hoch ragt der Schutz das ganze Jahr über den Rasen, damit die Kamera ihn nicht abschneidet. */
export function coverHeight(bed: Bed): number {
  return bed.cover === 'greenhouse' ? houseHeight(bed) : 0;
}
