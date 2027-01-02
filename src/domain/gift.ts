import { yearOf } from './calendar';
import { asRecord, asText, damaged, optional, parseJson } from './file/fields';
import { gardenContent, readGardenContent, readPhotoContent, type Photos } from './gardenFile';
import { notesOf, signedBy } from './gardenNotes';
import { readRegion, type Region } from './region';
import type { Garden } from './types';

const FORMAT = 'beetzeit-geschenk';
const VERSION = 1;
/** Die Kennung wird Teil von Namen im Browserspeicher. */
const ID = /^[a-z0-9]{1,64}$/;
export const MAX_GIFT_NAME = 60;
export const MAX_GIFT_WORDS = 1000;

/** Ein ganzer Garten zum Weitergeben, mit ein paar Worten dazu. */
export interface Gift {
  readonly id: string;
  /** Alle drei dürfen leer sein. */
  readonly to: string;
  readonly from: string;
  readonly words: string;
  readonly garden: Garden;
  readonly photos: Photos;
  /** Fehlt, wenn die Gegend nicht verraten werden soll. */
  readonly region?: Region;
}

/**
 * Was vom Garten mitgeht, einzeln aufgezählt: Kommt später ein Feld dazu, bleibt es erst einmal zu Hause. Tagebuch und
 * eigene Aufgaben sind persönlich und gehen nur auf Wunsch mit, die Samen liegen weiter im Schrank des Schenkenden.
 */
export function gardenToGive(garden: Garden, from: string, withDiary: boolean): Garden {
  const { beds, plantings, site, ownPlants, journal, ownTasks } = garden;
  const notes = signedBy(from, notesOf(garden));
  return {
    beds,
    plantings,
    ...(site ? { site } : {}),
    ...(ownPlants ? { ownPlants } : {}),
    ...(notes.length > 0 ? { notes } : {}),
    ...(withDiary && journal ? { journal } : {}),
    ...(withDiary && ownTasks ? { ownTasks } : {}),
  };
}

export function writeGift({ garden, photos, ...rest }: Gift): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, ...rest, garden: gardenContent(garden, photos) });
}

/** Liest ein Geschenk und prüft jedes Feld, denn die Datei kann von überall kommen. */
export function readGift(text: string): Gift {
  const file = asRecord(parseJson(text));
  if (file.format !== FORMAT || file.version !== VERSION) throw damaged();
  const id = asText(file.id);
  if (!ID.test(id)) throw damaged();
  return {
    id,
    to: asLine(file.to, MAX_GIFT_NAME),
    from: asLine(file.from, MAX_GIFT_NAME),
    words: asLine(file.words, MAX_GIFT_WORDS),
    garden: readGardenContent(file.garden),
    photos: readPhotoContent(file.garden),
    ...optional('region', file.region, asRegion),
  };
}

/** Womit sich der Garten zeigt: das Jahr, in dem etwas wächst, und darin das vollste Beet. */
export function showpiece(
  { beds, plantings }: Garden,
  wantedYear: number,
): { readonly bedId: string; readonly year: number } | undefined {
  const years = [...new Set(plantings.map(({ from }) => yearOf(from)))].sort((a, b) => a - b);
  const year = years.findLast((candidate) => candidate <= wantedYear) ?? years[0];
  if (year === undefined) return undefined;
  const countIn = (bedId: string): number =>
    plantings.filter((planting) => planting.bedId === bedId && yearOf(planting.from) === year).length;
  const [fullest] = beds.toSorted((a, b) => countIn(b.id) - countIn(a.id));
  return fullest && { bedId: fullest.id, year };
}

/** Anders als ein Pflichtfeld darf so eine Zeile leer sein. */
function asLine(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') throw damaged();
  return value.slice(0, maxLength);
}

function asRegion(value: unknown): Region {
  const region = readRegion(JSON.stringify(value));
  if (!region) throw damaged();
  return region;
}
