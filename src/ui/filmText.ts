import type { BedGroup } from '../domain/bedGroup';
import { formatDay } from '../domain/calendar';
import { plantById } from '../domain/catalog';
import { eventsBetween, tasksFrom } from '../domain/season';
import type { GardenDay } from '../domain/types';
import type { Chapter, Moment, MomentKind, YearFilm } from '../domain/yearFilm';
import { taskText } from './wording';

/** Ein Satz im Film: klein, worum es geht, und groß, was geschieht. */
export interface Caption {
  readonly kicker: string;
  readonly text: string;
}

/** Was nach dem letzten Bild stehen bleibt. */
export interface Closing {
  readonly title: string;
  readonly lines: readonly string[];
}

export const EXAMPLE_CLOSING: Closing = {
  title: 'So kann dein Jahr aussehen.',
  lines: ['Das war ein Beispiel. Leg dein eigenes Beet an, und Beetzeit plant damit das ganze Jahr.'],
};

/** Nach dem Auspacken. Dass die Änderungen beim Beschenkten bleiben, soll niemand erst ausprobieren müssen. */
export function giftClosingFrom(name: string): Closing {
  return {
    title: 'Jetzt ist er deiner.',
    lines: [
      `Ändere, was du magst, ${name || 'wer ihn dir geschenkt hat,'} sieht davon nichts.`,
      'Heb die Datei gut auf: Mit ihr öffnest du deinen Garten wieder.',
    ],
  };
}

const KICKER: Readonly<Record<MomentKind, string>> = {
  start: 'Kommt in die Erde',
  bloom: 'Blüht jetzt',
  harvest: 'Zum ersten Mal reif',
};
/** Mehr liest niemand, während sich das Bild bewegt. */
const NAMES_SHOWN = 3;

/** Ein Satz je Abschnitt. Der Film beginnt mit seinem Titel. */
export function captionsFor(
  { chapters }: Pick<YearFilm, 'chapters'>,
  title: Caption,
): (Caption | undefined)[] {
  return chapters.map(({ moment }: Chapter, index) => (index === 0 ? title : moment && captionFor(moment)));
}

function captionFor({ kind, plantIds }: Moment): Caption {
  const names = plantIds.map((id) => plantById(id).name);
  const isTooLong = names.length > NAMES_SHOWN;
  const shown = isTooLong ? [...names.slice(0, NAMES_SHOWN - 1), 'noch mehr'] : names;
  return { kicker: KICKER[kind], text: listText(shown) };
}

/** „Möhre, Salat und Erbse“ */
function listText(names: readonly string[]): string {
  const last = names.at(-1) ?? '';
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} und ${last}` : last;
}

/** Nach dem Staunen soll klar sein, was als Erstes zu tun ist und wann es etwas zu essen gibt. */
export function closingFor({ year, events }: BedGroup, today: GardenDay): Closing {
  const ahead = tasksFrom(eventsBetween(events, today, Infinity)).filter(({ kind }) => kind !== 'bloom');
  const [next] = ahead;
  if (!next) return { title: 'Das war dein Jahr.', lines: [`So ist ${year} alles gewachsen.`] };
  const isUnderway = events.some(({ day }) => day < today);
  const harvest = ahead.find(({ kind }) => kind === 'harvest');
  const harvestLine =
    harvest &&
    `Die ${isUnderway ? 'nächste' : 'erste'} Ernte kommt etwa am ${formatDay(harvest.day)}: ${plantById(harvest.plantings[0].plantId).name}.`;
  return {
    title: isUnderway ? 'Das ist dein Jahr.' : 'Das wird dein Jahr.',
    lines: [
      `${beginning(next.day, today, isUnderway)}: ${taskText(next)}.`,
      ...(harvestLine && harvest !== next ? [harvestLine] : []),
    ],
  };
}

function beginning(day: GardenDay, today: GardenDay, isUnderway: boolean): string {
  const when = day === today ? 'heute' : `am ${formatDay(day)}`;
  if (isUnderway) return `Als Nächstes, ${when}`;
  return `${when.charAt(0).toUpperCase()}${when.slice(1)} geht es los`;
}
