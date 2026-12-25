import { yearOf } from './calendar';
import { isOpenEnded, occupantsOf, replacePlanting } from './garden';
import { isDone } from './progress';
import { gapAround } from './schedule';
import { startKind } from './season';
import type { Garden, GardenDay, Planting } from './types';

/** Eine geplante Pflanzung und wohin sie rückt. */
export interface Move {
  readonly before: Planting;
  readonly after: Planting;
}

/**
 * Rückt, was noch nicht im Beet ist, um so viele Tage wie gewünscht. Reicht der Platz nicht, rückt eine Pflanzung
 * nur so weit, wie die Lücke es erlaubt.
 */
export function movePlanned(
  garden: Garden,
  today: GardenDay,
  wantedDays: (planting: Planting) => number,
): Move[] {
  const planned = garden.plantings
    .filter(({ from }) => from > today)
    // Was schon früher als geplant in die Erde kam, rückt nicht mehr.
    .filter((planting) => !isDone(planting, startKind(planting), yearOf(planting.from)))
    .map((planting) => ({ planting, days: wantedDays(planting) }));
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

function moveWithinGap(garden: Garden, planting: Planting, days: number): Planting | undefined {
  const { id, bedId, area, from, to } = planting;
  const others = occupantsOf(garden, bedId, area).filter((other) => other.id !== id);
  const gap = gapAround(from, others);
  if (!gap) return undefined;
  const possible = days < 0 ? Math.max(days, gap.from - from) : Math.min(days, gap.to - to);
  if (possible === 0 || Math.sign(possible) !== Math.sign(days)) return undefined;
  return { ...planting, from: from + possible, to: isOpenEnded(to) ? to : to + possible };
}
