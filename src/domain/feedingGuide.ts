import { plantById } from './catalog';
import { firstDressing, isFedYearly, secondDressing, totalDressing } from './feeding';
import type { Guide } from './guide';
import type { Bed, Planting } from './types';

type FeedingGuide = Pick<Guide, 'needs' | 'steps' | 'sources'>;

const COMPOST = 'reifer Kompost, aus dem Garten oder als Sack';
const HORN = 'Hornmehl aus dem Gartenmarkt';
const LIQUID = 'flüssiger Gemüsedünger';
const GRAMS_PER_HANDFUL = 40;
const LITRES_PER_HANDFUL = 0.25;
const PINCH_GRAMS = 10;

const FRESH_RAISED_BED =
  'Hast du das Hochbeet erst in diesem Jahr gefüllt, brauchst du hier noch keinen Dünger.';
const NO_LATE_FEEDING = 'Dünge nach Ende August nicht mehr. Dann wirkt es für dieses Jahr zu spät.';

const NOTHING: FeedingGuide = { needs: [], steps: [], sources: [] };

/** Der Dünger, der beim Säen oder Pflanzen gleich mit in die Erde kommt. */
export function firstFeedingGuide(plantings: readonly Planting[], place: Pick<Bed, 'kind'>): FeedingGuide {
  const { compost, horn } = totalDressing(plantings.map((planting) => firstDressing(planting, place)));
  if (compost + horn === 0) return NOTHING;
  const parts = [
    ...(compost > 0 ? [`${litresText(compost)} Kompost`] : []),
    ...(horn > 0 ? [`höchstens ${gramsText(horn)}`] : []),
  ];
  return {
    needs: [...(compost > 0 ? [COMPOST] : []), ...(horn > 0 ? [HORN] : [])],
    steps: [
      `Verteil ${parts.join(' und ')} auf der Fläche und harke alles flach ein.`,
      [
        ...(compost > 0 ? ['Liegt hier in diesem Jahr schon Kompost, lass ihn weg.'] : []),
        ...(horn > 0 ? ['Ist deine Erde dunkel und krümelig, reicht die Hälfte vom Hornmehl.'] : []),
        ...(place.kind === 'raised' ? [FRESH_RAISED_BED] : []),
      ].join(' '),
    ],
    sources: [
      ...(compost > 0 ? ['lwg-1204'] : []),
      ...(horn > 0 ? ['lwg-2202'] : []),
      ...(place.kind === 'raised' ? ['lwg-hochbeet'] : []),
    ],
  };
}

/** Im Topf reicht der Dünger aus dem Sack nur für den Anfang. Für Hungriges gibt es dafür eine eigene Aufgabe. */
export function laterPotFeeding(planting: Planting): string | undefined {
  const plant = plantById(planting.plantId);
  if (!isFedYearly(plant) || plant.category === 'herb' || plant.demand !== 'medium') return undefined;
  return 'Steht die Pflanze länger als sechs Wochen im Topf, gib ihr danach alle zwei bis drei Wochen flüssigen Gemüsedünger ins Gießwasser.';
}

/** Der zweite Dünger für Hungriges. */
export function secondFeedingGuide(
  plantings: readonly Planting[],
  { kind }: Pick<Bed, 'kind'>,
): FeedingGuide {
  if (kind === 'pot') {
    return {
      needs: [LIQUID, 'eine Gießkanne'],
      steps: [
        'Misch den Dünger ins Gießwasser, so viel wie auf der Flasche steht, und gieß damit auf die Erde, nicht über die Blätter.',
        'Wiederhol das alle zwei bis drei Wochen. Der Dünger aus der frischen Erde reicht nur für den Anfang.',
        'Ende August hörst du damit auf.',
      ],
      sources: ['innsbruck-gemuese', 'lwg-2105'],
    };
  }
  const { horn } = totalDressing(plantings.map(secondDressing));
  return {
    needs: [HORN],
    steps: [
      `Streu höchstens ${gramsText(horn)} rund um die Pflanzen. Ist deine Erde dunkel und krümelig, reicht die Hälfte.`,
      'Harke es vorsichtig in die oberste Erde, ohne die Wurzeln zu verletzen, und gieß danach.',
      ...(kind === 'raised' ? [FRESH_RAISED_BED] : []),
      NO_LATE_FEEDING,
    ],
    sources: ['lwg-2202', ...(kind === 'raised' ? ['lwg-hochbeet'] : [])],
  };
}

/** „80 g Hornmehl (zwei Hände voll)“, denn kaum jemand hat eine Waage im Garten. */
function gramsText(grams: number): string {
  if (grams < PINCH_GRAMS) return 'eine Prise Hornmehl';
  const rounded = Math.round(grams / 10) * 10;
  return `${rounded.toLocaleString('de-DE')} g Hornmehl (${handfuls(grams / GRAMS_PER_HANDFUL)})`;
}

function litresText(litres: number): string {
  if (litres < 1) return handfuls(litres / LITRES_PER_HANDFUL);
  const rounded = Math.round(litres * 2) / 2;
  return `${rounded.toLocaleString('de-DE')} Liter`;
}

function handfuls(count: number): string {
  if (count < 0.75) return 'eine halbe Hand voll';
  const whole = Math.round(count);
  return whole === 1 ? 'eine Hand voll' : `${whole} Hände voll`;
}
