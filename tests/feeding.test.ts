import { describe, expect, it } from 'vitest';
import { OPEN_END } from '../src/domain/calendar';
import { careIn } from '../src/domain/care';
import { PLANTS, SOURCES } from '../src/domain/catalog';
import { nutrientSourcesOf } from '../src/domain/catalog/nutrientSources';
import { firstDressing, secondFeeding } from '../src/domain/feeding';
import { guideFor } from '../src/domain/guide';
import { overdueEvents, withDone } from '../src/domain/progress';
import { GERMANY } from '../src/domain/region';
import { shoppingList } from '../src/domain/shopping';
import type { Bed, Planting } from '../src/domain/types';
import { BED, aGarden, aPlanting, on } from './builders';

const GROUND = { kind: 'ground' } as const;
const POT = { kind: 'pot' } as const;
/** Ein Quadratmeter. */
const SQUARE = { x: 0, y: 0, w: 4, h: 4 };
const demandOf = (id: string) => PLANTS.find((plant) => plant.id === id)?.demand;

describe('Hunger der Pflanzen', () => {
  it.each([
    ['high', ['tomate', 'chinakohl', 'sellerie', 'lauch', 'brokkoli', 'weisskohl', 'rosenkohl']],
    ['medium', ['eisbergsalat', 'moehre', 'endivie', 'rettich', 'spinat', 'rote_bete', 'gurke']],
    ['low', ['feldsalat', 'radieschen', 'kopfsalat', 'erbse', 'buschbohne', 'zwiebel']],
  ])('%s: wie im Merkblatt 2202', (demand, ids) => {
    expect(ids.map(demandOf)).toEqual(ids.map(() => demand));
    expect(ids.filter((id) => !nutrientSourcesOf(id).includes('lwg-2202'))).toEqual([]);
  });

  it('nennt nur bekannte Quellen und Pflanzen mit Beleg gibt es genug', () => {
    const sources = PLANTS.map(({ id }) => nutrientSourcesOf(id));
    for (const source of sources.flat()) expect(SOURCES).toHaveProperty([source]);
    expect(sources.filter(({ length }) => length > 0).length).toBeGreaterThan(50);
  });
});

describe('Erster Dünger', () => {
  const dressing = (plantId: string, month: number) =>
    firstDressing(aPlanting({ plantId, area: SQUARE, from: on(10, month) }), GROUND);

  it('richtet sich nach dem Hunger und bleibt unter den Obergrenzen', () => {
    expect(dressing('tomate', 5)).toEqual({ compost: 3, horn: 75 });
    expect(dressing('moehre', 4)).toEqual({ compost: 3, horn: 100 });
    expect(dressing('kopfsalat', 4)).toEqual({ compost: 3, horn: 50 });
  });

  it('lässt im Herbst weg, was der Regen auswaschen würde', () => {
    expect(dressing('spinat', 8)).toEqual({ compost: 0, horn: 100 });
    expect(dressing('feldsalat', 8)).toEqual({ compost: 0, horn: 0 });
    expect(dressing('spinat', 9)).toEqual({ compost: 0, horn: 0 });
  });

  it('gibt Kräutern nur Kompost und Blumen, Mehrjährigem und Töpfen nichts', () => {
    expect(dressing('basilikum', 5)).toEqual({ compost: 3, horn: 0 });
    for (const plantId of ['tagetes', 'phacelia', 'himbeere'])
      expect(dressing(plantId, 4)).toEqual({ compost: 0, horn: 0 });
    expect(firstDressing(aPlanting(), POT)).toEqual({ compost: 0, horn: 0 });
  });

  it('steht mit der Menge für die ganze Fläche in der Anleitung', () => {
    const task = { kind: 'plantOut', plantings: [aPlanting({ area: SQUARE })] } as const;
    const text = (bed: Pick<Bed, 'kind'>) => guideFor(task, bed).steps.join(' ');
    expect(text(GROUND)).toContain('3 Liter Kompost und höchstens 80 g Hornmehl (2 Hände voll)');
    expect(text(GROUND)).not.toContain('Hochbeet');
    expect(text({ kind: 'raised' })).toContain('erst in diesem Jahr gefüllt');
    expect(text(POT)).not.toContain('Hornmehl');
  });
});

