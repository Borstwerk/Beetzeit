import { isRoundPot } from './bedOutline';
import { soilCells } from './bedShape';
import { plantById, kindOf } from './catalog';
import { handlingOf } from './catalog/handling';
import { catchUpFor, type Situation } from './catchUp';
import { yearOf } from './calendar';
import { CELL_CM, plantCount } from './garden';
import { isDone } from './progress';
import { startKind } from './season';
import { DEEP_ENOUGH_CM } from './soilDepth';
import type { Bed, GardenDay, Plant, Planting } from './types';

export type ShoppingKind = 'seedling' | 'seed' | 'piece' | 'support' | 'soil';

export interface ShoppingItem {
  readonly kind: ShoppingKind;
  readonly what: string;
  readonly amount: string;
  /** Spätestens dann wird es gebraucht. */
  readonly day: GardenDay;
  /** Monat, ab dem sich die jungen Pflanzen auch selbst ziehen lassen. */
  readonly growFrom?: number;
}

/** Junge Pflanzen halten sich nicht. Was innerhalb einer Woche in die Erde kommt, wird zusammen gekauft. */
const KEEPS_FRESH_DAYS = 7;
const LITRES_PER_BAG_STEP = 10;

/** Was zusammen gekauft wird. */
interface Purchase {
  readonly plant: Plant;
  readonly day: GardenDay;
  readonly plantings: Planting[];
}

/** Was für dieses Jahr noch zu besorgen ist, nach Datum. Erledigtes und Verpasstes zählt nicht mehr. */
export function shoppingList(beds: readonly Bed[], year: number, situation: Situation): ShoppingItem[] {
  const starts = situation.garden.plantings
    .filter(({ bedId, from }) => beds.some(({ id }) => id === bedId) && yearOf(from) === year)
    .map((planting) => ({ planting, day: startDay(planting, situation) }))
    .filter((start): start is { planting: Planting; day: GardenDay } => start.day !== undefined)
    .sort((a, b) => a.day - b.day);

  const purchases: Purchase[] = [];
  for (const { planting, day } of starts) {
    const known = purchases.findLast(({ plant }) => plant.id === planting.plantId);
    if (known && (!isPerishable(known.plant) || day - known.day <= KEEPS_FRESH_DAYS)) {
      known.plantings.push(planting);
    } else purchases.push({ plant: plantById(planting.plantId), day, plantings: [planting] });
  }
  return [...purchases.map(plantItem), ...supportItems(purchases), ...soilItem(beds, purchases)].sort(
    (a, b) => a.day - b.day,
  );
}

/** Wann es losgeht. `undefined`, wenn es schon in der Erde ist oder sich nicht mehr lohnt. */
function startDay(planting: Planting, situation: Situation): GardenDay | undefined {
  const kind = startKind(planting);
  if (isDone(planting, kind, yearOf(planting.from))) return undefined;
  if (planting.from >= situation.today) return planting.from;
  const catchUp = catchUpFor({ day: planting.from, kind, plantings: [planting] }, situation);
  return catchUp?.kind === 'start' ? catchUp.from : undefined;
}

function isPerishable(plant: Plant): boolean {
  return handlingOf(kindOf(plant)).start.kind === 'seedling';
}

function countOf({ plant, plantings }: Purchase): number {
  return plantings.reduce((sum, { area }) => sum + plantCount(plant, area), 0);
}

function plantItem(purchase: Purchase): ShoppingItem {
  const { plant, day, plantings } = purchase;
  const { start } = handlingOf(kindOf(plant));
  const count = countOf(purchase);
  const item = { kind: start.kind, what: plant.name, day };
  switch (start.kind) {
    case 'seedling': {
      const { indoors } = plant.calendar;
      const amount = count === 1 ? '1 junge Pflanze' : `${count} junge Pflanzen`;
      return { ...item, amount, ...(indoors ? { growFrom: indoors[0] } : {}) };
    }
    case 'piece':
      return { ...item, amount: `${count} ${count === 1 ? start.one : start.many}` };
    case 'seed': {
      if (start.method !== 'scatter') {
        return { ...item, amount: `Samen für ${count} ${count === 1 ? 'Pflanze' : 'Pflanzen'}` };
      }
      const cells = plantings.reduce((sum, { area }) => sum + area.w * area.h, 0);
      const squareMetres = Math.max(0.1, cells * (CELL_CM / 100) ** 2);
      return { ...item, amount: `Samen für ${rounded(squareMetres)} m²` };
    }
  }
}

function supportItems(purchases: readonly Purchase[]): ShoppingItem[] {
  const items = new Map<string, { day: GardenDay; count: number; plants: Set<string> }>();
  for (const purchase of purchases) {
    const { support } = handlingOf(kindOf(purchase.plant));
    if (!support) continue;
    const item = items.get(support.item) ?? { day: purchase.day, count: 0, plants: new Set() };
    if (support.isPerPlant) item.count += countOf(purchase);
    item.plants.add(purchase.plant.name);
    items.set(support.item, item);
  }
  return [...items].map(([what, { day, count, plants }]) => ({
    kind: 'support',
    what,
    amount: `${count > 0 ? `${count} Stück ` : ''}für ${[...plants].join(', ')}`,
    day,
  }));
}

/** Töpfe bekommen jedes Jahr frische Erde, Beete behalten ihre. */
function soilItem(beds: readonly Bed[], purchases: readonly Purchase[]): ShoppingItem[] {
  const plantings = purchases.flatMap((purchase) => purchase.plantings);
  const pots = beds.filter(({ id, kind }) => kind === 'pot' && plantings.some(({ bedId }) => bedId === id));
  const first = purchases.find((purchase) =>
    purchase.plantings.some(({ bedId }) => pots.some(({ id }) => id === bedId)),
  );
  if (!first) return [];
  const litres = pots.reduce((sum, pot) => sum + litresIn(pot), 0);
  const roundedUp = Math.ceil(litres / LITRES_PER_BAG_STEP) * LITRES_PER_BAG_STEP;
  return [
    {
      kind: 'soil',
      what: 'Gemüseerde aus dem Sack',
      amount: `bis zu ${roundedUp} Liter für ${pots.map(({ name }) => name).join(', ')}`,
      day: first.day,
    },
  ];
}

function litresIn(pot: Bed): number {
  const area = soilCells(pot).length * CELL_CM ** 2 * (isRoundPot(pot) ? Math.PI / 4 : 1);
  return (area * (pot.depthCm ?? DEEP_ENOUGH_CM)) / 1000;
}

function rounded(value: number): string {
  return value.toLocaleString('de-DE', { maximumFractionDigits: 1 });
}
