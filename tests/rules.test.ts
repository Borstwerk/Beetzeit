import { describe, expect, it } from 'vitest';
import { touches, overlaps } from '../src/domain/area';
import { neighboursOf } from '../src/domain/neighbours';
import { findRelation } from '../src/domain/relations';
import { rotationIssues } from '../src/domain/rotation';
import { aPlanting, on, summerOf } from './builders';

describe('Flächen', () => {
  const field = { x: 0, y: 0, w: 2, h: 2 };

  it('unterscheidet Überlappung und Nachbarschaft', () => {
    expect(overlaps(field, { x: 1, y: 1, w: 2, h: 2 })).toBe(true);
    expect(overlaps(field, { x: 2, y: 0, w: 1, h: 1 })).toBe(false);
    expect(touches(field, { x: 2, y: 0, w: 1, h: 1 })).toBe(true);
    expect(touches(field, { x: 4, y: 0, w: 1, h: 1 })).toBe(false);
  });
});

describe('Nachbarschaft', () => {
  const tomato = aPlanting({ plantId: 'tomate' });

  it('zählt nur Pflanzen, die gleichzeitig daneben stehen', () => {
    const beside = { x: 2, y: 0, w: 1, h: 1 };
    const basil = aPlanting({ plantId: 'basilikum', area: beside });
    const tooEarly = aPlanting({ plantId: 'basilikum', area: beside, from: on(1, 3), to: on(10, 4) });
    const tooFar = aPlanting({ plantId: 'basilikum', area: { x: 6, y: 0, w: 1, h: 1 } });
    const otherBed = aPlanting({ plantId: 'basilikum', area: beside, bedId: 'other' });

    const neighbours = neighboursOf(tomato, [tomato, basil, tooEarly, tooFar, otherBed]);

    expect(neighbours.map((n) => n.planting)).toEqual([basil]);
    expect(neighbours[0]?.relation.kind).toBe('good');
  });

  it('überträgt Erfahrungen auf nah verwandte Pflanzen', () => {
    expect(findRelation('cocktailtomate', 'kartoffel')?.kind).toBe('bad');
    expect(findRelation('rotkohl', 'zwiebel')).toEqual(findRelation('weisskohl', 'schalotte'));
  });

  it('warnt innerhalb der Familie auch ohne eigenen Eintrag', () => {
    expect(findRelation('aubergine', 'chili')?.kind).toBe('sameFamily');
    expect(findRelation('aubergine', 'spinat')).toBeUndefined();
  });
});

describe('Fruchtfolge', () => {
  it('nennt das Jahr, ab dem die Stelle wieder frei ist', () => {
    const potato = aPlanting({ plantId: 'kartoffel', ...summerOf(2025) });
    const [issue] = rotationIssues(aPlanting(), [potato]);
    expect(issue?.freeFrom).toBe(2030);
    expect(issue?.earlier).toBe(potato);
  });

  it('achtet auf die Stelle, nicht auf das ganze Beet', () => {
    const elsewhere = aPlanting({
      plantId: 'kartoffel',
      ...summerOf(2026),
      area: { x: 4, y: 0, w: 2, h: 2 },
    });
    expect(rotationIssues(aPlanting(), [elsewhere])).toEqual([]);
  });

  it('zählt bei Pflanzen über den Winter das Jahr, in dem sie weichen', () => {
    const garlic = aPlanting({ plantId: 'knoblauch', from: on(1, 10, 2025), to: on(1, 7, 2026) });
    const [issue] = rotationIssues(aPlanting({ plantId: 'zwiebel' }), [garlic]);
    expect(issue?.freeFrom).toBe(2031);
  });

  it('lässt Dauerkulturen an ihrem Platz', () => {
    const strawberry = aPlanting({ plantId: 'erdbeere', ...summerOf(2026) });
    expect(rotationIssues(aPlanting({ plantId: 'erdbeere' }), [strawberry])).toEqual([]);
  });
});
