import { yearOf } from './calendar';
import { plantById } from './catalog';
import { firstDressing, secondDressing, secondFeeding, totalDressing, type Dressing } from './feeding';
import { isDone } from './progress';
import type { Bed, GardenDay, Planting } from './types';

/** Ein Dünger für das ganze Jahr, wie er auf der Einkaufsliste steht. */
export interface FertiliserItem {
  readonly kind: 'fertiliser';
  readonly what: string;
  readonly amount: string;
  readonly day: GardenDay;
}

interface Use {
  readonly planting: Planting;
  readonly day: GardenDay;
  readonly dressing: Dressing;
}

interface FertiliserRequest {
  readonly beds: readonly Bed[];
  /** Was noch in die Erde kommt, mit dem Tag, an dem es geschieht. */
  readonly starts: readonly Planting[];
  /** Alles aus diesen Beeten, auch was schon wächst. */
  readonly plantings: readonly Planting[];
  readonly year: number;
  readonly today: GardenDay;
}

const GRAMS_STEP = 50;

/** Dünger für einjähriges Gemüse. Was Mehrjähriges braucht, steht bei seinen Aufgaben. */
export function fertiliserItems({
  beds,
  starts,
  plantings,
  year,
  today,
}: FertiliserRequest): FertiliserItem[] {
  const bedOf = ({ bedId }: Planting): Bed | undefined => beds.find(({ id }) => id === bedId);
  const first = starts.map((planting) => ({
    planting,
    day: planting.from,
    dressing: firstDressing(planting, bedOf(planting) ?? { kind: 'ground' }),
  }));
  const growing = plantings.filter((planting) => !starts.some(({ id }) => id === planting.id));
  const second = [...starts, ...growing.filter((planting) => isGrowing(planting))].flatMap((planting) => {
    const feeding = secondFeeding(planting);
    if (!feeding || yearOf(feeding.day) !== year || feeding.until < today || isDone(planting, 'feed', year))
      return [];
    return [{ planting, day: feeding.day, dressing: secondDressing(planting) }];
  });
  const isInPot = ({ planting }: Use): boolean => bedOf(planting)?.kind === 'pot';
  return [
    ...compostItem(first),
    ...hornItem([...first, ...second.filter((use) => !isInPot(use))]),
    ...liquidItem(second.filter(isInPot)),
  ];
}

/** Verpasstes, das nie in die Erde kam, braucht auch keinen Dünger. */
function isGrowing(planting: Planting): boolean {
  const { calendar } = plantById(planting.plantId);
  return isDone(planting, calendar.plantOut ? 'plantOut' : 'sow', yearOf(planting.from));
}

/** Folgt im selben Jahr noch etwas auf derselben Stelle, reicht der Kompost für beide. */
function compostItem(uses: readonly Use[]): FertiliserItem[] {
  const composted = uses.filter(({ dressing }) => dressing.compost > 0);
  const cells = new Set(composted.flatMap(({ planting }) => cellsOf(planting)));
  const [perCell = 0] = composted.map(
    ({ planting, dressing }) => dressing.compost / cellsOf(planting).length,
  );
  const litres = Math.ceil(cells.size * perCell);
  return itemFor(composted, 'Reifer Kompost', `etwa ${litres} Liter`);
}

function hornItem(uses: readonly Use[]): FertiliserItem[] {
  const fed = uses.filter(({ dressing }) => dressing.horn > 0);
  const { horn } = totalDressing(fed.map(({ dressing }) => dressing));
  const grams = Math.ceil(horn / GRAMS_STEP) * GRAMS_STEP;
  return itemFor(fed, 'Hornmehl', `höchstens ${grams.toLocaleString('de-DE')} g`);
}

function liquidItem(uses: readonly Use[]): FertiliserItem[] {
  const names = [...new Set(uses.map(({ planting }) => plantById(planting.plantId).name))];
  return itemFor(uses, 'Flüssiger Gemüsedünger', `eine Flasche für ${names.join(', ')}`);
}

function itemFor(uses: readonly Use[], what: string, amount: string): FertiliserItem[] {
  if (uses.length === 0) return [];
  return [{ kind: 'fertiliser', what, amount, day: Math.min(...uses.map(({ day }) => day)) }];
}

function cellsOf({ bedId, area }: Planting): string[] {
  return Array.from({ length: area.w * area.h }, (_, i) =>
    [bedId, area.x + (i % area.w), area.y + Math.floor(i / area.w)].join('|'),
  );
}
