import { dayOf } from '../calendar';
import type { DayOfYear, FruitTreeKind, TreeWork } from '../types';
import type { YearlyJob } from './care';

/** Zeitspanne im deutschen Durchschnitt. */
interface Span {
  readonly start: DayOfYear;
  readonly days: number;
}

/** Ob ein zweiter Baum derselben Obstart in der Nähe blühen muss. */
type PartnerNeed = 'always' | 'dependsOnVariety' | 'never';

/** Ein Obstbaum mit allem, was im Jahr an ihm geschieht. */
export interface FruitTree {
  readonly name: string;
  readonly many: string;
  readonly fruits: string;
  /** `color` fehlt, wo die Blüte niemandem auffällt. */
  readonly blossom: Span & { readonly color?: string };
  readonly fruitColor: string;
  readonly partner: PartnerNeed;
  readonly jobs: Readonly<Partial<Record<TreeWork, YearlyJob>>>;
  /** Was sonst zu wissen ist, zum Beispiel warum eine Arbeit fehlt. */
  readonly hint?: string;
}

const SAW = 'eine scharfe Gartenschere und für dicke Äste eine Säge mit feinen Zähnen';
const COMPOST = 'reifen Kompost, aus dem Garten oder als Sack';
const LADDER = 'Stell die Leiter fest auf und lass sie jemanden halten. Steig nicht in den Baum.';
const BIRDS = 'Sieh vorher nach, ob ein Vogel im Baum brütet. Dann warte, bis die Jungen ausgeflogen sind.';

const CUT_INWARD =
  'Schneide heraus, was tot ist, nach innen wächst oder steil nach oben steht. Durch die Krone soll Licht fallen.';
const CUT_CLEANLY =
  'Schneide immer direkt dort, wo der Ast aus dem dickeren Ast kommt. Bleibt ein Stück stehen, fault es.';
const CUT_LITTLE =
  'Nimm lieber jedes Jahr wenig weg als einmal viel. Sonst treibt der Baum im nächsten Jahr viele dünne Ruten statt Früchte.';

const springCut = (span: Span, sources: readonly string[]): YearlyJob => ({
  ...span,
  needs: [SAW],
  steps: ['Nimm dir einen trockenen Tag ohne Frost.', CUT_INWARD, CUT_CLEANLY, CUT_LITTLE],
  caution: LADDER,
  sources,
});

const cutAfterHarvest = (span: Span, sources: readonly string[]): YearlyJob => ({
  ...span,
  needs: [SAW],
  steps: [
    'Schneide, sobald alles geerntet ist. Im Sommer heilen die Schnitte besser als im Winter.',
    BIRDS,
    'Nimm dir einen trockenen Tag.',
    CUT_INWARD,
    CUT_CLEANLY,
    CUT_LITTLE,
  ],
  caution: LADDER,
  sources,
});

const feeding = (hornMeal: string): YearlyJob => ({
  start: dayOf(28, 3),
  days: 40,
  needs: [COMPOST, 'Hornmehl aus dem Gartenmarkt'],
  steps: [
    'Verteil 4 Liter Kompost rund um den Stamm, auf einem Kreis von etwa einem Meter.',
    `Streu ${hornMeal} Hornmehl darüber. In den ersten drei Jahren reicht ein Zehntel davon.`,
    'Harke beides leicht in die Erde und gieß, wenn es trocken ist.',
    'Ein großer, alter Baum verträgt fünfmal so viel. Verteil es dann unter der ganzen Krone.',
  ],
  caution: 'Nimm nicht mehr. Sonst wachsen viele weiche Triebe, aber wenige Früchte.',
  sources: ['lwg-3201'],
});
const CORE_FRUIT_FEEDING = feeding('etwa 85 g');
const STONE_FRUIT_FEEDING = feeding('etwa 120 g');

const LIFT_TEST =
  'Heb eine Frucht an und dreh sie leicht. Löst sie sich mit dem Stiel, ist sie reif. Sonst warte noch eine Woche.';
const TASTE_TEST = 'Probier eine Frucht. Schmeckt sie süß und löst sich leicht vom Ast, kannst du ernten.';

const harvest = (span: Span, steps: readonly string[], sources: readonly string[]): YearlyJob => ({
  ...span,
  needs: ['einen Korb oder Eimer'],
  steps,
  caution: LADDER,
  sources,
});

