import { seedLifeOf, seedState, type SeedState } from '../domain/seeds';
import type { SeedPacket } from '../domain/types';
import { countedText } from './wording';

/** Von wann die Samen sind und wie weit sie reichen. */
export function packetText({ year, plants }: SeedPacket): string {
  return plants === undefined
    ? `von ${year}`
    : `von ${year}, für ${countedText(plants, 'Pflanze', 'Pflanzen')}`;
}

/** Ob die Samen noch zu gebrauchen sind. */
export function packetAdvice(packet: SeedPacket, currentYear: number): string {
  const lastYear = lastYearOf(packet);
  const advice: Readonly<Record<SeedState, string>> = {
    good: 'Noch gut.',
    test:
      lastYear === undefined
        ? 'Lieber vorher testen.'
        : `Lieber vorher testen. Halten höchstens bis ${lastYear}.`,
    old: 'Zu alt. Kauf besser neue.',
  };
  return advice[seedState(packet, currentYear)];
}

function lastYearOf({ plantId, year }: SeedPacket): number | undefined {
  const life = seedLifeOf(plantId);
  return life && year + life.years[1];
}

/** So findet man heraus, ob ältere Samen noch etwas taugen. */
export const SEED_TEST =
  'Leg zehn Samen auf nasses Küchenpapier, deck sie mit Folie zu und halt alles warm und feucht. ' +
  'Wächst nach ein bis zwei Wochen aus mindestens fünf etwas heraus, kannst du sie säen. Sonst kauf neue. ' +
  'Manche Pflanzen brauchen bis zu vier Wochen.';
