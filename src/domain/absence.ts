import { DAYS_PER_YEAR, yearOf } from './calendar';
import { missedTasks, woodyCatchUp, type CatchUp } from './catchUp';
import { openChoresBetween, workOf, type Chore } from './chores';
import { ripeCrops, type Crop } from './kitchen';
import type { OwnChore } from './ownTasks';
import { isDone } from './progress';
import type { Region } from './region';
import { standsOn } from './season';
import type { Bed, Garden, GardenDay, OwnTask, Planting } from './types';
import { groundOf, wateringPlan, type WateringPlan, type WateringSeason } from './watering';

export interface Trip {
  readonly leave: GardenDay;
  readonly back: GardenDay;
}

export type TripProblem = 'past' | 'backTooEarly' | 'tooLong';

/** Ein Beet, in dem während der Reise etwas steht. */
export interface TendedBed {
  readonly bed: Bed;
  /** Der Tag der Reise, an dem das Beet am meisten Wasser braucht. Danach richtet sich der Zettel. */
  readonly day: GardenDay;
  readonly watering: WateringPlan;
  readonly plantings: readonly Planting[];
}

/** Eine eigene Aufgabe und jeder Tag der Reise, an dem sie dran wäre. */
export interface OwnDuty {
  readonly task: OwnTask;
  readonly days: readonly GardenDay[];
}

interface WaitingChore {
  readonly chore: Chore;
  /** Was am Tag der Rückkehr noch geht. */
  readonly catchUp: CatchUp;
}

/** Alles, was eine Reise für den Garten bedeutet. */
export interface Absence {
  readonly trip: Trip;
  /** Am Tag der Abreise reif. */
  readonly ripeBefore: readonly Crop[];
  /** Irgendwann während der Reise reif. */
  readonly ripeMeanwhile: readonly Crop[];
  /** In den letzten Tagen vor der Abreise zu tun. Die Ernte fehlt, sie steht schon in `ripeBefore`. */
  readonly choresBefore: readonly Chore[];
  /** Fällt in die Reise, und danach ist es zu spät. */
  readonly pressing: readonly Chore[];
  /** Fällt in die Reise und geht danach auch noch. */
  readonly waiting: readonly WaitingChore[];
  readonly duties: readonly OwnDuty[];
  readonly beds: readonly Bed[];
  readonly tended: readonly TendedBed[];
}

interface Home {
  readonly garden: Garden;
  readonly today: GardenDay;
  readonly region: Region;
}

/** Weiter voraus plant vor einer Reise niemand, das steht ohnehin unter „Heute“. */
const DAYS_BEFORE = 14;
const LONGEST_TRIP = DAYS_PER_YEAR;
const SEASON_RANK: Readonly<Record<WateringSeason, number>> = { winter: 0, mild: 1, summer: 2 };

export function tripProblem({ leave, back }: Trip, today: GardenDay): TripProblem | undefined {
  if (leave < today) return 'past';
  if (back <= leave) return 'backTooEarly';
  return back - leave > LONGEST_TRIP ? 'tooLong' : undefined;
}

export function absenceFor(trip: Trip, home: Home): Absence {
  const { garden, today, region } = home;
  const scope = { garden, beds: garden.beds, region };
  const left = gardenLeftBehind(garden, trip.leave);
  const ripeOn = (day: GardenDay): Crop[] => ripeCrops({ garden: left, day, today, region });
  const days = Array.from({ length: trip.back - trip.leave + 1 }, (_, index) => trip.leave + index);
  // Am Tag der Abreise und am Tag der Rückkehr ist man selbst da.
  const meanwhile = openChoresBetween(scope, trip.leave + 1, trip.back - 1);
  const missed = meanwhile.flatMap((chore) => missedOn(trip.back, chore, home));
  return {
    trip,
    ripeBefore: ripeOn(trip.leave),
    ripeMeanwhile: uniqueCrops(days.flatMap(ripeOn)),
    choresBefore: openChoresBetween(scope, Math.max(today, trip.leave - DAYS_BEFORE), trip.leave).filter(
      (chore) => workOf(chore) !== 'harvest',
    ),
    pressing: missed.filter(({ catchUp }) => isOver(catchUp, trip.back)).map(({ chore }) => chore),
    waiting: missed.filter(({ catchUp }) => !isOver(catchUp, trip.back)),
    duties: dutiesFrom(meanwhile.filter((chore) => chore.kind === 'own')),
    beds: garden.beds,
    tended: garden.beds.flatMap((bed) => tendedBed(bed, left, days) ?? []),
  };
}

/** Was bei der Abreise wirklich im Beet steht. Während der Reise sät und pflanzt niemand, auch wenn es geplant war. */
function gardenLeftBehind(garden: Garden, leave: GardenDay): Garden {
  const plantings = garden.plantings.filter(
    (planting) => planting.from <= leave && !isDone(planting, 'clear', yearOf(planting.to)),
  );
  return { ...garden, plantings };
}

/** Im Winter reicht draußen die Feuchtigkeit im Boden. */
export function needsWater({ bed, watering }: TendedBed): boolean {
  return watering.season !== 'winter' || groundOf(bed) !== 'bed';
}

/** Ernten dürfen die Nachbarn, und eigene Aufgaben stehen auf ihrem Zettel. Hier geht es um alles andere. */
function missedOn(back: GardenDay, chore: Chore, { garden, region }: Home): WaitingChore[] {
  switch (chore.kind) {
    case 'own':
    case 'harvest':
      return [];
    case 'woody':
      return chore.work === 'harvest' ? [] : [{ chore, catchUp: woodyCatchUp(chore) }];
    default: {
      const { day, kind, plantings } = chore;
      const events = plantings.map((planting) => ({ day, kind, planting }));
      return missedTasks(events, { garden, today: back, region }).map(({ catchUp, ...task }) => ({
        chore: task,
        catchUp,
      }));
    }
  }
}

/** Was am Tag der Rückkehr zum letzten Mal geht, schafft zwischen Koffern und Wäsche niemand mehr. */
function isOver(catchUp: CatchUp, back: GardenDay): boolean {
  return catchUp.kind === 'tooLate' || ('until' in catchUp && catchUp.until <= back);
}

function dutiesFrom(chores: readonly OwnChore[]): OwnDuty[] {
  const tasks = new Map(chores.map(({ task }) => [task.id, task]));
  return [...tasks.values()].map((task) => ({
    task,
    days: chores.filter((chore) => chore.task.id === task.id).map(({ day }) => day),
  }));
}

function tendedBed(bed: Bed, garden: Garden, days: readonly GardenDay[]): TendedBed | undefined {
  const plantings = garden.plantings.filter(({ bedId }) => bedId === bed.id);
  return days
    .map((day) => ({
      bed,
      day,
      watering: wateringPlan(bed, plantings, day),
      plantings: plantings.filter((planting) => standsOn(planting, day)),
    }))
    .filter(({ watering }) => watering.isPlanted)
    .toSorted((a, b) => thirst(b) - thirst(a))[0];
}

/** Erst zählt die Jahreszeit, dann die Menge. */
function thirst({ watering: { season, litres } }: TendedBed): number {
  return SEASON_RANK[season] * 100_000 + litres;
}

function uniqueCrops(crops: readonly Crop[]): Crop[] {
  return [...new Map(crops.map((crop) => [crop.name, crop])).values()].sort((a, b) =>
    a.name.localeCompare(b.name, 'de'),
  );
}