describe('Zweiter Dünger', () => {
  const tomato = aPlanting({ area: SQUARE });
  const kinds = (planting: Planting) => careIn(planting, 2027, GERMANY).map(({ kind }) => kind);

  it('kommt etwa vier Wochen nach dem Pflanzen, nur für Hungriges', () => {
    expect(secondFeeding(tomato)).toEqual({ day: on(11, 6), until: on(2, 7) });
    expect(kinds(tomato)).toEqual(['feed']);
    expect(kinds(aPlanting({ plantId: 'moehre' }))).toEqual([]);
    expect(kinds(aPlanting({ plantId: 'erdbeere', from: on(1, 8), to: OPEN_END }))).toEqual([]);
  });

  it('entfällt nach Ende August', () => {
    const cabbage = (from: number) => aPlanting({ plantId: 'chinakohl', from, to: on(30, 11) });
    const late = secondFeeding(cabbage(on(20, 6)));
    expect(late?.until).toBeLessThanOrEqual(on(31, 8));
    expect(secondFeeding(cabbage(on(10, 8)))).toBeUndefined();
  });

  it('bleibt verpasst noch drei Wochen stehen', () => {
    const planted = withDone(tomato, { kind: 'plantOut', day: tomato.from }, true);
    const open = (day: number) => overdueEvents([planted], day, day, GERMANY).map(({ kind }) => kind);
    expect(open(on(20, 6))).toEqual(['feed']);
    expect(open(on(5, 7))).toEqual([]);
  });

  it('kommt im Topf aus der Flasche', () => {
    const task = { kind: 'feed', plantings: [tomato] } as const;
    expect(guideFor(task, GROUND).needs).toEqual(['Hornmehl aus dem Gartenmarkt']);
    expect(guideFor(task, POT).needs[0]).toBe('flüssiger Gemüsedünger');
    expect(guideFor(task, POT).steps.join(' ')).toContain('alle zwei bis drei Wochen');
  });
});

describe('Dünger auf der Einkaufsliste', () => {
  const pot: Bed = { id: 'pot', name: 'Eimer', kind: 'pot', cols: 2, rows: 2 };
  const fertilisers = (plantings: readonly Planting[], today = on(1, 1)) =>
    shoppingList([BED, pot], 2027, {
      garden: { ...aGarden(...plantings), beds: [BED, pot] },
      today,
      region: GERMANY,
    })
      .filter(({ kind }) => kind === 'fertiliser')
      .map(({ what, amount }) => `${what}: ${amount}`);

  it('rechnet beide Gaben zusammen', () => {
    expect(fertilisers([aPlanting({ area: SQUARE })])).toEqual([
      'Reifer Kompost: etwa 3 Liter',
      'Hornmehl: höchstens 150 g',
    ]);
  });

  it('zählt Kompost für dieselbe Stelle nur einmal', () => {
    const radish = aPlanting({ plantId: 'radieschen', area: SQUARE, from: on(20, 3), to: on(10, 5) });
    expect(fertilisers([radish, aPlanting({ area: SQUARE })])[0]).toBe('Reifer Kompost: etwa 3 Liter');
  });

  it('nennt nur, was noch fehlt', () => {
    const planted = withDone(aPlanting({ area: SQUARE }), { kind: 'plantOut', day: on(17, 5) }, true);
    expect(fertilisers([planted], on(1, 6))).toEqual(['Hornmehl: höchstens 100 g']);
    expect(fertilisers([withDone(planted, { kind: 'feed', day: on(11, 6) }, true)], on(1, 6))).toEqual([]);
  });

  it('nimmt für Töpfe flüssigen Dünger', () => {
    expect(fertilisers([aPlanting({ bedId: 'pot' })])).toEqual([
      'Flüssiger Gemüsedünger: eine Flasche für Tomate',
    ]);
  });
});
