import { dayOfYear, gardenDay, yearOf } from './calendar';
import { plantById } from './catalog';
import { isOpenEnded, occupantsOf, replacePlanting } from './garden';
import { MIDSUMMER, earliestPlantingDay, shiftBetween, type Region } from './region';
import { isDone } from './progress';
import { gapAround } from './schedule';
import { startKind } from './season';
import type { Garden, GardenDay, Plant, Planting } from './types';

/** Eine geplante Pflanzung und wohin sie rückt. */
export interface Move {
  readonly before: Planting;
  readonly after: Planting;
}

/**
 * Rückt mit, was in diesem Jahr noch nicht im Beet ist, wenn statt `before` die Zeiten von `after` gelten.
 * Es gelten dieselben Grenzen wie für neue Vorschläge: nichts vor März, Frostempfindliches nicht vor den
 * Eisheiligen, ab Juli bleibt alles stehen. Reicht der Platz im Beet nicht, rückt eine Pflanzung nur so weit,
 * wie die Lücke es erlaubt.
 */
export function followNature(garden: Garden, before: Region, after: Region, today: GardenDay): Move[] {
  const year = yearOf(today);
  const planned = garden.plantings
    // Was schon früher als geplant in die Erde kam, rückt nicht mehr.
    .filter((planting) => !isDone(planting, startKind(planting), year))
    .filter(({ from }) => from > today && yearOf(from) === year)
    .map((planting) => ({ planting, days: wantedShift(planting, before, after, today) }));
  // Vorne beginnt, was vorrückt, hinten, was wartet. So macht jede Pflanzung der nächsten Platz.
  const forward = planned.filter(({ days }) => days < 0).sort((a, b) => a.planting.from - b.planting.from);
  const backward = planned.filter(({ days }) => days > 0).sort((a, b) => b.planting.from - a.planting.from);

  let current = garden;
  const moves: Move[] = [];
  for (const { planting, days } of [...forward, ...backward]) {
    const moved = moveWithinGap(current, planting, days);
    if (!moved) continue;
    current = replacePlanting(current, moved);
    moves.push({ before: planting, after: moved });
  }
  return moves.sort((a, b) => a.after.from - b.after.from);
}

function wantedShift(planting: Planting, before: Region, after: Region, today: GardenDay): number {
  const day = dayOfYear(planting.from);
  if (day >= MIDSUMMER) return 0;
  const days = Math.round(shiftBetween(before, after, day));
  if (days >= 0) return days;
  const earliest = gardenDay(yearOf(today), earliestPlantingDay(firstMonth(plantById(planting.plantId))));
  // Wer bewusst früher plant, etwa unter Vlies, behält seinen Termin.
  return Math.min(0, Math.max(days, earliest - planting.from, today - planting.from));
}

function moveWithinGap(garden: Garden, planting: Planting, days: number): Planting | undefined {
  const { id, bedId, area, from, to } = planting;
  const others = occupantsOf(garden, bedId, area).filter((other) => other.id !== id);
  const gap = gapAround(from, others);
  if (!gap) return undefined;
  const possible = days < 0 ? Math.max(days, gap.from - from) : Math.min(days, gap.to - to);
  if (possible === 0 || Math.sign(possible) !== Math.sign(days)) return undefined;
  return { ...planting, from: from + possible, to: isOpenEnded(to) ? to : to + possible };
}

function firstMonth({ calendar }: Plant): number {
  const [month] = calendar.plantOut ?? calendar.sow ?? calendar.sowAgain ?? [1];
  return month;
}
