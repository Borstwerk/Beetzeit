import { yearOf } from './calendar';
import { missedTasks, woodyCatchUp, type CatchUp, type Situation } from './catchUp';
import { byDay, gardenChoresBetween, isChoreDone, overdueGardenChores, type Chore } from './chores';
import { overdueEvents } from './progress';
import { eventsBetween, seasonEvents, tasksFrom } from './season';
import type { GardenDay } from './types';

/** Etwas, das heute geht. Bei Verpasstem steht dabei, wie lange noch. */
export interface DueChore {
  readonly chore: Chore;
  readonly catchUp?: CatchUp;
}

interface TodayChores {
  /** Das Dringendste zuerst. */
  readonly due: readonly DueChore[];
  /** Was als Nächstes kommt. */
  readonly next: readonly Chore[];
}

/** So nah am letzten guten Tag geht eine Aufgabe allem anderen vor. */
const URGENT_DAYS = 7;
const NEXT_DAYS = 7;
const NEXT_SHOWN = 3;
const LOOK_AHEAD_DAYS = 365;

/** Was heute im ganzen Garten dran ist. Wofür es zu früh oder zu spät ist, fehlt: Draußen hilft es niemandem. */
export function todayChores(situation: Situation): TodayChores {
  const { today } = situation;
  const ahead = choresAhead(situation);
  const due = [
    ...overdue(situation).filter(({ catchUp }) => !catchUp || isPossible(catchUp, today)),
    ...ahead.filter(({ day }) => day === today).map((chore) => ({ chore })),
  ];
  const later = ahead.filter(({ day }) => day > today);
  const soon = later.filter(({ day }) => day <= today + NEXT_DAYS);
  return {
    due: due.toSorted((a, b) => rank(a, today) - rank(b, today) || sortDay(a) - sortDay(b)),
    next: soon.length > 0 ? soon.slice(0, NEXT_SHOWN) : later.slice(0, 1),
  };
}

function overdue(situation: Situation): DueChore[] {
  const { garden, today, region } = situation;
  const missed = missedTasks(overdueEvents(garden.plantings, today, today, region), situation);
  const others = overdueGardenChores({ garden, beds: garden.beds, region }, today, today);
  return [
    ...missed.map(({ catchUp, ...chore }) => ({ chore, catchUp })),
    ...others.map((chore) => (chore.kind === 'woody' ? { chore, catchUp: woodyCatchUp(chore) } : { chore })),
  ];
}

/** Alles Offene ab heute. Eine Blüte ist nichts, was man erledigt. */
function choresAhead({ garden, today, region }: Situation): Chore[] {
  const last = today + LOOK_AHEAD_DAYS;
  const events = [yearOf(today), yearOf(today) + 1]
    .flatMap((year) => seasonEvents(garden.plantings, year, region))
    .filter(({ kind }) => kind !== 'bloom');
  return byDay<Chore>([
    ...tasksFrom(eventsBetween(events, today, last)),
    ...gardenChoresBetween({ garden, beds: garden.beds, region }, today, last),
  ]).filter((chore) => !isChoreDone(chore));
}

function isPossible(catchUp: CatchUp, today: GardenDay): boolean {
  if (catchUp.kind === 'start') return catchUp.from <= today;
  return catchUp.kind !== 'tooLate' && catchUp.kind !== 'harvestOver';
}

/** Erst was bald nicht mehr geht, dann was für heute geplant ist, dann der Rest. */
function rank(due: DueChore, today: GardenDay): number {
  if ((deadlineOf(due) ?? Infinity) <= today + URGENT_DAYS) return 0;
  return due.chore.day === today ? 1 : 2;
}

function sortDay(due: DueChore): GardenDay {
  return deadlineOf(due) ?? due.chore.day;
}

function deadlineOf({ catchUp }: DueChore): GardenDay | undefined {
  if (!catchUp) return undefined;
  if (catchUp.kind === 'clear') return catchUp.nextUp?.from;
  return 'until' in catchUp ? catchUp.until : undefined;
}
