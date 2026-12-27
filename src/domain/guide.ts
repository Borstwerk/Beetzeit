import { plantById, kindOf } from './catalog';
import { handlingOf, type PlantingDepth, type Start } from './catalog/handling';
import { careJobFor } from './care';
import { firstFeedingGuide, laterPotFeeding, secondFeedingGuide } from './feedingGuide';
import { woodyJobFor, type WoodyChore } from './woodyPlants';
import { COVER_HELPS_UNTIL, firstStartMonth } from './cover';
import { dayOfYear, lastDayOf, monthName } from './calendar';
import { CELL_CM, plantCount } from './garden';
import { FROST_SENSITIVE_FROM } from './region';
import type { Task } from './season';
import { countedText } from './countedText';
import type { Bed, BedCover, Plant, Planting, Spacing } from './types';

/** Eine Aufgabe, Schritt für Schritt erklärt für Leute ohne Vorwissen. */
export interface Guide {
  readonly needs: readonly string[];
  readonly steps: readonly string[];
  readonly caution?: string;
  /** Leer: Erfahrungswerte ohne Beleg. */
  readonly sources: readonly string[];
}

const LAST_FROST_DAY = lastDayOf(5);

const WATER = 'eine Gießkanne, am besten mit Brause';
const PREPARE_SOIL = 'Zieh das Unkraut heraus, lockere die Erde und harke sie glatt.';
const FILL_POT =
  'Der Topf braucht unten ein Loch, damit Wasser ablaufen kann. Füll ihn bis knapp unter den Rand mit Gemüseerde.';
const WATER_POT =
  'Im Topf trocknet die Erde schnell. Fühl an warmen Tagen täglich mit dem Finger nach und gieß, sobald sie oben trocken ist.';
const POT_SOURCE = 'cornell-kuebel';
const KEEP_MOIST =
  'Gieß vorsichtig, damit die Samen nicht wegschwimmen. Halte die Erde feucht, bis etwas Grünes zu sehen ist.';
const WATERING: Readonly<Record<Start['kind'], string>> = {
  seed: KEEP_MOIST,
  seedling: 'Gieß kräftig und in den ersten zwei Wochen immer wieder, sobald die Erde oben trocken ist.',
  piece: 'Gieß einmal kräftig. Danach reicht es, wenn die Erde nicht ganz austrocknet.',
};
const FROST_WARNING =
  'Schau auf den Wetterbericht. Ist in den nächsten Nächten Frost angesagt, warte noch ein paar Tage.';

/** Was der Schutz über dem Beet im Frühling zusätzlich verlangt. */
interface CoverHandling {
  readonly need?: string;
  readonly step: string;
  readonly source: string;
}

const COVER_HANDLING: Readonly<Record<BedCover, CoverHandling>> = {
  fleece: {
    need: 'das Vlies und ein paar Steine',
    step: 'Leg das Vlies locker darüber, damit die Pflanzen darunter wachsen können, und beschwer den Rand mit Steinen. Spätestens Anfang Juni nimmst du es an einem trüben Tag wieder ab.',
    source: 'lwg-vlies',
  },
  coldFrame: {
    step: 'Schließ den Deckel über Nacht. Scheint die Sonne, stell ihn tagsüber auf, sonst wird es darunter zu heiß. Sind die Nächte warm, bleibt er offen.',
    source: 'gartenjournal-fruehbeet',
  },
  greenhouse: {
    step: 'Öffne an sonnigen Tagen Tür und Fenster, auch wenn es draußen kühl ist. Über 25 Grad schadet den Pflanzen.',
    source: 'lwg-gewaechshaus',
  },
};
const COVERED_FROST_WARNING =
  'Schau auf den Wetterbericht. Ist nachts Frost angesagt, warte noch ein paar Tage oder leg zusätzlich ein Vlies über die Pflanzen.';
const NO_RAIN_INSIDE =
  'Hier regnet es nicht hinein. Sieh darum alle paar Tage nach, ob die Erde trocken ist.';

const DEPTH_STEP: Readonly<Record<PlantingDepth, string>> = {
  level: 'Setz sie so tief ein, wie sie vorher im Topf stand, und drück die Erde ringsum fest.',
  deep: 'Setz sie so tief ein, dass die untersten Blätter knapp über der Erde sind, und drück die Erde ringsum fest.',
  high: 'Setz sie nicht zu tief ein: Der Erdballen darf oben ein wenig herausschauen. Drück die Erde ringsum fest.',
  trench:
    'Setz sie in eine 15 bis 20 cm tiefe Rille und bedeck nur die Wurzeln mit Erde. Schieb später nach und nach Erde an die Stangen, dann werden sie lang und weiß.',
};

