import { yearOf } from './calendar';
import { kindOf, plantById, shortName, varietyById } from './catalog';
import { DISHES, type Dish } from './catalog/dishes';
import { handlingOf } from './catalog/handling';
import { WOODY_PLANTS } from './catalog/woodyPlants';
import { growthAt } from './growth';
import type { Region } from './region';
import { seasonEvents } from './season';
import type { Garden, GardenDay, Plant, Planting, WoodyKind } from './types';
import { woodyChoresIn } from './woodyPlants';

/** Etwas aus dem Garten, das in die Küche kann. */
export interface Crop {
  /** Kennung im Katalog, bei Obstbäumen deren Art. Danach richten sich Gerichte und Aufbewahrung. */
  readonly id: string;
  readonly name: string;
  readonly isFruit: boolean;
  /** Woran man die Reife erkennt und wie man erntet. */
  readonly harvest: readonly string[];
  /** Worauf beim Essen zu achten ist. */
  readonly caution?: string;
}

export interface KitchenMoment {
  readonly garden: Garden;
  /** Der Tag, an dem gekocht wird. */
  readonly day: GardenDay;
  /** Der wirkliche Tag. Nur bis dahin sagt ein Haken etwas aus. */
  readonly today: GardenDay;
  readonly region: Region;
}

/** Ein Gericht und was davon gerade im eigenen Garten steht. */
export interface DishIdea {
  readonly dish: Dish;
  readonly crops: readonly Crop[];
  /** Zutaten, die im Garten wachsen könnten, aber gerade nicht reif sind. */
  readonly missing: readonly string[];
}

/** Alles, was an diesem Tag reif ist, aus allen Beeten, von Bäumen und Hecken. */
export function ripeCrops(moment: KitchenMoment): Crop[] {
  const { garden, day, region } = moment;
  const fromBeds = garden.plantings.filter((planting) => isRipe(planting, moment)).map(cropOfPlanting);
  const fromTrees = woodyHarvests(garden, yearOf(day), region)
    .filter((harvest) => harvest.day <= day && day <= harvest.until)
    .map(({ crop }) => crop);
  return unique([...fromBeds, ...fromTrees]).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** Worauf man sich als Nächstes freuen kann. */
export function nextCrop(moment: KitchenMoment): { crop: Crop; day: GardenDay } | undefined {
  const { garden, day, region } = moment;
  const ripe = new Set(ripeCrops(moment).map(({ name }) => name));
  return [yearOf(day), yearOf(day) + 1]
    .flatMap((year) => [
      ...seasonEvents(garden.plantings, year, region)
        .filter(({ kind }) => kind === 'harvest')
        .map((event) => ({ crop: cropOfPlanting(event.planting), day: event.day })),
      ...woodyHarvests(garden, year, region),
    ])
    .filter((harvest) => harvest.day > day && !ripe.has(harvest.crop.name))
    .sort((a, b) => a.day - b.day)[0];
}

/**
 * Was sich daraus kochen lässt. Zuerst, wofür am meisten aus dem eigenen Garten kommt, bei Gleichstand das Einfachere,
 * denn so ist die Liste der Gerichte geordnet.
 */
export function dishIdeas(crops: readonly Crop[]): DishIdea[] {
  return DISHES.flatMap((dish) => ideaFor(dish, crops) ?? []).sort(
    (a, b) => ownIngredients(b) - ownIngredients(a),
  );
}

/** Gerichte mit einer bestimmten Ernte. Zuerst die, in denen sie die Hauptsache ist und nicht nur Beilage. */
export function ideasWith({ id, name }: Crop, ideas: readonly DishIdea[]): DishIdea[] {
  const isMain = ({ dish }: DishIdea): boolean => dish.fromGarden[0].cropIds.includes(id);
  const fitting = ideas.filter(({ crops }) => crops.some((crop) => crop.name === name));
  return [...fitting.filter(isMain), ...fitting.filter((idea) => !isMain(idea))];
}

function ideaFor(dish: Dish, crops: readonly Crop[]): DishIdea | undefined {
  const supplies = dish.fromGarden.map(({ name, cropIds }) => ({
    name,
    crops: crops.filter(({ id }) => cropIds.includes(id)),
  }));
  if (supplies[0]?.crops.length === 0) return undefined;
  return {
    dish,
    crops: unique(supplies.flatMap((supply) => supply.crops)),
    missing: supplies.filter((supply) => supply.crops.length === 0).map(({ name }) => name),
  };
}

function ownIngredients({ dish, missing }: DishIdea): number {
  return dish.fromGarden.length - missing.length;
}

/** Ein Haken beim Abräumen heißt: Das Beet ist leer, auch wenn im Plan noch etwas steht. */
function isRipe(planting: Planting, { day, today, region }: KitchenMoment): boolean {
  const plant = plantById(planting.plantId);
  const isCleared = day >= today && planting.done?.some(({ kind }) => kind === 'clear');
  if (plant.category === 'companion' || isCleared) return false;
  const phase = growthAt(plant, planting, day, region)?.phase;
  // Was nach der Ernte vergilbt, lässt sich bis zum Abräumen noch essen.
  return phase === 'harvest' || phase === 'fading';
}

function cropOfPlanting({ plantId }: Planting): Crop {
  const plant = plantById(plantId);
  // Ob Harzfeuer oder Matina, ist in der Küche egal. Eigenes behält seinen Namen, es kann etwas ganz anderes sein.
  return cropOf(varietyById(plantId) ? plantById(kindOf(plant)) : plant);
}

function cropOf(plant: Plant): Crop {
  const { ready, caution } = handlingOf(kindOf(plant));
  return {
    id: kindOf(plant),
    name: shortName(plant),
    isFruit: plant.category === 'fruit',
    harvest: ready,
    ...(caution ? { caution } : {}),
  };
}

function woodyHarvests(
  garden: Garden,
  year: number,
  region: Region,
): { crop: Crop; day: GardenDay; until: GardenDay }[] {
  return woodyChoresIn(garden, year, region)
    .filter(({ work }) => work === 'harvest')
    .map(({ plants: [{ plant }], day, until }) => ({ crop: woodyCrop(plant), day, until }));
}

function woodyCrop(kind: WoodyKind): Crop {
  const { bedPlant, fruits, name, jobs } = WOODY_PLANTS[kind];
  if (bedPlant) return cropOf(plantById(bedPlant));
  return { id: kind, name: fruits ?? name, isFruit: true, harvest: jobs.harvest?.steps ?? [] };
}

function unique(crops: readonly Crop[]): Crop[] {
  return [...new Map(crops.map((crop) => [crop.name, crop])).values()];
}
