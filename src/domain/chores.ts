import { DAYS_PER_YEAR, gardenDay, yearOf } from './calendar';
import {
  isKnownPlant,
  isWoodyChoreDone,
  overdueWoodyChores,
  woodyChoresIn,
  type WoodyChore,
} from './woodyPlants';
import {
  isOwnTaskDone,
  overdueOwnChores,
  ownChoresBetween,
  ownTasksFor,
  ownTasksOf,
  type OwnChore,
} from './ownTasks';
import { isDone } from './progress';
import type { Region } from './region';
import { eventsBetween, seasonEvents, tasksFrom, type Task } from './season';
import type { Bed, Garden, GardenDay, SeasonEventKind } from './types';

/** Was nicht aus einer Pflanzung folgt: selbst eingetragen oder an einem Baum oder einer Hecke zu tun. */
export type GardenChore = OwnChore | WoodyChore;

/** Alles, was in der Aufgabenliste stehen kann. */
export type Chore = Task | GardenChore;

export function isChoreDone(chore: Chore): boolean {
  switch (chore.kind) {
    case 'own':
      return isOwnTaskDone(chore);
    case 'woody':
      return isWoodyChoreDone(chore);
    default:
      return chore.plantings.every((planting) => isDone(planting, chore.kind, yearOf(chore.day)));
  }
}

/** Dieselbe Aufgabe im heutigen Garten. Seit sie gezeigt wurde, kann sich einiges geändert haben. */
export function refreshed(chore: Chore, garden: Garden): Chore | undefined {
  switch (chore.kind) {
    case 'own': {
      const task = ownTasksOf(garden).find(({ id }) => id === chore.task.id);
      return task && { ...chore, task };
    }
    case 'woody': {
      const [first, ...others] = (garden.site?.things ?? [])
        .filter(isKnownPlant)
        .filter(({ id }) => chore.plants.some((plant) => plant.id === id));
      return first && { ...chore, plants: [first, ...others] };
    }
    default: {
      const [first, ...others] = garden.plantings.filter(({ id }) =>
        chore.plantings.some((planting) => planting.id === id),
      );
      return first && { ...chore, plantings: [first, ...others] };
    }
  }
}

/** Leer, wenn die Aufgabe den ganzen Garten betrifft. */
export function bedIdsOf(chore: Chore): string[] {
  switch (chore.kind) {
    case 'own':
      return chore.task.bedId === undefined ? [] : [chore.task.bedId];
    case 'woody':
      return [];
    default:
      return chore.plantings.map(({ bedId }) => bedId);
  }
}

/** Welche Arbeit es ist, egal ob im Beet oder an Baum und Hecke. */
export function workOf(chore: Chore): SeasonEventKind | 'own' {
  return chore.kind === 'woody' ? chore.work : chore.kind;
}

/** Bleibt gleich, wenn die Aufgabe wiederkehrt. */
export function choreId(chore: Chore): string {
  switch (chore.kind) {
    case 'own':
      return chore.task.id;
    case 'woody':
      return `${chore.plants[0].id}-${chore.work}`;
    default:
      return `${chore.plantings[0].id}-${chore.kind}`;
  }
}

/** Welche Aufgaben gefragt sind. Was den ganzen Garten betrifft, gehört zu jedem Beet. */
interface Scope {
  readonly garden: Garden;
  readonly beds: readonly Pick<Bed, 'id'>[];
  readonly region: Region;
}

/** Jeder Termin zwischen `from` und `to`, beide einschließlich. */
export function gardenChoresBetween(
  { garden, beds, region }: Scope,
  from: GardenDay,
  to: GardenDay,
): GardenChore[] {
  const atWoody = yearsBetween(from, to)
    .flatMap((year) => woodyChoresIn(garden, year, region))
    .filter(({ day }) => day >= from && day <= to);
  return byDay([...ownChoresBetween(ownTasksFor(garden, beds), from, to), ...atWoody]);
}

/** Alles, was von `from` bis `to` zu tun und nicht abgehakt ist. Eine Blüte ist nichts, was man erledigt. */
export function openChoresBetween(scope: Scope, from: GardenDay, to: GardenDay): Chore[] {
  const { garden, beds, region } = scope;
  const plantings = garden.plantings.filter(({ bedId }) => beds.some(({ id }) => id === bedId));
  const events = yearsBetween(from, to)
    .flatMap((year) => seasonEvents(plantings, year, region))
    .filter(({ kind, day, planting }) => kind !== 'bloom' && !isDone(planting, kind, yearOf(day)));
  return byDay<Chore>([
    ...tasksFrom(eventsBetween(events, from, to)),
    ...gardenChoresBetween(scope, from, to).filter((chore) => !isChoreDone(chore)),
  ]);
}

function yearsBetween(from: GardenDay, to: GardenDay): number[] {
  return Array.from({ length: yearOf(to) - yearOf(from) + 1 }, (_, index) => yearOf(from) + index);
}

export function gardenChoresIn(scope: Scope, year: number): GardenChore[] {
  return gardenChoresBetween(scope, gardenDay(year, 1), gardenDay(year, DAYS_PER_YEAR));
}

export function overdueGardenChores(
  { garden, beds, region }: Scope,
  before: GardenDay,
  today: GardenDay,
): GardenChore[] {
  return byDay([
    ...overdueOwnChores(ownTasksFor(garden, beds), before, today),
    ...overdueWoodyChores(garden, before, today, region),
  ]);
}

export function byDay<T extends Chore>(chores: readonly T[]): T[] {
  return chores.toSorted((a, b) => a.day - b.day);
}