/** Nur für den Fall, dass eine Pflanze oder ein Baum eine Arbeit bekommt, die der Katalog nicht mehr kennt. */
const NO_GUIDE: Guide = { needs: [], steps: [], sources: [] };

export function guideFor(
  { kind, plantings }: Pick<Task, 'kind' | 'plantings'>,
  place: Pick<Bed, 'kind' | 'cover'> = { kind: 'ground' },
): Guide {
  const plant = plantById(plantings[0].plantId);
  switch (kind) {
    case 'sow':
    case 'plantOut':
      return startGuide(plant, plantings, place);
    case 'harvest':
    case 'bloom': {
      const { ready, caution, sources } = handlingOf(kindOf(plant));
      return { needs: [], steps: ready, ...(caution ? { caution } : {}), sources };
    }
    case 'clear':
      return clearGuide(plant, place.kind === 'pot');
    case 'feed':
      return careJobFor(plantings[0], kind) ?? secondFeedingGuide(plantings, place);
    case 'cut':
    case 'protect':
      return careJobFor(plantings[0], kind) ?? NO_GUIDE;
  }
}

export function woodyGuide(chore: WoodyChore): Guide {
  return woodyJobFor(chore) ?? NO_GUIDE;
}

function startGuide(
  plant: Plant,
  plantings: Task['plantings'],
  { kind, cover }: Pick<Bed, 'kind' | 'cover'>,
): Guide {
  const isPot = kind === 'pot';
  // Ab Juni bleibt alles offen, dann gibt es am Schutz nichts mehr zu tun.
  const covering =
    cover && dayOfYear(plantings[0].from) <= COVER_HELPS_UNTIL ? COVER_HANDLING[cover] : undefined;
  const { start, support, startHint, later, sources } = handlingOf(kindOf(plant));
  const count = plantings.reduce((sum, { area }) => sum + plantCount(plant, area), 0);
  const distance = distanceCm(plant.spacing);
  const feeding = firstFeedingGuide(plantings, { kind });
  const steps = [
    mustWaitForWarmth(plant, plantings[0]) &&
      (cover && cover !== 'fleece' ? COVERED_FROST_WARNING : FROST_WARNING),
    isPot ? FILL_POT : PREPARE_SOIL,
    ...feeding.steps,
    support?.step,
    ...placingSteps(start, count, distance),
    startHint,
    WATERING[start.kind],
    isPot && WATER_POT,
    isPot && laterPotFeeding(plantings[0]),
    covering?.step,
    cover === 'greenhouse' && NO_RAIN_INSIDE,
    later,
    // Zu dicht stehen nur Pflanzen, die in Reihen gesät sind.
    start.kind === 'seed' && start.method === 'rows' && thinningStep(distance),
  ];
  return {
    needs: [
      ...startNeeds(start, count, plant),
      ...(support ? [support.need] : []),
      ...(covering?.need ? [covering.need] : []),
      ...(isPot ? ['Gemüseerde aus dem Sack'] : []),
      ...feeding.needs,
      WATER,
    ],
    steps: steps.filter((step) => typeof step === 'string'),
    sources: [
      ...sources,
      ...feeding.sources,
      ...(isPot ? [POT_SOURCE] : []),
      ...(covering ? [covering.source] : []),
    ],
  };
}

function startNeeds(start: Start, count: number, { calendar }: Plant): string[] {
  switch (start.kind) {
    case 'seed':
      return [
        start.method === 'scatter'
          ? 'eine Tüte Samen'
          : `Samen für ${countedText(count, 'Pflanze', 'Pflanzen')}`,
      ];
    case 'piece':
      return [countedText(count, start.one, start.many), 'eine kleine Schaufel'];
    case 'seedling': {
      const { indoors } = calendar;
      const origin = indoors
        ? `gekauft oder ab ${monthName(indoors[0])} selbst auf der Fensterbank gezogen`
        : 'aus der Gärtnerei';
      return [`${countedText(count, 'junge Pflanze', 'junge Pflanzen')}, ${origin}`, 'eine kleine Schaufel'];
    }
  }
}

