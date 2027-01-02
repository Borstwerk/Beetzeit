import { DAYS_PER_YEAR, dayOf, lastDayOf } from '../calendar';
import type { HedgeKind } from '../types';
import { careJobsOf, type YearlyJob } from './care';
import { handlingOf } from './handling';
import { BERRIES } from './plants/berries';
import type { WoodyPlant } from './woodyPlant';

const EVERY_SHRUB = 'Geh die Hecke entlang und mach das bei jedem Strauch.';

/** Eine Beerenhecke braucht dasselbe wie der einzelne Strauch im Beet, nur öfter. */
function berryHedge(plantId: string, names: Pick<WoodyPlant, 'name' | 'many' | 'fruits'>): WoodyPlant {
  const berry = BERRIES.find(({ id }) => id === plantId);
  if (!berry?.calendar.harvest) throw new Error(`Keine Beere: ${plantId}`);
  const [firstMonth, lastMonth] = berry.calendar.harvest;
  const { ready, caution, sources } = handlingOf(plantId);
  const start = dayOf(15, firstMonth);
  const harvest: YearlyJob = {
    start,
    days: lastDayOf(lastMonth) - start,
    needs: ['eine Schüssel oder einen kleinen Eimer'],
    steps: ready,
    ...(caution ? { caution } : {}),
    sources,
  };
  const care = careJobsOf(plantId).map((job) => [job.kind, forWholeHedge(job)] as const);
  const { accent: fruitColor } = berry.growth;
  return {
    ...names,
    bedPlant: plantId,
    ...(fruitColor ? { fruitColor } : {}),
    jobs: { ...Object.fromEntries(care), harvest },
  };
}

/** Mit dem Jahr endet auch die Frist, danach steht die Arbeit im neuen Jahr wieder an. */
function forWholeHedge({ start, days, needs, steps, caution, sources }: YearlyJob): YearlyJob {
  return {
    start,
    days: Math.min(days, DAYS_PER_YEAR - start),
    needs,
    steps: [EVERY_SHRUB, ...steps],
    ...(caution ? { caution } : {}),
    sources,
  };
}

interface Trimming {
  readonly tool?: string;
  /** Was nur für diese Hecke gilt. */
  readonly steps: readonly string[];
  readonly sources: readonly string[];
}

/** Ende Juni sind die meisten Jungvögel ausgeflogen und die neuen Triebe ausgewachsen. */
const trimming = ({ tool = 'eine Heckenschere', steps, sources }: Trimming): YearlyJob => ({
  start: dayOf(24, 6),
  days: 40,
  needs: [tool, 'Handschuhe'],
  steps: [
    'Sieh zuerst nach, ob ein Vogel in der Hecke brütet. Dann warte, bis die Jungen ausgeflogen sind.',
    'Nimm dir einen Tag mit Wolken. In praller Sonne werden die frischen Schnitte leicht braun.',
    'Schneide nur ab, was in diesem Jahr neu gewachsen ist.',
    'Lass die Hecke unten etwas breiter als oben. Dann bekommt sie überall Licht und bleibt unten dicht.',
    ...steps,
  ],
  caution:
    'Kräftig zurückschneiden darfst du Hecken nur von Oktober bis Ende Februar, weil sonst Vögel brüten.',
  sources: [...sources, 'berlin-hecken', 'bnatschg-39'],
});

/** Hecken im Garten: zum Naschen oder als grüne Wand. */
export const HEDGES: Readonly<Record<HedgeKind, WoodyPlant>> = {
  redCurrant: berryHedge('johannisbeere', {
    name: 'Johannisbeerhecke',
    many: 'Johannisbeerhecken',
    fruits: 'Rote Johannisbeeren',
  }),
  blackCurrant: berryHedge('schwarze_johannisbeere', {
    name: 'Schwarze Johannisbeerhecke',
    many: 'Schwarze Johannisbeerhecken',
    fruits: 'Schwarze Johannisbeeren',
  }),
  gooseberry: berryHedge('stachelbeere', {
    name: 'Stachelbeerhecke',
    many: 'Stachelbeerhecken',
    fruits: 'Stachelbeeren',
  }),
  raspberry: berryHedge('himbeere', {
    name: 'Himbeerhecke',
    many: 'Himbeerhecken',
    fruits: 'Himbeeren',
  }),
  blackberry: berryHedge('brombeere', {
    name: 'Brombeerhecke',
    many: 'Brombeerhecken',
    fruits: 'Brombeeren',
  }),
  thuja: {
    name: 'Thujahecke',
    many: 'Thujahecken',
    jobs: {
      cut: trimming({
        steps: ['Schneide nie bis ins Braune hinein. Dort wächst nichts nach, und die Lücke bleibt.'],
        sources: ['gartenjournal-thuja'],
      }),
    },
  },
  cherryLaurel: {
    name: 'Kirschlorbeerhecke',
    many: 'Kirschlorbeerhecken',
    jobs: {
      cut: trimming({
        tool: 'eine Gartenschere. Eine elektrische Heckenschere zerreißt die großen Blätter',
        steps: ['Reicht dir das nicht, schneide im September noch einmal nach.'],
        sources: ['gartenjournal-kirschlorbeer'],
      }),
    },
    hint: 'Kirschlorbeer ist giftig, auch die Beeren. Achte auf kleine Kinder.',
  },
  privet: {
    name: 'Ligusterhecke',
    many: 'Ligusterhecken',
    jobs: {
      cut: trimming({
        steps: ['Sie wächst schnell. Schneide Ende August noch einmal nach, danach nicht mehr.'],
        sources: ['gartenjournal-liguster'],
      }),
    },
    hint: 'Von den schwarzen Beeren kann einem schlecht werden. Achte auf kleine Kinder.',
  },
  hornbeam: {
    name: 'Hainbuchenhecke',
    many: 'Hainbuchenhecken',
    jobs: { cut: trimming({ steps: [], sources: [] }) },
  },
};
