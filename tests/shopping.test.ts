import { describe, expect, it } from 'vitest';
import { PLANTS } from '../src/domain/catalog';
import { GERMANY } from '../src/domain/region';
import { shoppingList, type ShoppingItem } from '../src/domain/shopping';
import type { Bed, GardenDay, Planting } from '../src/domain/types';
import { BED, aPlanting, on } from './builders';

const POT: Bed = { id: 'pot', name: 'Tomateneimer', kind: 'pot', cols: 2, rows: 2, depthCm: 30 };

function shopping(plantings: readonly Planting[], today: GardenDay = on(1, 1), beds: readonly Bed[] = [BED]) {
  return shoppingList(beds, 2027, { garden: { beds, plantings }, today, region: GERMANY });
}

function plantsIn(items: readonly ShoppingItem[]): ShoppingItem[] {
  return items.filter(({ kind }) => kind !== 'support' && kind !== 'soil');
}

describe('Einkaufsliste', () => {
  it('zählt junge Pflanzen zusammen, die in derselben Woche in die Erde kommen', () => {
    const items = shopping([
      aPlanting({ from: on(17, 5) }),
      aPlanting({ from: on(20, 5), area: { x: 2, y: 0, w: 4, h: 2 } }),
    ]);
    expect(plantsIn(items)).toMatchObject([
      { kind: 'seedling', what: 'Tomate', amount: '3 junge Pflanzen', day: on(17, 5) },
    ]);
  });

  it('kauft junge Pflanzen für später noch einmal frisch, Samen aber nur einmal', () => {
    const twice = (plantId: string) =>
      plantsIn(
        shopping([
          aPlanting({ plantId, from: on(10, 4), to: on(30, 5) }),
          aPlanting({ plantId, from: on(1, 6), to: on(20, 8) }),
        ]),
      ).map(({ day }) => day);
    expect(twice('kopfsalat')).toEqual([on(10, 4), on(1, 6)]);
    expect(twice('radieschen')).toEqual([on(10, 4)]);
  });

  it('lässt weg, was schon in der Erde ist, zu spät kommt oder in ein anderes Jahr gehört', () => {
    const planted = aPlanting({ done: [{ kind: 'plantOut', year: 2027 }] });
    const nextYear = aPlanting({ from: on(17, 5, 2028), to: on(10, 10, 2028) });
    expect(shopping([planted, nextYear])).toEqual([]);
    expect(shopping([aPlanting()], on(15, 8))).toEqual([]);
  });

  it('nennt bei Verpasstem den nächsten Tag, an dem es noch geht', () => {
    expect(plantsIn(shopping([aPlanting()], on(10, 6)))).toMatchObject([{ day: on(10, 6) }]);
  });

  it('nennt einen Stab je Pflanze und fasst gleiche Stäbe zusammen', () => {
    const items = shopping([
      aPlanting({ area: { x: 0, y: 0, w: 4, h: 2 } }),
      aPlanting({ plantId: 'cocktailtomate', area: { x: 4, y: 0, w: 2, h: 2 } }),
    ]);
    const supports = items.filter(({ kind }) => kind === 'support');
    expect(supports).toHaveLength(1);
    expect(supports[0]?.amount).toMatch(/^3 Stück für Tomate, /);
  });

  it('rechnet Erde nur für Töpfe aus, in die etwas Neues kommt', () => {
    const soil = (plantings: readonly Planting[]) =>
      shopping(plantings, on(1, 1), [BED, POT, { ...POT, id: 'leer', name: 'Leerer Topf' }]).filter(
        ({ kind }) => kind === 'soil',
      );
    expect(soil([aPlanting()])).toEqual([]);
    // Runder Topf mit 50 cm Durchmesser, 30 cm tief: 59 Liter.
    const [item] = soil([aPlanting({ bedId: 'pot' })]);
    expect(item?.amount).toBe('bis zu 60 Liter für Tomateneimer');
  });

  it('gilt nur für die gewählten Beete', () => {
    const garden = { beds: [BED, POT], plantings: [aPlanting(), aPlanting({ bedId: 'pot' })] };
    const items = shoppingList([POT], 2027, { garden, today: on(1, 1), region: GERMANY });
    expect(plantsIn(items)).toMatchObject([{ amount: '1 junge Pflanze' }]);
  });

  it.each(PLANTS.map(({ id }) => id))('nennt für %s eine Menge', (plantId) => {
    const [item, ...others] = plantsIn(shopping([aPlanting({ plantId, area: { x: 0, y: 0, w: 8, h: 4 } })]));
    expect(others).toEqual([]);
    expect(item?.amount).toMatch(/[1-9]/);
  });
});
