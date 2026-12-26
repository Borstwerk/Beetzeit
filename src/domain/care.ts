import { gardenDay, yearOf } from './calendar';
import { kindOf, plantById } from './catalog';
import { careJobsOf, type CareJob } from './catalog/care';
import { localDay, type Region } from './region';
import type { CareKind, GardenDay, Planting, SeasonEventKind } from './types';

/** So lange hat eine frisch gesetzte Pflanze genug mit dem Anwachsen zu tun. */
const SETTLING_DAYS = 100;

const CARE_KINDS: readonly CareKind[] = ['cut', 'feed', 'protect'];

/** Pflegearbeit mit ihrem Termin. */
interface DueCare {
  readonly day: GardenDay;
  /** Letzter Tag, an dem es sich noch lohnt. */
  readonly until: GardenDay;
  readonly job: CareJob;
}

export function isCare(kind: SeasonEventKind): kind is CareKind {
  return CARE_KINDS.some((care) => care === kind);
}

/** Was eine Pflanzung im Jahr von `year` an Pflege braucht. */
export function careIn(planting: Planting, year: number, region: Region): DueCare[] {
  return careJobsOf(kindOf(plantById(planting.plantId)))
    .map((job) => {
      const day = gardenDay(year, localDay(region, job.start));
      return { day, until: day + job.days, job };
    })
    .filter(({ day, job }) => day < planting.to && isDue(planting, job, day));
}

/** Die Arbeit hinter einer Aufgabe – oder `undefined`, wenn sie keine Pflege ist. */
export function careJobFor({ plantId }: Planting, kind: SeasonEventKind): CareJob | undefined {
  return careJobsOf(kindOf(plantById(plantId))).find((job) => job.kind === kind);
}

function isDue({ from }: Planting, { kind, afterYears = 0 }: CareJob, day: GardenDay): boolean {
  // Vor Frost schützt man gerade das, was noch jung ist.
  if (kind === 'protect') return day > from;
  return day >= from + SETTLING_DAYS && yearOf(day) >= yearOf(from) + afterYears;
}
