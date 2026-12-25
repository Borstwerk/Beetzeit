import { DAYS_PER_YEAR, gardenDay, toDate } from './calendar';
import { isDone } from './progress';
import type { Region } from './region';
import { seasonEvents, standsIn, tasksFrom, type Task } from './season';
import type { GardenDay, Planting } from './types';

export interface MonthTasks {
  /** 1 bis 12 */
  readonly month: number;
  readonly tasks: readonly Task[];
}

/** Was im Jahr ab heute noch zu tun und nicht abgehakt ist. */
export function openTasks(
  plantings: readonly Planting[],
  year: number,
  region: Region,
  today: GardenDay,
): Task[] {
  return tasksFrom(
    seasonEvents(plantings, year, region).filter(
      ({ kind, day, planting }) => kind !== 'bloom' && day >= today && !isDone(planting, kind, year),
    ),
  );
}

/** Alles, was im Jahr zu tun ist, nach Monaten. Monate ohne Arbeit fehlen. */
export function tasksByMonth(plantings: readonly Planting[], year: number, region: Region): MonthTasks[] {
  // Eine Blüte ist nichts, was man erledigt.
  const tasks = tasksFrom(seasonEvents(plantings, year, region).filter(({ kind }) => kind !== 'bloom'));
  return Array.from({ length: 12 }, (_, index) => index + 1)
    .map((month) => ({ month, tasks: tasks.filter(({ day }) => toDate(day).month === month) }))
    .filter((entry) => entry.tasks.length > 0);
}

/**
 * Möglichst wenige Tage, an denen zusammen jede Pflanzung des Jahres einmal im Beet zu sehen ist. Wer immer
 * das nimmt, was als Nächstes abgeräumt wird, und dazu alles, was dann schon steht, braucht nie zu viele Tage.
 */
export function pictureDays(plantings: readonly Planting[], year: number): GardenDay[] {
  let remaining = plantings
    .filter((planting) => standsIn(planting, year))
    .map(({ from, to }) => ({
      from: Math.max(from, gardenDay(year, 1)),
      to: Math.min(to, gardenDay(year, DAYS_PER_YEAR)),
    }))
    .sort((a, b) => a.to - b.to);
  const days: GardenDay[] = [];
  for (let [next] = remaining; next; [next] = remaining) {
    const { to } = next;
    const together = remaining.filter(({ from }) => from <= to);
    const from = Math.max(...together.map((span) => span.from));
    days.push(Math.round((from + to) / 2));
    remaining = remaining.filter((span) => !together.includes(span));
  }
  return days;
}
