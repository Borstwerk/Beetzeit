import { isRoundPot } from './bedOutline';
import { soilCells } from './bedShape';
import { plantById, kindOf } from './catalog';
import { countedText } from './countedText';
import { handlingOf } from './catalog/handling';
import { catchUpFor, type Situation } from './catchUp';
import { yearOf } from './calendar';
import { fertiliserItems } from './fertiliser';
import { CELL_CM, plantCount } from './garden';
import { isDone } from './progress';
import { startKind } from './season';
import { growsFromSeed, seedPacketsOf, seedSupply } from './seeds';
import { DEEP_ENOUGH_CM } from './soilDepth';
import type { Bed, GardenDay, Plant, Planting, SeedPacket } from './types';

/** `inStock`: Samen, die schon da sind. */
export type ShoppingKind = 'seedling' | 'seed' | 'inStock' | 'piece' | 'support' | 'soil' | 'fertiliser';

export interface ShoppingItem {
  readonly kind: ShoppingKind;
  readonly what: string;
  readonly amount: string;
  /** Spätestens dann wird es gebraucht. */
  readonly day: GardenDay;
  /** Monat, ab dem sich die jungen Pflanzen auch selbst ziehen lassen. */
  readonly growFrom?: number;
  /** Dafür sind schon Samen da. */
  readonly hasSeeds?: boolean;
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
  const plantings = situation.garden.plantings.filter(
    ({ bedId, from }) => beds.some(({ id }) => id === bedId) && yearOf(from) === year,
  );
  const starts = plantings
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
  const packets = seedPacketsOf(situation.garden);
  const plantItems = purchases.flatMap((purchase) => itemsFor(purchase, packets));
  const fertilisers = fertiliserItems({
    beds,
    starts: starts.map(({ planting, day }) => ({ ...planting, from: day })),
    plantings,
    year,
    today: situation.today,
  });
  return [...plantItems, ...supportItems(purchases), ...soilItem(beds, purchases), ...fertilisers].sort(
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

function itemsFor(purchase: Purchase, packets: readonly SeedPacket[]): ShoppingItem[] {
  const { plant, day } = purchase;
  const { start } = handlingOf(kindOf(plant));
  const count = countOf(purchase);
  const item = { kind: start.kind, what: plant.name, day };
  switch (start.kind) {
    case 'seedling': {
      const amount = countedText(count, 'junge Pflanze', 'junge Pflanzen');
      return [{ ...item, amount, ...growingYourself(plant, day, packets) }];
    }
    case 'piece':
      return [{ ...item, amount: countedText(count, start.one, start.many) }];
    case 'seed':
      return seedItems(purchase, start.method === 'scatter', packets);
  }
}

/** Ab wann es auch ohne Kauf geht und ob schon Samen dafür da sind. */
function growingYourself(
  plant: Plant,
  day: GardenDay,
  packets: readonly SeedPacket[],
): Pick<ShoppingItem, 'growFrom' | 'hasSeeds'> {
  const { indoors } = plant.calendar;
  if (!indoors || !growsFromSeed(plant)) return {};
  const { covered } = seedSupply(packets, { plantId: plant.id, count: 1, year: yearOf(day) });
  return { growFrom: indoors[0], ...(covered > 0 ? { hasSeeds: true } : {}) };
}

/** Zu kaufen ist nur, wofür der Vorrat nicht reicht. */
function seedItems(purchase: Purchase, isScattered: boolean, packets: readonly SeedPacket[]): ShoppingItem[] {
  const { plant, day, plantings } = purchase;
  const count = countOf(purchase);
  const { covered, needsTest } = seedSupply(packets, { plantId: plant.id, count, year: yearOf(day) });
  const amountFor = (plants: number): string => {
    if (!isScattered) return `für ${countedText(plants, 'Pflanze', 'Pflanzen')}`;
    const cells = plantings.reduce((sum, { area }) => sum + area.w * area.h, 0);
    const squareMetres = Math.max(0.1, (cells * (CELL_CM / 100) ** 2 * plants) / count);
    return `für ${rounded(squareMetres)} m²`;
  };
  const items: ShoppingItem[] = [];
  if (covered < count) {
    items.push({ kind: 'seed', what: plant.name, amount: `Samen ${amountFor(count - covered)}`, day });
  }
  if (covered > 0) {
    const amount = `${amountFor(covered)}${needsTest ? ', schon älter: vorher testen' : ''}`;
    items.push({ kind: 'inStock', what: plant.name, amount, day });
  }
  return items;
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
