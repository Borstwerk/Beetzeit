import { DAYS_PER_YEAR, gardenDay, toDate } from './calendar';
import { byDay, choreId, gardenChoresIn, openChoresBetween, type Chore, type GardenChore } from './chores';
import type { Region } from './region';
import { seasonEvents, standsIn, tasksFrom } from './season';
import type { Bed, Garden, GardenDay, Planting } from './types';

interface MonthTasks {
  /** 1 bis 12 */
  readonly month: number;
  readonly tasks: readonly Chore[];
}

/** Was im Jahr ab heute noch zu tun und nicht abgehakt ist, nach Datum sortiert. */
export function openTasks(garden: Garden, year: number, region: Region, today: GardenDay): Chore[] {
  const from = Math.max(today, gardenDay(year, 1));
  return openChoresBetween({ garden, beds: garden.beds, region }, from, gardenDay(year, DAYS_PER_YEAR));
}

/** Alles, was im Jahr in diesen Beeten zu tun ist, nach Monaten. Monate ohne Arbeit fehlen. */
export function tasksByMonth(
  garden: Garden,
  beds: readonly Bed[],
  year: number,
  region: Region,
): MonthTasks[] {
  const plantings = garden.plantings.filter(({ bedId }) => beds.some(({ id }) => id === bedId));
  // Eine Blüte ist nichts, was man erledigt.
  const tasks = tasksFrom(seasonEvents(plantings, year, region).filter(({ kind }) => kind !== 'bloom'));
  const others = gardenChoresIn({ garden, beds, region }, year);
  return Array.from({ length: 12 }, (_, index) => index + 1)
    .map((month) => {
      const isInMonth = ({ day }: Chore): boolean => toDate(day).month === month;
      return { month, tasks: byDay([...tasks.filter(isInMonth), ...firstOfEach(others.filter(isInMonth))]) };
    })
    .filter((entry) => entry.tasks.length > 0);
}

/** Wer jede Woche gießt, braucht dafür nicht vier Zeilen im Monat. */
function firstOfEach(chores: readonly GardenChore[]): GardenChore[] {
  return chores.filter(
    (chore, index) => chores.findIndex((other) => choreId(other) === choreId(chore)) === index,
  );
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
