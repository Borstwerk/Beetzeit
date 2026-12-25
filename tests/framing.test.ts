import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import { FIELD_OF_VIEW, frame, type Shot } from '../src/scene/framing';
import { gardenShot, soilShot, type Subject } from '../src/scene/shots';

const SUBJECTS: Record<string, Subject> = {
  'ein kleiner Topf': { beds: { width: 0.25, depth: 0.25 }, soilLevel: 0.2, plantHeight: 0.3 },
  'ein übliches Hochbeet': { beds: { width: 2, depth: 1.25 }, soilLevel: 0.38, plantHeight: 2.4 },
  'ein großes Rundbeet': { beds: { width: 2.5, depth: 2.5 }, soilLevel: 0.38, plantHeight: 1.6 },
  'ein langes Beet': { beds: { width: 6, depth: 1 }, soilLevel: 0.05, plantHeight: 2.2 },
};
const SCREENS: Record<string, number> = { 'am Handy hochkant': 0.8, 'am Bildschirm': 1.6 };

/** Größter Abstand einer Ecke von der Bildmitte. 1 ist der Bildrand. */
function reach(shot: Shot, aspect: number): number {
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, aspect, 0.1, 120);
  const { position, target } = frame(shot, aspect);
  camera.position.copy(position);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  const seen = shot.corners.map((corner) => corner.clone().project(camera));
  return Math.max(...seen.flatMap(({ x, y }) => [Math.abs(x), Math.abs(y)]));
}

describe('Bildausschnitt', () => {
  for (const [name, subject] of Object.entries(SUBJECTS)) {
    for (const [screen, aspect] of Object.entries(SCREENS)) {
      it(`zeigt ${name} ${screen} ganz und trotzdem groß`, () => {
        for (const shot of [gardenShot(subject), soilShot(subject, 2.4)]) {
          expect(reach(shot, aspect)).toBeLessThan(1);
          expect(reach(shot, aspect)).toBeGreaterThan(0.85);
        }
      });
    }
  }
});
