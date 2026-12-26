import { DAYS_PER_YEAR, gardenDay, yearOf } from './calendar';
import { isTreeChoreDone, overdueTreeChores, treeChoresIn, type TreeChore } from './fruitTrees';
import { isOwnTaskDone, overdueOwnChores, ownChoresBetween, ownTasksFor, type OwnChore } from './ownTasks';
import { isDone } from './progress';
import type { Region } from './region';
import type { Task } from './season';
import type { Bed, Garden, GardenDay, SeasonEventKind } from './types';

/** Was nicht aus einer Pflanzung folgt: selbst eingetragen oder an einem Obstbaum zu tun. */
export type GardenChore = OwnChore | TreeChore;

/** Alles, was in der Aufgabenliste stehen kann. */
export type Chore = Task | GardenChore;

export function isChoreDone(chore: Chore): boolean {
  switch (chore.kind) {
    case 'own':
      return isOwnTaskDone(chore);
    case 'tree':
      return isTreeChoreDone(chore);
    default:
      return chore.plantings.every((planting) => isDone(planting, chore.kind, yearOf(chore.day)));
  }
}

/** Leer, wenn die Aufgabe den ganzen Garten betrifft. */
export function bedIdsOf(chore: Chore): string[] {
  switch (chore.kind) {
    case 'own':
      return chore.task.bedId === undefined ? [] : [chore.task.bedId];
    case 'tree':
      return [];
    default:
      return chore.plantings.map(({ bedId }) => bedId);
  }
}

/** Welche Arbeit es ist, egal ob im Beet oder am Baum. */
export function workOf(chore: Chore): SeasonEventKind | 'own' {
  return chore.kind === 'tree' ? chore.work : chore.kind;
}

/** Bleibt gleich, wenn die Aufgabe wiederkehrt. */
export function choreId(chore: Chore): string {
  switch (chore.kind) {
    case 'own':
      return chore.task.id;
    case 'tree':
      return `${chore.trees[0].id}-${chore.work}`;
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
  const years = Array.from({ length: yearOf(to) - yearOf(from) + 1 }, (_, index) => yearOf(from) + index);
  const atTrees = years
    .flatMap((year) => treeChoresIn(garden, year, region))
    .filter(({ day }) => day >= from && day <= to);
  return byDay([...ownChoresBetween(ownTasksFor(garden, beds), from, to), ...atTrees]);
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
    ...overdueTreeChores(garden, before, today, region),
  ]);
}

export function byDay<T extends Chore>(chores: readonly T[]): T[] {
  return chores.toSorted((a, b) => a.day - b.day);
}
