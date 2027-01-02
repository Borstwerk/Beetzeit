import { needsWater, type Absence, type TripProblem } from '../domain/absence';
import type { Crop } from '../domain/kitchen';
import { groundOf, type Ground } from '../domain/watering';

/** Ein Handgriff vor der Abreise: was zu tun ist und warum. */
export interface Preparation {
  readonly title: string;
  readonly text: string;
}

export const TRIP_PROBLEM: Readonly<Record<TripProblem, string>> = {
  past: 'Der Tag deiner Abreise ist schon vorbei.',
  backTooEarly: 'Deine Rückkehr muss nach der Abreise liegen.',
  tooLong: 'Beetzeit rechnet höchstens ein Jahr voraus.',
};

const WEEDS: Preparation = {
  title: 'Zupf das Unkraut heraus.',
  text: 'Es trinkt deinen Pflanzen sonst das Wasser weg.',
};
const COVER_SOIL: Preparation = {
  title: 'Deck die Erde ab.',
  text: 'Streu eine dünne Schicht Stroh oder trockenen Rasenschnitt zwischen die Pflanzen. Dann bleibt es darunter länger feucht.',
};
const WATER_WELL: Preparation = {
  title: 'Gieß am Tag der Abreise alles gründlich.',
  text: 'Wie viel jedes Beet braucht, steht unten auf dem Zettel.',
};
const SHADE: Preparation = {
  title: 'Stell die Töpfe zusammen in den Schatten.',
  text: 'Dort trocknet die Erde langsamer. Was zu schwer ist, bleibt stehen.',
};
const OPEN_WINDOW: Preparation = {
  title: 'Lass im Gewächshaus ein Fenster offen.',
  text: 'Sonst wird es an sonnigen Tagen viel zu heiß.',
};

/** Ohne Nachbarn. Länger als eine Woche hält davon nur der Schlauch mit Uhr. */
export const WITHOUT_HELP: readonly string[] = [
  'Für Beete gibt es Schläuche mit einer Uhr am Wasserhahn, die von selbst gießen. Probier sie ein paar Tage vorher aus.',
  'Töpfe kannst du für höchstens eine Woche in Schalen mit Wasser stellen. Länger nicht, sonst faulen die Wurzeln. Lavendel verträgt das gar nicht.',
  'Bist du nur ein paar Tage weg, genügt bei vielen Pflanzen gründliches Gießen vor der Abreise.',
];

/** Die Ratschläge richten sich danach, was im Garten steht und wie warm es wird. */
export function preparationsFor({ ripeBefore, tended }: Absence): Preparation[] {
  const thirsty = tended.filter(needsWater);
  const hasGround = (ground: Ground): boolean => thirsty.some(({ bed }) => groundOf(bed) === ground);
  const isWarm = thirsty.some(({ watering }) => watering.season !== 'winter');
  return [
    ...(ripeBefore.length > 0 ? [harvestFirst(ripeBefore)] : []),
    ...(isWarm && (hasGround('bed') || hasGround('greenhouse')) ? [WEEDS, COVER_SOIL] : []),
    ...(isWarm && hasGround('pot') ? [SHADE] : []),
    ...(isWarm && hasGround('greenhouse') ? [OPEN_WINDOW] : []),
    ...(thirsty.length > 0 ? [WATER_WELL] : []),
  ];
}

function harvestFirst(crops: readonly Crop[]): Preparation {
  return {
    title: 'Ernte, was reif ist.',
    text: `Dann verdirbt nichts: ${crops.map(({ name }) => name).join(', ')}.`,
  };
}
