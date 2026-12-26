import { yearOf } from './calendar';
import { careJobFor, isCare } from './care';
import type { Region } from './region';
import { seasonEvents, startKind, type SeasonEvent } from './season';
import type { GardenDay, Planting, SeasonEventKind } from './types';

/** Wer einen späteren Schritt abhakt, hat die früheren hinter sich. */
const STEP: Readonly<Record<SeasonEventKind, number>> = {
  sow: 0,
  plantOut: 0,
  bloom: 1,
  harvest: 1,
  clear: 2,
  // Pflege kommt jedes Jahr wieder und sagt nichts über Pflanzen und Ernten.
  cut: 0,
  feed: 0,
  protect: 0,
};

export function isDone(planting: Planting, kind: SeasonEventKind, year: number): boolean {
  return planting.done?.some((mark) => mark.kind === kind && mark.year === year) ?? false;
}

/** Hakt eine Aufgabe ab oder nimmt den Haken wieder weg. */
export function withDone(
  planting: Planting,
  { kind, day }: Pick<SeasonEvent, 'kind' | 'day'>,
  done: boolean,
): Planting {
  const year = yearOf(day);
  if (isDone(planting, kind, year) === done) return planting;
  const others = (planting.done ?? []).filter((mark) => mark.kind !== kind || mark.year !== year);
  return { ...planting, done: done ? [...others, { kind, year }] : others };
}

/** Was jemand nachträgt, ist schon geschehen: Alles vor heute gilt als erledigt. */
export function withPastDone(planting: Planting, today: GardenDay, region: Region): Planting {
  const first = yearOf(planting.from);
  const years = Array.from({ length: Math.max(0, yearOf(today) - first + 1) }, (_, index) => first + index);
  return years
    .flatMap((year) => seasonEvents([planting], year, region))
    .filter((event) => event.day < today)
    .reduce((current, event) => withDone(current, event, true), planting);
}

/** Ein geänderter Termin in der Vergangenheit ist geschehen, einer in der Zukunft steht wieder an. */
export function withNewDates(before: Planting, after: Planting, today: GardenDay): Planting {
  const changed = [
    { kind: startKind(after), day: after.from, previous: before.from },
    { kind: 'clear', day: after.to, previous: before.to },
  ] as const;
  return changed
    .filter(({ day, previous }) => day !== previous)
    .reduce<Planting>((current, event) => withDone(current, event, event.day < today), after);
}

/**
 * Was vor `before` dran gewesen wäre, noch nicht abgehakt ist und sich noch nachholen lässt.
 * Reicht bis ins Vorjahr, damit zum Jahreswechsel nichts verloren geht.
 */
export function overdueEvents(
  plantings: readonly Planting[],
  before: GardenDay,
  today: GardenDay,
  region: Region,
): SeasonEvent[] {
  const year = yearOf(today);
  return [year - 1, year]
    .flatMap((candidate) => seasonEvents(plantings, candidate, region))
    .filter((event) => event.day < before && isOverdue(event, today));
}

export function isOverdue(event: SeasonEvent, today: GardenDay): boolean {
  return event.day < today && isStillOpen(event, today);
}

function isStillOpen({ day, kind, planting }: SeasonEvent, today: GardenDay): boolean {
  const year = yearOf(day);
  if (kind === 'bloom' || isDone(planting, kind, year)) return false;
  if (kind === 'clear') return true;
  if (isCare(kind)) return isCareWorthwhile({ day, kind, planting }, today);
  const isLaterStepDone = planting.done?.some((mark) => STEP[mark.kind] > STEP[kind] && mark.year >= year);
  // Ist die Zeit im Beet vorbei, bleibt nur noch das Abräumen.
  if (isLaterStepDone || planting.to < today) return false;
  return kind !== 'harvest' || (year === yearOf(today) && !isStartOpen(planting, today));
}

/** Pflege verfällt, wenn ihre Zeit vorbei ist. Nächstes Jahr steht sie wieder an. */
function isCareWorthwhile({ day, kind, planting }: SeasonEvent, today: GardenDay): boolean {
  const days = careJobFor(planting, kind)?.days ?? 0;
  return planting.to >= today && today <= day + days && !isStartOpen(planting, today);
}

/** Solange offen ist, ob die Pflanze überhaupt im Beet steht, fragt niemand nach der Ernte. */
function isStartOpen(planting: Planting, today: GardenDay): boolean {
  const isRecent = yearOf(planting.from) >= yearOf(today) - 1;
  return isRecent && isStillOpen({ day: planting.from, kind: startKind(planting), planting }, today);
}
