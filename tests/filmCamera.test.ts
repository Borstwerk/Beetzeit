import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { filmPose } from '../src/scene/filmCamera';
import { FIELD_OF_VIEW } from '../src/scene/framing';
import { PLOT_THICKNESS, plotSize } from '../src/scene/gardenPlot';
import type { Subject } from '../src/scene/shots';

const BED: Subject = { beds: { width: 2, depth: 1 }, soilLevel: 0.38, plantHeight: 2.2 };
const OPENING = new Vector3(-0.6, 0.38, 0.3);
const STEPS = Array.from({ length: 101 }, (_, step) => step / 100);

/** Wo ein Punkt im Bild liegt. Zwischen -1 und 1 ist er zu sehen. */
function seenAt(point: Vector3, progress: number, aspect: number): Vector3 {
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, aspect, 0.01, 120);
  const { position, target } = filmPose(progress, BED, OPENING, aspect);
  camera.position.copy(position);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  return point.clone().project(camera);
}

describe('Kamera im Film', () => {
  it('beginnt nah an der ersten Pflanze und über der Erde', () => {
    const { position } = filmPose(0, BED, OPENING, 1.6);
    expect(position.distanceTo(OPENING)).toBeLessThan(1);
    expect(Math.abs(position.x)).toBeLessThan(BED.beds.width / 2);
  });

  it('zeigt am Ende das ganze Beet, am Bildschirm und am Handy', () => {
    for (const aspect of [1.6, 0.6]) {
      for (const [x, y, z] of [
        [-1, 0, 0.5],
        [1, 0, 0.5],
        [-1, 2.5, -0.5],
        [1, 2.5, 0.5],
      ] as const) {
        const seen = seenAt(new Vector3(x, y, z), 1, aspect);
        expect(Math.max(Math.abs(seen.x), Math.abs(seen.y))).toBeLessThan(1);
      }
    }
  });

  it('schneidet das Stück Garten nach dem Aufziehen nirgends ab', () => {
    const plot = plotSize(BED.beds);
    for (const aspect of [1.6, 0.6]) {
      for (const progress of STEPS.filter((step) => step >= 0.36)) {
        for (const side of [-1, 1]) {
          const corner = new Vector3((side * plot.width) / 2, -PLOT_THICKNESS, plot.depth / 2);
          const seen = seenAt(corner, progress, aspect);
          expect(Math.max(Math.abs(seen.x), Math.abs(seen.y))).toBeLessThan(1);
        }
      }
    }
  });

  it('fährt ruhig und nie unter die Erde', () => {
    const poses = STEPS.map((progress) => filmPose(progress, BED, OPENING, 1.6));
    for (const [index, { position, target }] of poses.entries()) {
      expect(position.y).toBeGreaterThan(target.y);
      const previous = poses[index - 1];
      if (previous) expect(position.distanceTo(previous.position)).toBeLessThan(0.6);
    }
  });
});
