import { dayOf, gardenDay, lastDayOf, nextWeeks, toDate, yearOf } from './calendar';
import type { Bed, Garden, GardenDay, OwnTask } from './types';

/** Eine eigene Aufgabe an einem bestimmten Tag. */
export interface OwnChore {
  readonly kind: 'own';
  readonly day: GardenDay;
  readonly task: OwnTask;
}

export function ownTasksOf({ ownTasks }: Garden): readonly OwnTask[] {
  return ownTasks ?? [];
}

/** Aufgaben für den ganzen Garten und für diese Beete. */
export function ownTasksFor(garden: Garden, beds: readonly Pick<Bed, 'id'>[]): OwnTask[] {
  return ownTasksOf(garden).filter(({ bedId }) => bedId === undefined || beds.some(({ id }) => id === bedId));
}

/** Legt die Aufgabe an oder ersetzt die mit derselben Kennung. */
export function withOwnTask(garden: Garden, task: OwnTask): Garden {
  const tasks = ownTasksOf(garden);
  const isKnown = tasks.some(({ id }) => id === task.id);
  return {
    ...garden,
    ownTasks: isKnown ? tasks.map((other) => (other.id === task.id ? task : other)) : [...tasks, task],
  };
}

export function withoutOwnTask(garden: Garden, taskId: string): Garden {
  return { ...garden, ownTasks: ownTasksOf(garden).filter(({ id }) => id !== taskId) };
}

/** Wird ein Beet gelöscht, gehen seine Aufgaben mit. */
export function withoutTasksFor(garden: Garden, bedId: string): Pick<Garden, 'ownTasks'> {
  if (!garden.ownTasks) return {};
  return { ownTasks: garden.ownTasks.filter((task) => task.bedId !== bedId) };
}

export function isOwnTaskDone({ day, task }: OwnChore): boolean {
  return task.doneDays?.includes(day) ?? false;
}

export function withOwnTaskDone({ day, task }: OwnChore, done: boolean): OwnTask {
  const others = (task.doneDays ?? []).filter((other) => other !== day);
  return { ...task, doneDays: done ? [...others, day] : others };
}

/** Jeder Termin zwischen `from` und `to`, beide einschließlich, nach Datum sortiert. */
export function ownChoresBetween(tasks: readonly OwnTask[], from: GardenDay, to: GardenDay): OwnChore[] {
  return tasks
    .flatMap((task) => daysOf(task, from, to).map((day): OwnChore => ({ kind: 'own', day, task })))
    .sort((a, b) => a.day - b.day);
}

/** Verpasst ist immer nur das letzte Mal, und auch das nur, bis es wieder so weit ist. */
export function overdueOwnChores(tasks: readonly OwnTask[], before: GardenDay, today: GardenDay): OwnChore[] {
  return tasks
    .flatMap((task): OwnChore[] => {
      const day = daysOf(task, task.day, today).at(-1);
      return day === undefined || day >= before ? [] : [{ kind: 'own', day, task }];
    })
    .filter((chore) => chore.day < today && !isOwnTaskDone(chore))
    .sort((a, b) => a.day - b.day);
}

function daysOf(task: OwnTask, from: GardenDay, to: GardenDay): GardenDay[] {
  const last = Math.min(to, task.until ?? to);
  return repeatedDays(task, last).filter((day) => day >= from && day <= last);
}

function repeatedDays({ day, repeat }: OwnTask, last: GardenDay): GardenDay[] {
  if (!repeat) return [day];
  switch (repeat) {
    case 'weekly':
      return nextWeeks(day, 1, last);
    case 'everyTwoWeeks':
      return nextWeeks(day, 2, last);
    case 'monthly':
      return monthlyDays(day, 1, last);
    case 'yearly':
      return monthlyDays(day, 12, last);
  }
}

/** Den 31. gibt es nicht in jedem Monat. Dann gilt der letzte Tag. */
function monthlyDays(first: GardenDay, step: number, last: GardenDay): GardenDay[] {
  const start = toDate(first);
  const count = Math.max(0, Math.floor(((yearOf(last) - start.year + 1) * 12) / step));
  return Array.from({ length: count }, (_, index) => {
    const months = start.month - 1 + index * step;
    const month = (months % 12) + 1;
    return gardenDay(
      start.year + Math.floor(months / 12),
      Math.min(dayOf(start.day, month), lastDayOf(month)),
    );
  }).filter((day) => day <= last);
}
