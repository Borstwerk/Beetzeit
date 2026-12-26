import { yearOf } from './calendar';
import { isOwnTaskDone, type OwnChore } from './ownTasks';
import { isDone } from './progress';
import type { Task } from './season';

/** Alles, was in der Aufgabenliste stehen kann: was aus den Pflanzungen folgt und was jemand selbst einträgt. */
export type Chore = Task | OwnChore;

export function isChoreDone(chore: Chore): boolean {
  if (chore.kind === 'own') return isOwnTaskDone(chore);
  return chore.plantings.every((planting) => isDone(planting, chore.kind, yearOf(chore.day)));
}

/** Leer, wenn die Aufgabe den ganzen Garten betrifft. */
export function bedIdsOf(chore: Chore): string[] {
  if (chore.kind === 'own') return chore.task.bedId === undefined ? [] : [chore.task.bedId];
  return chore.plantings.map(({ bedId }) => bedId);
}
