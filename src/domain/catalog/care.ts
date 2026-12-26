import { dayOf } from '../calendar';
import type { CareKind, DayOfYear } from '../types';

/** Eine Arbeit, die jedes Jahr wiederkommt, erklärt für Leute ohne Vorwissen. */
export interface YearlyJob {
  /** Ab wann, im deutschen Durchschnitt. */
  readonly start: DayOfYear;
  /** So viele Tage lang lohnt es sich noch. */
  readonly days: number;
  readonly needs: readonly string[];
  readonly steps: readonly string[];
  readonly caution?: string;
  readonly sources: readonly string[];
}

/** Was eine mehrjährige Pflanze im Beet jedes Jahr braucht. */
export interface CareJob extends YearlyJob {
  readonly kind: CareKind;
  /** Erst so viele Jahre nach dem Pflanzen nötig. */
  readonly afterYears?: number;
}

const HERB_SHEET = 'lwg-2166';
const HERB_GARDEN = 'sachsen-kraeuter';
const FEEDING_SHEET = 'lwg-3201';

const SCISSORS = 'eine scharfe Gartenschere';
const COMPOST = 'reifen Kompost, aus dem Garten oder als Sack';
const TWIGS = 'Zweige von Fichte oder Tanne, sonst ein Vlies';
const CUT_ON_DRY_DAY = 'Nimm dir einen trockenen Tag. Dann heilen die Schnitte schnell.';

/** Einmal im Frühling reicht. Mehr macht die Blätter groß, aber fad. */
const HERB_FEEDING: CareJob = {
  kind: 'feed',
  start: dayOf(1, 4),
  days: 45,
  needs: [COMPOST],
  steps: [
    'Verteil den Kompost rund um die Pflanze, etwa 3 Liter auf einen Quadratmeter. Für eine einzelne Pflanze reichen zwei Hände voll.',
    'Harke ihn vorsichtig in die oberste Erde, ohne die Wurzeln zu verletzen.',
    'Das genügt für das ganze Jahr. Mit mehr Dünger schmecken Kräuter nach weniger.',
  ],
  sources: [HERB_SHEET],
};

const BERRY_FEEDING: CareJob = {
  kind: 'feed',
  start: dayOf(28, 3),
  days: 40,
  needs: [COMPOST, 'Hornmehl aus dem Gartenmarkt'],
  steps: [
    'Verteil rund um den Strauch 2 Liter Kompost, etwa so weit, wie seine Äste reichen.',
    'Streu etwa 100 g Hornmehl darüber, das sind gut zwei Hände voll. In den ersten drei Jahren reicht ein Zehntel davon.',
    'Harke beides leicht in die Erde und gieß, wenn es trocken ist.',
  ],
  caution: 'Nimm nicht mehr. Sonst wachsen viele weiche Triebe, aber wenige Beeren.',
  sources: [FEEDING_SHEET],
};

const winterCover = (steps: readonly string[], sources: readonly string[]): CareJob => ({
  kind: 'protect',
  start: dayOf(15, 11),
  days: 75,
  needs: [TWIGS],
  steps: [...steps, 'Nimm den Schutz im März an einem trüben Tag wieder weg.'],
  sources,
});

const COVER_LIGHTLY =
  'Leg die Zweige locker über die Pflanze und die Erde ringsum. Es soll noch Luft daran kommen.';

const springCut = (start: DayOfYear, steps: readonly string[]): CareJob => ({
  kind: 'cut',
  start,
  days: 35,
  needs: [SCISSORS],
  steps,
  sources: [HERB_GARDEN],
});

/** Johannisbeeren und Stachelbeeren tragen an jungen Ästen, deshalb müssen alte weichen. */
const berryBushCut = (start: DayOfYear, oldBranches: string, source: string): CareJob => ({
  kind: 'cut',
  start,
  days: 60,
  afterYears: 3,
  needs: [SCISSORS],
  steps: [
    CUT_ON_DRY_DAY,
    oldBranches,
    'Lass dafür drei bis vier kräftige junge Triebe stehen, die unten aus der Erde kommen. Die übrigen neuen schneidest du ebenfalls unten ab.',
    'Schneide heraus, was nach innen wächst oder sehr dicht steht. In die Mitte soll Licht fallen.',
  ],
  sources: [source],
});

const RED_CURRANT_CUT = berryBushCut(
  dayOf(1, 8),
  'Such die drei bis vier ältesten Äste. Sie sind dunkel und stark verzweigt. Schneide sie knapp über der Erde ab.',
  'lwg-3165',
);
const BLACK_CURRANT_CUT = berryBushCut(
  dayOf(1, 8),
  'Schneide alle Äste, die älter als drei Jahre sind, knapp über der Erde ab. Du erkennst sie an der dunklen Rinde und den vielen Verzweigungen.',
  'lwg-3165',
);
const GOOSEBERRY_CUT = berryBushCut(
  dayOf(1, 9),
  'Such die drei ältesten Äste. Sie sind dunkel und stark verzweigt. Schneide sie knapp über der Erde ab.',
  'lwg-3167',
);

