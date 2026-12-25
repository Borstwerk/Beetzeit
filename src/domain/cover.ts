import { dayOf, lastDayOf } from './calendar';
import { FROST_SENSITIVE_FROM, SOIL_IS_WORKABLE } from './region';
import type { BedCover, DayOfYear, Plant } from './types';

/** Wie viele Tage früher es unter einem Schutz losgeht, siehe docs/PFLANZENDATEN.md. */
export interface HeadStart {
  /** Für alles, was etwas Frost verträgt, etwa Salat und Radieschen. */
  readonly hardy: number;
  /** Für alles, was keinen Frost verträgt, etwa Tomaten. */
  readonly tender: number;
  /** Früher darf Frostempfindliches auch unter diesem Schutz nicht ins Beet. */
  readonly tenderFrom: DayOfYear;
}

export const HEAD_START: Readonly<Record<BedCover, HeadStart>> = {
  fleece: { hardy: 14, tender: 7, tenderFrom: dayOf(1, 5) },
  coldFrame: { hardy: 21, tender: 14, tenderFrom: dayOf(25, 4) },
  greenhouse: { hardy: 28, tender: 21, tenderFrom: dayOf(15, 4) },
};

/** Danach ist es draußen warm genug, der Schutz bringt keinen Vorsprung mehr. */
export const COVER_HELPS_UNTIL = lastDayOf(5);
/** Gurken, Kürbisse und Zucchini nehmen schon kühle Nächte übel, nicht erst Frost. */
const SENSITIVE_TO_COLD = 'kuerbis';

/** Zieht einen Pflanztag im Frühling so weit vor, wie der Schutz es für diese Pflanze erlaubt. */
export function withHeadStart(plant: Plant, cover: BedCover | undefined, day: DayOfYear): DayOfYear {
  if (!cover || day > COVER_HELPS_UNTIL || plant.perennial || plant.family === SENSITIVE_TO_COLD) return day;
  const { hardy, tender, tenderFrom } = HEAD_START[cover];
  const isTender = firstStartMonth(plant) >= FROST_SENSITIVE_FROM;
  const earliest = isTender ? tenderFrom : SOIL_IS_WORKABLE;
  return Math.max(Math.min(day, earliest), day - (isTender ? tender : hardy));
}

/** Der Monat, ab dem die Pflanze im Freien ins Beet darf. */
export function firstStartMonth({ calendar }: Plant): number {
  const [month] = calendar.plantOut ?? calendar.sow ?? calendar.sowAgain ?? [1];
  return month;
}
