import { DAYS_PER_YEAR, dayOfYear } from '../../domain/calendar';
import { startOf, type Region } from '../../domain/region';
import type { DayOfYear, GardenDay } from '../../domain/types';

/** Was im Garten gerade los ist, jeweils von 0 (nichts) bis 1 (viel). */
export interface Liveliness {
  readonly bees: number;
  readonly butterflies: number;
  /** Blütenblätter der Obstbäume ringsum. */
  readonly petals: number;
  /** Herbstlaub von den Bäumen ringsum. */
  readonly leaves: number;
  readonly snow: number;
  readonly heat: number;
}

/** Stellen in `NATURE_SEASONS`. */
const FIRST_SPRING = 1;
const FULL_SPRING = 2;
const EARLY_SUMMER = 3;
const HIGH_SUMMER = 4;
const EARLY_AUTUMN = 6;
const FULL_AUTUMN = 7;
const WINTER = 9;
/** So lange dauert es, bis etwas voll da oder ganz vorbei ist. */
const TRANSITION_DAYS = 10;
const LAST_SNOW: DayOfYear = 50;

/** Richtet sich nach der Natur in der Region: Wo der Frühling früher kommt, fliegen auch die Bienen früher. */
export function lifeAt(region: Region, day: GardenDay): Liveliness {
  const now = dayOfYear(day);
  const start = (season: number): DayOfYear => startOf(region, season);
  const between = (from: DayOfYear, to: DayOfYear): number =>
    Math.min(1, Math.max(0, Math.min(now - from, to - now) / TRANSITION_DAYS));
  return {
    bees: between(start(FIRST_SPRING), start(FULL_AUTUMN)),
    butterflies: between(start(FULL_SPRING), start(FULL_AUTUMN)),
    petals: between(start(FULL_SPRING), start(EARLY_SUMMER)),
    leaves: between(start(FULL_AUTUMN), start(WINTER) + 2 * TRANSITION_DAYS),
    snow: Math.max(
      between(start(WINTER) + 2 * TRANSITION_DAYS, DAYS_PER_YEAR + TRANSITION_DAYS),
      between(-TRANSITION_DAYS, LAST_SNOW),
    ),
    heat: between(start(HIGH_SUMMER), start(EARLY_AUTUMN)),
  };
}