/** Kennung der Pflanze im Katalog → Arbeiten, jede Art höchstens einmal im Jahr. */
const CARE: Readonly<Record<string, readonly CareJob[]>> = {
  liebstoeckel: [HERB_FEEDING],
  estragon: [HERB_FEEDING, winterCover([COVER_LIGHTLY], [HERB_GARDEN])],
  gewuerzfenchel: [winterCover([COVER_LIGHTLY], [HERB_GARDEN])],
  schnittlauch: [
    {
      ...HERB_FEEDING,
      steps: [
        'Verteil den Kompost rund um die Pflanze, zwei Hände voll reichen. Harke ihn leicht ein.',
        'Schnittlauch hat mehr Hunger als andere Kräuter. Gib ihm auch nach jedem großen Schnitt etwas flüssigen Dünger oder Hornmehl.',
      ],
    },
  ],
  thymian: [HERB_FEEDING],
  salbei: [
    HERB_FEEDING,
    springCut(dayOf(25, 3), [
      'Warte, bis kein starker Frost mehr angesagt ist.',
      'Schneide die Triebe kräftig zurück, etwa auf eine Handbreit. Salbei treibt auch aus alten, harten Ästen wieder aus.',
      'So bleibt er dicht und wird unten nicht kahl.',
    ]),
  ],
  rosmarin: [
    HERB_FEEDING,
    {
      kind: 'protect',
      start: dayOf(25, 10),
      days: 60,
      needs: [
        'einen hellen, kühlen Raum ohne Frost, zum Beispiel Treppenhaus oder Garage mit Fenster',
        TWIGS,
      ],
      steps: [
        'Rosmarin im Topf holst du vor dem ersten Frost herein. Gieß ihn im Winter nur wenig und düng ihn nicht.',
        'Steht er im Beet, kannst du ihn ausgraben und in einen Topf setzen.',
        'Muss er draußen bleiben, pack ihn dick mit Zweigen oder Vlies ein. In kalten Gegenden reicht das oft nicht.',
        'Ab Mitte Mai darf er wieder ins Freie.',
      ],
      sources: [HERB_SHEET, HERB_GARDEN],
    },
  ],
  oregano: [HERB_FEEDING],
  minze: [HERB_FEEDING],
  zitronenmelisse: [HERB_FEEDING],
  pimpinelle: [HERB_FEEDING],
  sauerampfer: [HERB_FEEDING],
  lavendel: [
    {
      kind: 'cut',
      start: dayOf(5, 8),
      days: 35,
      needs: [SCISSORS],
      steps: [
        'Warte, bis er verblüht ist.',
        'Schneide alle verblühten Stiele ab und kürze die Zweige um etwa ein Drittel.',
        'Schneide nur so tief, dass unten noch grüne Blätter bleiben. Aus kahlem, altem Holz wächst kaum etwas nach.',
        'Im Frühling nach dem letzten Frost kürzt du ihn noch einmal um ein bis zwei Drittel. Auch dann bleibt unten Grün stehen.',
      ],
      sources: ['sachsen-lavendel'],
    },
    winterCover([COVER_LIGHTLY], [HERB_GARDEN]),
  ],
  bergbohnenkraut: [
    springCut(dayOf(25, 3), [
      'Schneide die Spitzen der Triebe ein wenig zurück.',
      'Lass unten genug Grün stehen, daraus wächst es neu.',
    ]),
  ],
  erdbeere: [
    {
      kind: 'cut',
      start: dayOf(1, 8),
      days: 25,
      needs: ['eine Schere'],
      steps: [
        'Warte, bis du die letzte Erdbeere gepflückt hast.',
        'Schneide die alten Blätter ab. Das kleine Herz in der Mitte, aus dem die neuen Blätter kommen, muss stehen bleiben.',
        'Möchtest du aus den langen Trieben mit den kleinen Pflanzen neue Erdbeeren ziehen, setz sie vorher um.',
        'Lockere die Erde ringsum ganz flach und gieß, wenn es trocken ist.',
      ],
      sources: ['lwg-3182'],
    },
    {
      kind: 'feed',
      start: dayOf(1, 8),
      days: 25,
      needs: ['Hornmehl aus dem Gartenmarkt'],
      steps: [
        'Streu nach der Ernte 30 bis 45 g Hornmehl auf jeden Quadratmeter, das ist etwa eine Hand voll.',
        'Harke es leicht in die Erde und gieß danach.',
        'Jetzt bilden die Pflanzen die Blüten für das nächste Jahr.',
      ],
      sources: ['lwg-3182'],
    },
  ],
  rhabarber: [
    {
      kind: 'feed',
      start: dayOf(5, 3),
      days: 45,
      needs: [COMPOST, 'Hornmehl aus dem Gartenmarkt'],
      steps: [
        'Verteil etwa 3 Liter Kompost rund um die Pflanze.',
        'Streu 75 g Hornmehl dazu, das sind knapp zwei Hände voll, und harke beides leicht ein.',
        'Gib nach der letzten Ernte Ende Juni noch einmal so viel Hornmehl. Rhabarber hat großen Hunger.',
        'Kommen ab Mai dicke Stiele mit Blüten, schneide sie ganz unten ab. Sie kosten die Pflanze Kraft.',
      ],
      sources: ['lwg-2176'],
    },
  ],
  gruenspargel: [
    {
      kind: 'feed',
      start: dayOf(25, 6),
      days: 30,
      needs: [COMPOST, 'Hornmehl aus dem Gartenmarkt'],
      steps: [
        'Hör Ende Juni mit dem Ernten auf.',
        'Verteil Kompost und etwas Hornmehl zwischen den Pflanzen und harke beides flach ein.',
        'Lass das grüne Kraut jetzt wachsen. Es sammelt Kraft für das nächste Jahr.',
      ],
      sources: ['gartenjournal-spargel-duengen'],
    },
    {
      kind: 'cut',
      start: dayOf(5, 11),
      days: 60,
      needs: [SCISSORS],
      steps: [
        'Warte, bis das Kraut ganz gelb ist.',
        'Schneide es knapp über der Erde ab und räum es weg. So bleiben keine Krankheiten im Beet.',
      ],
      sources: ['gartenjournal-spargel'],
    },
  ],
  himbeere: [
    BERRY_FEEDING,
    {
      kind: 'cut',
      start: dayOf(1, 8),
      days: 60,
      needs: [SCISSORS, 'Handschuhe'],
      steps: [
        CUT_ON_DRY_DAY,
        'Schneide alle Triebe, an denen Beeren hingen, ganz unten ab. Sie tragen nicht noch einmal.',
        'Lass auf einem Meter 8 bis 12 kräftige grüne Triebe stehen. Die schwachen und krummen kommen auch weg.',
        'An den grünen wachsen im nächsten Sommer die Beeren.',
      ],
      caution:
        'Steht auf dem Schild „Herbsthimbeere“, lass jetzt alles stehen. Die schneidest du erst Ende Februar, dann alle Triebe ganz unten.',
      sources: ['lwg-3168'],
    },
  ],
  brombeere: [
    BERRY_FEEDING,
    {
      kind: 'cut',
      start: dayOf(5, 10),
      days: 45,
      needs: [SCISSORS, 'feste Handschuhe'],
      steps: [
        CUT_ON_DRY_DAY,
        'Schneide alle Triebe, an denen Beeren hingen, ganz unten ab.',
        'Lass die vier bis fünf kräftigsten neuen Triebe stehen und binde sie wie einen Fächer am Draht fest. Den Rest schneidest du unten ab.',
        'Kürze die kleinen Seitentriebe daran auf etwa 3 cm. Dort wachsen im nächsten Sommer die Beeren.',
      ],
      sources: ['lwg-3171'],
    },
    {
      ...winterCover(
        [
          'Ist es bei dir im Winter oft kälter als 15 Grad unter null, stell Matten aus Schilf oder Zweige vor die Triebe.',
          'In milderen Gegenden brauchst du nichts zu tun. Hak die Aufgabe einfach ab.',
        ],
        ['lwg-3171'],
      ),
      needs: ['Matten aus Schilf oder Zweige von Tannen'],
    },
  ],
  johannisbeere: [BERRY_FEEDING, RED_CURRANT_CUT],
  schwarze_johannisbeere: [BERRY_FEEDING, BLACK_CURRANT_CUT],
  stachelbeere: [BERRY_FEEDING, GOOSEBERRY_CUT],
  heidelbeere: [
    {
      kind: 'feed',
      start: dayOf(10, 4),
      days: 40,
      needs: ['Dünger für Heidelbeeren oder Rhododendren'],
      steps: [
        'Streu den Dünger rund um den Strauch, so viel, wie auf der Packung steht.',
        'Gieß danach, am besten mit Regenwasser. Leitungswasser enthält in vielen Gegenden zu viel Kalk.',
      ],
      caution: 'Nimm keinen Kompost und keinen Mist. Darin ist Kalk, den verträgt die Heidelbeere nicht.',
      sources: ['lwg-3163'],
    },
  ],
};

export function careJobsOf(catalogId: string): readonly CareJob[] {
  return CARE[catalogId] ?? [];
}
