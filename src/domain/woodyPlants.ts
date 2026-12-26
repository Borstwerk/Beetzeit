import { DAYS_PER_YEAR, gardenDay, yearOf } from './calendar';
import type { YearlyJob } from './catalog/care';
import { WOODY_PLANTS } from './catalog/woodyPlants';
import { localDay, type Region } from './region';
import type { DayOfYear, Garden, GardenDay, SiteThing, WoodyKind, WoodyWork } from './types';

type KnownPlant = SiteThing & { readonly plant: WoodyKind };

/** Eine Arbeit an allen Bäumen oder Hecken derselben Art. */
export interface WoodyChore {
  readonly kind: 'woody';
  readonly work: WoodyWork;
  readonly day: GardenDay;
  /** Letzter Tag, an dem es sich noch lohnt. */
  readonly until: GardenDay;
  readonly plants: readonly [KnownPlant, ...KnownPlant[]];
}

export function isKnownPlant(thing: SiteThing): thing is KnownPlant {
  return thing.plant !== undefined;
}

export function woodyJobFor({ plants, work }: Pick<WoodyChore, 'plants' | 'work'>): YearlyJob | undefined {
  return WOODY_PLANTS[plants[0].plant].jobs[work];
}

/** Alles, was im Jahr an Bäumen und Hecken zu tun ist, nach Datum sortiert. */
export function woodyChoresIn({ site }: Pick<Garden, 'site'>, year: number, region: Region): WoodyChore[] {
  const plants = (site?.things ?? []).filter(isKnownPlant);
  return [...new Set(plants.map(({ plant }) => plant))]
    .flatMap((kind) => {
      const [first, ...others] = plants.filter(({ plant }) => plant === kind);
      return first ? choresFor([first, ...others], year, region) : [];
    })
    .sort((a, b) => a.day - b.day);
}

/** Verpasst, aber noch sinnvoll. Danach steht es erst im nächsten Jahr wieder an. */
export function overdueWoodyChores(
  garden: Pick<Garden, 'site'>,
  before: GardenDay,
  today: GardenDay,
  region: Region,
): WoodyChore[] {
  return woodyChoresIn(garden, yearOf(today), region).filter(
    (chore) => chore.day < before && chore.day < today && today <= chore.until && !isWoodyChoreDone(chore),
  );
}

export function isWoodyChoreDone({ plants, work, day }: WoodyChore): boolean {
  return plants.every(({ done }) => done?.some((mark) => mark.kind === work && mark.year === yearOf(day)));
}

/** Hakt die Arbeit an allem ab, was sie betrifft, oder nimmt den Haken wieder weg. */
export function withWoodyChoreDone(garden: Garden, { plants, work, day }: WoodyChore, done: boolean): Garden {
  const { site } = garden;
  if (!site) return garden;
  const year = yearOf(day);
  const marked = (thing: SiteThing): SiteThing => {
    if (!plants.some(({ id }) => id === thing.id)) return thing;
    const others = (thing.done ?? []).filter((mark) => mark.kind !== work || mark.year !== year);
    return { ...thing, done: done ? [...others, { kind: work, year }] : others };
  };
  return { ...garden, site: { ...site, things: site.things.map(marked) } };
}

/** Alles vor heute gilt als erledigt, so wie `withPastDone` bei Pflanzungen. */
export function withPastWoodyChoresDone(garden: Garden, today: GardenDay, region: Region): Garden {
  return woodyChoresIn(garden, yearOf(today), region)
    .filter(({ day }) => day < today)
    .reduce((current, chore) => withWoodyChoreDone(current, chore, true), garden);
}

/** Blüte und Ernte, wie sie in dieser Gegend üblich sind. */
export function woodyDates(kind: WoodyKind, region: Region): { bloom?: DayOfYear; harvest?: DayOfYear } {
  const { blossom, jobs } = WOODY_PLANTS[kind];
  return {
    ...(blossom ? { bloom: localDay(region, blossom.start) } : {}),
    ...(jobs.harvest ? { harvest: localDay(region, jobs.harvest.start) } : {}),
  };
}

/** Was für die Ernte fehlen könnte – oder `undefined`, wenn der Baum allein trägt. */
export function partnerAdvice(things: readonly SiteThing[], kind: WoodyKind): string | undefined {
  const { name, many, partner = 'never' } = WOODY_PLANTS[kind];
  if (partner === 'never') return undefined;
  if (things.filter((thing) => thing.plant === kind).length > 1) {
    return `${many} helfen sich gegenseitig, aber nur, wenn es verschiedene Sorten sind.`;
  }
  return partner === 'always'
    ? `Ein ${name} allein trägt meist keine Früchte. In der Nähe muss noch einer blühen, aber eine andere Sorte. Oft steht der schon beim Nachbarn.`
    : `Viele ${many} tragen auch allein. Trägt deiner trotz vieler Blüten kaum, hilft ein zweiter einer anderen Sorte in der Nähe.`;
}

function choresFor(plants: WoodyChore['plants'], year: number, region: Region): WoodyChore[] {
  const { jobs } = WOODY_PLANTS[plants[0].plant];
  return (Object.keys(jobs) as WoodyWork[]).flatMap((work) => {
    const job = jobs[work];
    if (!job) return [];
    const day = gardenDay(year, Math.min(localDay(region, job.start), DAYS_PER_YEAR));
    return [{ kind: 'woody', work, day, until: day + job.days, plants }];
  });
}