function placingSteps(start: Start, count: number, distance: number): string[] {
  // Eine einzelne Pflanze braucht keinen Abstand zu ihresgleichen, wohl aber Platz ringsum.
  const placing =
    count === 1
      ? 'Grab in der Mitte der Stelle ein Loch, etwas größer als der Erdballen.'
      : `Grab für jede Pflanze ein Loch, etwas größer als der Erdballen. Von Pflanze zu Pflanze sind es etwa ${distance} cm.`;
  switch (start.kind) {
    case 'seedling':
      return [
        'Stell die junge Pflanze in ihrem kleinen Topf kurz ins Wasser, bis die Erde darin nass ist. Nimm sie dann vorsichtig heraus.',
        ...(start.depth === 'trench'
          ? [`${DEPTH_STEP.trench} Von Pflanze zu Pflanze sind es etwa ${distance} cm.`]
          : [placing, DEPTH_STEP[start.depth]]),
      ];
    case 'piece':
      return [count === 1 ? start.step : `${start.step} Der Abstand beträgt etwa ${distance} cm.`];
    case 'seed':
      return sowingSteps(start, distance);
  }
}

type SeedStart = Extract<Start, { kind: 'seed' }>;

function sowingSteps({ depthCm, method }: SeedStart, distance: number): string[] {
  const depth = depthText(depthCm);
  const isOnSurface = depthCm[1] === 0;
  switch (method) {
    case 'single':
      return [`Drück etwa alle ${distance} cm einen Samen ${depth} tief in die Erde und mach das Loch zu.`];
    case 'scatter':
      return isOnSurface
        ? [
            'Streu die Samen gleichmäßig aus und drück sie nur an. Sie brauchen Licht, also keine Erde darüber.',
          ]
        : ['Streu die Samen gleichmäßig aus.', `Harke sie ${depth} tief ein und drück die Erde leicht an.`];
    case 'rows':
      return isOnSurface
        ? [
            'Streu die Samen dünn in Reihen aus und drück sie nur an. Sie brauchen Licht, also keine Erde darüber.',
          ]
        : [
            `Zieh mit einem Stock Rillen, ${depth} tief. Von Rille zu Rille sind es etwa ${distance} cm.`,
            'Streu die Samen dünn hinein, schieb Erde darüber und drück sie leicht an.',
          ];
  }
}

function thinningStep(distance: number): string {
  return `Stehen die kleinen Pflanzen dicht an dicht, zieh die schwächsten heraus, bis etwa alle ${distance} cm eine steht. So haben die übrigen genug Platz.`;
}

function clearGuide(plant: Plant, isPot: boolean): Guide {
  const usual = plant.perennial
    ? 'Grab die Pflanze mit allen Wurzeln aus.'
    : 'Hol herein, was noch gut ist, und zieh die Pflanzen dann samt Wurzeln heraus.';
  return {
    needs: ['eine kleine Schaufel oder Grabgabel'],
    steps: [
      handlingOf(kindOf(plant)).clear ?? usual,
      'Gesunde Reste kommen auf den Kompost, kranke oder schimmlige in den Restmüll.',
      isPot
        ? 'Bevor im nächsten Jahr etwas Neues hineinkommt, füll frische Erde ein. Die alte kannst du im Garten verteilen.'
        : 'Lockere die Erde ein wenig. Dann ist der Platz frei für das Nächste.',
    ],
    sources: isPot ? [POT_SOURCE] : [],
  };
}

/** Im Mai kann es nachts noch einmal frieren, danach kaum mehr. */
function mustWaitForWarmth(plant: Plant, { from }: Planting): boolean {
  return firstStartMonth(plant) >= FROST_SENSITIVE_FROM && dayOfYear(from) <= LAST_FROST_DAY;
}

/** Abstand von Pflanze zu Pflanze, wenn sie sich ihren Platz im Raster gleichmäßig teilen. */
export function distanceCm(spacing: Spacing): number {
  return 'side' in spacing ? spacing.side * CELL_CM : Math.round(CELL_CM / Math.sqrt(spacing.perCell));
}

function depthText([min, max]: readonly [number, number]): string {
  if (min === max) return `etwa ${number(min)} cm`;
  return min === 0 ? `höchstens ${number(max)} cm` : `${number(min)} bis ${number(max)} cm`;
}

function number(value: number): string {
  return value.toLocaleString('de-DE');
}
