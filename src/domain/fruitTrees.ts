import { DAYS_PER_YEAR, gardenDay, yearOf } from './calendar';
import type { YearlyJob } from './catalog/care';
import { FRUIT_TREES } from './catalog/fruitTrees';
import { localDay, type Region } from './region';
import type { DayOfYear, FruitTreeKind, Garden, GardenDay, SiteThing, TreeWork } from './types';

export type FruitThing = SiteThing & { readonly fruit: FruitTreeKind };

/** Eine Arbeit an allen Obstbäumen derselben Art. */
export interface TreeChore {
  readonly kind: 'tree';
  readonly work: TreeWork;
  readonly day: GardenDay;
  /** Letzter Tag, an dem es sich noch lohnt. */
  readonly until: GardenDay;
  readonly trees: readonly [FruitThing, ...FruitThing[]];
}

export function isFruitTree(thing: SiteThing): thing is FruitThing {
  return thing.fruit !== undefined;
}

export function treeJobFor({ trees, work }: Pick<TreeChore, 'trees' | 'work'>): YearlyJob | undefined {
  return FRUIT_TREES[trees[0].fruit].jobs[work];
}

/** Alles, was im Jahr an den Obstbäumen zu tun ist, nach Datum sortiert. */
export function treeChoresIn({ site }: Pick<Garden, 'site'>, year: number, region: Region): TreeChore[] {
  const trees = (site?.things ?? []).filter(isFruitTree);
  return [...new Set(trees.map(({ fruit }) => fruit))]
    .flatMap((kind) => {
      const [first, ...others] = trees.filter(({ fruit }) => fruit === kind);
      return first ? choresFor([first, ...others], year, region) : [];
    })
    .sort((a, b) => a.day - b.day);
}

/** Verpasst, aber noch sinnvoll. Danach steht es erst im nächsten Jahr wieder an. */
export function overdueTreeChores(
  garden: Pick<Garden, 'site'>,
  before: GardenDay,
  today: GardenDay,
  region: Region,
): TreeChore[] {
  return treeChoresIn(garden, yearOf(today), region).filter(
    (chore) => chore.day < before && chore.day < today && today <= chore.until && !isTreeChoreDone(chore),
  );
}

export function isTreeChoreDone({ trees, work, day }: TreeChore): boolean {
  return trees.every(({ done }) => done?.some((mark) => mark.kind === work && mark.year === yearOf(day)));
}

/** Hakt die Arbeit an all ihren Bäumen ab oder nimmt den Haken wieder weg. */
export function withTreeChoreDone(garden: Garden, { trees, work, day }: TreeChore, done: boolean): Garden {
  const { site } = garden;
  if (!site) return garden;
  const year = yearOf(day);
  const marked = (thing: SiteThing): SiteThing => {
    if (!trees.some(({ id }) => id === thing.id)) return thing;
    const others = (thing.done ?? []).filter((mark) => mark.kind !== work || mark.year !== year);
    return { ...thing, done: done ? [...others, { kind: work, year }] : others };
  };
  return { ...garden, site: { ...site, things: site.things.map(marked) } };
}

/** Alles vor heute gilt als erledigt, so wie `withPastDone` bei Pflanzungen. */
export function withPastTreeChoresDone(garden: Garden, today: GardenDay, region: Region): Garden {
  return treeChoresIn(garden, yearOf(today), region)
    .filter(({ day }) => day < today)
    .reduce((current, chore) => withTreeChoreDone(current, chore, true), garden);
}

/** Blüte und Ernte, wie sie in dieser Gegend üblich sind. */
export function treeDates(fruit: FruitTreeKind, region: Region): { bloom: DayOfYear; harvest?: DayOfYear } {
  const { blossom, jobs } = FRUIT_TREES[fruit];
  return {
    bloom: localDay(region, blossom.start),
    ...(jobs.harvest ? { harvest: localDay(region, jobs.harvest.start) } : {}),
  };
}

/** Was für die Ernte fehlen könnte – oder `undefined`, wenn der Baum allein trägt. */
export function partnerAdvice(things: readonly SiteThing[], fruit: FruitTreeKind): string | undefined {
  const { name, many, partner } = FRUIT_TREES[fruit];
  if (partner === 'never') return undefined;
  if (things.filter((thing) => thing.fruit === fruit).length > 1) {
    return `${many} helfen sich gegenseitig, aber nur, wenn es verschiedene Sorten sind.`;
  }
  return partner === 'always'
    ? `Ein ${name} allein trägt meist keine Früchte. In der Nähe muss noch einer blühen, aber eine andere Sorte. Oft steht der schon beim Nachbarn.`
    : `Viele ${many} tragen auch allein. Trägt deiner trotz vieler Blüten kaum, hilft ein zweiter einer anderen Sorte in der Nähe.`;
}

function choresFor(trees: TreeChore['trees'], year: number, region: Region): TreeChore[] {
  const { jobs } = FRUIT_TREES[trees[0].fruit];
  return (Object.keys(jobs) as TreeWork[]).flatMap((work) => {
    const job = jobs[work];
    if (!job) return [];
    const day = gardenDay(year, Math.min(localDay(region, job.start), DAYS_PER_YEAR));
    return [{ kind: 'tree', work, day, until: day + job.days, trees }];
  });
}
