import { describe, expect, it } from 'vitest';
import { OPEN_END } from '../src/domain/calendar';
import {
  addBed,
  plantCount,
  plantingProblem,
  removeBed,
  resizeProblem,
  resizedPlanting,
} from '../src/domain/garden';
import { plantById } from '../src/domain/catalog';
import { BED, aGarden, aPlanting, on } from './builders';

describe('Pflanzung prüfen', () => {
  const tomato = aPlanting();

  it('erlaubt dieselbe Stelle nacheinander, aber nicht gleichzeitig', () => {
    const garden = aGarden(tomato);
    const spinach = { plantId: 'spinat', area: tomato.area };
    const after = aPlanting({ ...spinach, from: tomato.to + 1, to: tomato.to + 40 });
    const during = aPlanting({ ...spinach, from: tomato.to, to: tomato.to + 40 });
    expect(plantingProblem(garden, after)).toBeUndefined();
    expect(plantingProblem(garden, during)).toBe('Dort steht Tomate vom 17. Mai bis 10. Oktober.');
  });

  it('vergleicht eine geänderte Pflanzung nicht mit sich selbst', () => {
    expect(plantingProblem(aGarden(tomato), { ...tomato, to: tomato.to + 5 })).toBeUndefined();
  });

  it.each([
    ['außerhalb des Beets', { area: { x: 7, y: 0, w: 2, h: 2 } }, 'passt dort nicht'],
    ['zu klein', { area: { x: 0, y: 0, w: 1, h: 2 } }, 'mindestens 50 × 50 cm'],
    ['Ende vor Anfang', { to: on(1, 5) }, 'Ende liegt vor dem Anfang'],
  ])('weist ab: %s', (_, change, message) => {
    expect(plantingProblem(aGarden(), aPlanting(change))).toContain(message);
  });

  it('nennt Dauerkulturen ohne Enddatum', () => {
    const chives = aPlanting({ plantId: 'schnittlauch', to: OPEN_END });
    expect(plantingProblem(aGarden(chives), tomato)).toBe('Dort steht dauerhaft Schnittlauch.');
  });
});

describe('Pflanzung vergrößern', () => {
  it('weicht nach Westen aus, wenn im Osten kein Platz ist', () => {
    const atEdge = aPlanting({ plantId: 'spinat', area: { x: 7, y: 0, w: 1, h: 1 } });
    expect(resizedPlanting(aGarden(atEdge), atEdge, 'w', 1)?.area).toEqual({ x: 6, y: 0, w: 2, h: 1 });
  });

  it('wächst in ganzen Pflanzen und wird nie kleiner als eine', () => {
    const tomato = aPlanting();
    expect(resizedPlanting(aGarden(tomato), tomato, 'w', 1)?.area.w).toBe(4);
    expect(resizedPlanting(aGarden(tomato), tomato, 'w', -1)).toBeUndefined();
  });

  it('zählt die Pflanzen auf der Fläche', () => {
    expect(plantCount(plantById('tomate'), { x: 0, y: 0, w: 4, h: 2 })).toBe(2);
    expect(plantCount(plantById('moehre'), { x: 0, y: 0, w: 2, h: 1 })).toBe(18);
    expect(plantCount(plantById('kartoffel'), { x: 0, y: 0, w: 1, h: 1 })).toBe(1);
  });
});

describe('Beete', () => {
  it('lassen sich nicht kleiner machen, als Pflanzen darin stehen', () => {
    const garden = aGarden(aPlanting({ area: { x: 6, y: 0, w: 2, h: 2 } }));
    expect(resizeProblem(garden, { ...BED, cols: 7 })).toContain('Tomate (2027) läge außerhalb');
    expect(resizeProblem(garden, { ...BED, cols: 10 })).toBeUndefined();
  });

  it('nehmen beim Löschen nur ihre eigenen Pflanzungen mit', () => {
    const other = { ...BED, id: 'other' };
    const kept = aPlanting({ bedId: 'other' });
    const garden = addBed(aGarden(aPlanting(), kept), other);
    expect(removeBed(garden, BED.id)).toEqual({ beds: [other], plantings: [kept] });
  });
});
