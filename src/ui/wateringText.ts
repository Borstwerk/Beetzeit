import { countedText } from '../domain/countedText';
import type { Bed, Plant } from '../domain/types';
import {
  groundOf,
  LITRES_PER_SQUARE_METRE,
  type Ground,
  type WateringPlan,
  type WateringSeason,
} from '../domain/watering';

const CAN_LITRES = 10;

export const GROUND_LABEL: Readonly<Record<Ground, string>> = {
  bed: 'Im Beet',
  greenhouse: 'Im Gewächshaus',
  pot: 'In Töpfen',
};

type Rhythm = Readonly<Record<WateringSeason, string>>;

/** Wie oft, im Beet. Die Angaben für den Sommer stammen aus dem Biogarten-Leitfaden. */
const BED_RHYTHM: Rhythm = {
  summer:
    'Bei großer Hitze alle zwei Tage, bei normalem Sommerwetter etwa alle fünf Tage. Hat es kräftig geregnet, setz aus.',
  mild: 'Jetzt reicht meist der Regen. Gieß, was du frisch gesät oder gepflanzt hast, und alles andere erst nach einer trockenen Woche.',
  winter: 'Im Winter musst du nicht gießen. Die Erde ist feucht genug.',
};
const POT_RHYTHM: Rhythm = {
  summer: 'Fühl jeden Tag nach. An heißen Tagen brauchen Töpfe oft täglich Wasser.',
  mild: 'Fühl alle paar Tage nach und gieß, sobald die Erde oben trocken ist.',
  winter:
    'Gieß nur an frostfreien Tagen ein wenig, wenn die Erde ganz trocken ist und noch etwas darin wächst.',
};
/** Dort zählt wie im Topf nur das Nachfühlen. */
const GREENHOUSE_RHYTHM: Rhythm = {
  ...POT_RHYTHM,
  summer:
    'Fühl jeden zweiten Tag nach. Hier regnet es nicht hinein, darum kommt alles Wasser von dir. Lüfte nach dem Gießen, dann trocknen die Blätter schnell.',
};
const RHYTHM: Readonly<Record<Ground, Rhythm>> = {
  bed: BED_RHYTHM,
  greenhouse: GREENHOUSE_RHYTHM,
  pot: POT_RHYTHM,
};
const CHECK: Readonly<Record<'bed' | 'pot', string>> = {
  bed: 'Grab mit der Hand ein kleines Loch. Ist die Erde eine Handbreit tief noch feucht, brauchst du nicht zu gießen.',
  pot: 'Steck einen Finger in die Erde. Ist sie noch feucht, brauchst du nicht zu gießen.',
};
const HOW_IN_BED = [
  'Gieß am Morgen. Abends bleibt alles lange nass, das mögen Schnecken und Pilze.',
  'Gieß auf die Erde und nicht über die Blätter.',
  'Verteil das Wasser auf zwei Runden mit einer Stunde Pause. So sickert es ein, statt wegzulaufen.',
];
const HOW_IN_POT = [
  'Gieß am Morgen und auf die Erde, nicht über die Blätter.',
  'Gieß langsam, bis unten etwas Wasser herausläuft.',
  'Schütte weg, was danach im Untersetzer steht. Sonst faulen die Wurzeln.',
];

const STONES_DRY_FAST =
  'In den Pflanzsteinen ist wenig Erde, sie trocknet schneller als im Beet. Fühl dort öfter nach.';

interface WateringTexts {
  readonly check: string;
  readonly rhythm: string;
  readonly amount: string | undefined;
  readonly how: readonly string[];
  readonly stones: string | undefined;
  readonly thirsty: string | undefined;
  readonly frugal: string | undefined;
}

export function wateringTexts(
  plan: WateringPlan,
  place: Pick<Bed, 'kind' | 'cover' | 'stoneFields'>,
): WateringTexts {
  const isPot = place.kind === 'pot';
  const { season, thirsty, frugal } = plan;
  return {
    check: CHECK[isPot ? 'pot' : 'bed'],
    rhythm: RHYTHM[groundOf(place)][season],
    amount: isPot || season === 'winter' ? undefined : amountText(plan),
    how: isPot ? HOW_IN_POT : HOW_IN_BED,
    stones: place.stoneFields && season !== 'winter' ? STONES_DRY_FAST : undefined,
    thirsty: thirsty.length > 0 ? `Immer durstig: ${namesOf(thirsty)}. Lass sie nie austrocknen.` : undefined,
    frugal:
      frugal.length > 0 && !isPot
        ? `Kommt mit wenig aus: ${namesOf(frugal)}. Gieß hier nur, wenn es lange trocken war.`
        : undefined,
  };
}

/** Ob heute Wasser nötig ist, in zwei Sätzen: nachfühlen und wie oft. */
export function wateringAdvice(season: WateringSeason, place: Pick<Bed, 'kind' | 'cover'>): string {
  const rhythm = RHYTHM[groundOf(place)][season];
  return season === 'winter' ? rhythm : `${CHECK[place.kind === 'pot' ? 'pot' : 'bed']} ${rhythm}`;
}

function amountText({ litres, isPlanted }: WateringPlan): string {
  const place = isPlanted ? 'Was hier gerade wächst, braucht' : 'Das ganze Beet braucht';
  return `${place} auf einmal etwa ${litres} Liter, also ${cansText(litres)}. Das sind ${LITRES_PER_SQUARE_METRE} Liter auf jeden Quadratmeter. Weniger kommt gar nicht bei den Wurzeln an.`;
}

export function cansText(litres: number): string {
  if (litres < CAN_LITRES) return 'eine nicht ganz volle Gießkanne';
  return countedText(Math.round(litres / CAN_LITRES), 'große Gießkanne', 'große Gießkannen');
}

function namesOf(plants: readonly Plant[]): string {
  return plants.map(({ name }) => name).join(', ');
}