/** Blüte und Ernte sind Mittelwerte, gemessen oder aus Merkblättern, siehe docs/PFLANZENDATEN.md. */
export const FRUIT_TREES: Readonly<Record<FruitTreeKind, FruitTree>> = {
  apple: {
    name: 'Apfelbaum',
    many: 'Apfelbäume',
    fruits: 'Äpfel',
    blossom: { start: dayOf(24, 4), days: 17, color: '#fbe6ec' },
    fruitColor: '#c8372d',
    partner: 'always',
    jobs: {
      cut: springCut({ start: dayOf(20, 2), days: 54 }, ['lwg-3164', 'sachsen-apfelschnitt']),
      feed: CORE_FRUIT_FEEDING,
      harvest: harvest(
        { start: dayOf(1, 9), days: 60 },
        [
          'Wann es so weit ist, hängt vom Baum ab: Manche Äpfel sind schon im August reif, andere erst im Oktober.',
          LIFT_TEST,
          'Ernte in zwei bis drei Runden, jeweils nach gut einer Woche. Nicht alle werden zugleich reif.',
          'Äpfel, die erst im Oktober reifen, halten kühl und dunkel gelagert oft bis in den Winter.',
        ],
        ['lwg-3162', 'dwd-obst'],
      ),
    },
  },
  pear: {
    name: 'Birnbaum',
    many: 'Birnbäume',
    fruits: 'Birnen',
    blossom: { start: dayOf(17, 4), days: 15, color: '#fdfcf6' },
    fruitColor: '#b9b04a',
    partner: 'always',
    jobs: {
      cut: springCut({ start: dayOf(20, 2), days: 54 }, ['lwg-3164', 'sachsen-apfelschnitt']),
      feed: CORE_FRUIT_FEEDING,
      harvest: harvest(
        { start: dayOf(8, 9), days: 45 },
        [
          'Ernte Birnen, wenn das Grün der Schale heller und gelblich wird. Sie dürfen dann noch hart sein.',
          LIFT_TEST,
          'Leg sie im Haus hin, dort werden sie weich. Sieh jeden Tag nach, denn das geht schnell.',
        ],
        ['lwg-3152', 'dwd-obst'],
      ),
    },
  },
  sweetCherry: {
    name: 'Süßkirschbaum',
    many: 'Süßkirschbäume',
    fruits: 'Süßkirschen',
    blossom: { start: dayOf(15, 4), days: 16, color: '#ffffff' },
    fruitColor: '#7c1524',
    partner: 'always',
    jobs: {
      cut: cutAfterHarvest({ start: dayOf(15, 7), days: 45 }, ['lwg-3164', 'sachsen-apfelschnitt']),
      feed: STONE_FRUIT_FEEDING,
      harvest: harvest(
        { start: dayOf(22, 6), days: 30 },
        [
          TASTE_TEST,
          'Pflück die Kirschen mit Stiel, dann halten sie länger.',
          'Regnet es viel, ernte bald. Reife Kirschen platzen sonst auf.',
        ],
        ['lwg-3160', 'dwd-obst'],
      ),
    },
  },
  sourCherry: {
    name: 'Sauerkirschbaum',
    many: 'Sauerkirschbäume',
    fruits: 'Sauerkirschen',
    blossom: { start: dayOf(20, 4), days: 14, color: '#ffffff' },
    fruitColor: '#b3182b',
    partner: 'dependsOnVariety',
    jobs: {
      cut: cutAfterHarvest({ start: dayOf(1, 8), days: 40 }, ['lwg-3164', 'sachsen-apfelschnitt']),
      feed: STONE_FRUIT_FEEDING,
      harvest: harvest(
        { start: dayOf(4, 7), days: 30 },
        [
          'Warte, bis die Kirschen dunkelrot sind. Sauer bleiben sie auch dann.',
          'Pflück sie am besten in eine Schüssel, sie sind weich und saftig.',
        ],
        ['lwg-3160', 'dwd-obst'],
      ),
    },
  },
  plum: {
    name: 'Pflaumenbaum',
    many: 'Pflaumenbäume',
    fruits: 'Pflaumen',
    blossom: { start: dayOf(15, 4), days: 14, color: '#fdfdf8' },
    fruitColor: '#4b3a78',
    partner: 'dependsOnVariety',
    jobs: {
      cut: cutAfterHarvest({ start: dayOf(20, 9), days: 35 }, ['lwg-3164', 'sachsen-apfelschnitt']),
      feed: STONE_FRUIT_FEEDING,
      harvest: harvest(
        { start: dayOf(25, 8), days: 40 },
        [
          'Wann es so weit ist, hängt vom Baum ab: Manche Pflaumen sind schon im Juli reif, andere erst im September.',
          'Warte nicht nur auf die blaue Farbe, die kommt früh. Reif sind sie, wenn sie auf Druck etwas nachgeben und süß schmecken.',
        ],
        ['lwg-3160', 'dwd-obst'],
      ),
    },
    hint: 'Das gilt auch für Zwetschge, Mirabelle und Reneklode.',
  },
  peach: {
    name: 'Pfirsichbaum',
    many: 'Pfirsichbäume',
    fruits: 'Pfirsiche',
    blossom: { start: dayOf(28, 3), days: 16, color: '#f2a5bd' },
    fruitColor: '#e58a5a',
    partner: 'never',
    jobs: {
      cut: {
        start: dayOf(20, 2),
        days: 40,
        needs: ['eine scharfe Gartenschere'],
        steps: [
          'Schneide jedes Jahr. Pfirsiche wachsen nur an Trieben vom letzten Jahr, alte tragen nicht mehr.',
          'Kürze die Triebe, die im letzten Sommer Früchte hatten, bis kurz vor einen jungen Trieb.',
          'Lass junge Triebe stehen, an denen dicke, runde Knospen sitzen. Daraus werden Blüten.',
          CUT_INWARD,
        ],
        caution: LADDER,
        sources: ['gartenjournal-pfirsich'],
      },
      feed: STONE_FRUIT_FEEDING,
      harvest: harvest(
        { start: dayOf(5, 8), days: 25 },
        [
          'Drück ganz leicht auf eine Frucht. Gibt sie nach und duftet, ist sie reif.',
          'Sieh jeden Tag nach. Reife Pfirsiche halten nur kurz.',
        ],
        ['lwg-3160'],
      ),
    },
  },
  apricot: {
    name: 'Aprikosenbaum',
    many: 'Aprikosenbäume',
    fruits: 'Aprikosen',
    blossom: { start: dayOf(25, 3), days: 16, color: '#f9dfe4' },
    fruitColor: '#eba03c',
    partner: 'never',
    jobs: {
      cut: cutAfterHarvest({ start: dayOf(10, 8), days: 40 }, ['gartenjournal-aprikose']),
      feed: STONE_FRUIT_FEEDING,
      harvest: harvest(
        { start: dayOf(15, 7), days: 30 },
        [
          'Warte, bis die Aprikosen kräftig orange sind und auf leichten Druck nachgeben.',
          'Pflück sie vorsichtig, sie bekommen schnell braune Stellen.',
        ],
        ['gartenjournal-aprikose'],
      ),
    },
  },
  quince: {
    name: 'Quittenbaum',
    many: 'Quittenbäume',
    fruits: 'Quitten',
    blossom: { start: dayOf(27, 4), days: 16, color: '#fbeaee' },
    fruitColor: '#dfc234',
    partner: 'never',
    jobs: {
      cut: springCut({ start: dayOf(25, 2), days: 25 }, ['lwg-3154']),
      feed: {
        start: dayOf(20, 3),
        days: 40,
        needs: [COMPOST],
        steps: [
          'Verteil 4 Liter Kompost rund um den Stamm, auf einem Kreis von etwa einem Meter.',
          'Harke ihn leicht in die Erde und gieß, wenn es trocken ist.',
        ],
        sources: ['lwg-3154', 'lwg-3201'],
      },
      harvest: harvest(
        { start: dayOf(28, 9), days: 35 },
        [
          'Ernte, wenn die Schale von Grün nach Gelb wechselt. Spätestens vor dem ersten starken Frost müssen alle ab.',
          'Die meisten Quitten schmecken erst gekocht. Reib vorher den Flaum mit einem Tuch ab.',
        ],
        ['lwg-3154'],
      ),
    },
  },
  walnut: {
    name: 'Walnussbaum',
    many: 'Walnussbäume',
    fruits: 'Walnüsse',
    blossom: { start: dayOf(1, 5), days: 30 },
    fruitColor: '#7f9a4a',
    partner: 'dependsOnVariety',
    jobs: {
      harvest: {
        start: dayOf(20, 9),
        days: 40,
        needs: ['einen Korb', 'Gummihandschuhe, denn die grüne Schale färbt die Hände schwarz'],
        steps: [
          'Reife Nüsse fallen von selbst. Sammle sie möglichst jeden Tag auf.',
          'Mach mit einer Bürste ab, was noch von der grünen Schale daran hängt.',
          'Breite sie in einer Schicht luftig und trocken aus und wende sie täglich. Nach 2 bis 6 Wochen sind sie trocken.',
        ],
        caution: 'Iss keine schimmligen Nüsse, sie sind giftig.',
        sources: ['lwg-3191'],
      },
    },
    hint: 'Schneiden musst du ihn nicht. Stört ein Ast, nimm ihn im Juli oder August weg, dann heilt es am besten.',
  },
};
