import { toIsoDate } from './calendar';
import { readBed, readSite } from './file/beds';
import {
  GardenFileError,
  asEntries,
  asList,
  asRecord,
  asText,
  damaged,
  optional,
  parseJson,
  requireUnique,
} from './file/fields';
import {
  readGardenNote,
  readJournalEntry,
  readOwnTask,
  readSeedPacket,
  writeJournalEntry,
  writeOwnTask,
} from './file/notes';
import { catalogIds, readOwnPlant, readPlanting } from './file/plants';
import { isOpenEnded } from './garden';
import { notesOf } from './gardenNotes';
import { journalOf } from './journal';
import { ownPlantsOf, withOwnPlant } from './ownPlants';
import { ownTasksOf } from './ownTasks';
import { seedPacketsOf } from './seeds';
import type { Garden, Planting } from './types';

const FORMAT = 'beetzeit';
const VERSION = 1;
/** Etwas anderes als ein Bild kommt nicht in die Seite. */
const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;

/** Fotos nach Kennung, jedes als `data:`-Adresse. */
export type Photos = Readonly<Record<string, string>>;

/** Garten als lesbares JSON, für den Browserspeicher und, samt Fotos, für die Sicherungsdatei. */
export function writeGarden(garden: Garden, photos: Photos = {}): string {
  return JSON.stringify(gardenContent(garden, photos), null, 1);
}

export function gardenContent(garden: Garden, photos: Photos): object {
  return {
    format: FORMAT,
    version: VERSION,
    beds: garden.beds,
    ...(garden.site ? { site: garden.site } : {}),
    ...unlessEmpty('ownPlants', ownPlantsOf(garden)),
    plantings: garden.plantings.map(writePlanting),
    ...unlessEmpty('journal', journalOf(garden).map(writeJournalEntry)),
    ...unlessEmpty('ownTasks', ownTasksOf(garden).map(writeOwnTask)),
    ...unlessEmpty('seeds', seedPacketsOf(garden)),
    ...unlessEmpty('notes', notesOf(garden)),
    ...(Object.keys(photos).length > 0 ? { photos } : {}),
  };
}

function writePlanting(planting: Planting): object {
  return {
    ...planting,
    from: toIsoDate(planting.from),
    to: isOpenEnded(planting.to) ? null : toIsoDate(planting.to),
  };
}

function unlessEmpty(key: string, list: readonly object[]): object {
  return list.length > 0 ? { [key]: list } : {};
}

/** Liest einen Garten und prüft jedes Feld, denn die Datei kann von überall kommen. */
export function readGarden(text: string): Garden {
  return readGardenContent(parseJson(text));
}

export function readGardenContent(content: unknown): Garden {
  const file = asRecord(content);
  if (file.format !== FORMAT) throw new GardenFileError('Das ist keine Sicherung von Beetzeit.');
  if (file.version !== VERSION) {
    throw new GardenFileError('Die Sicherung stammt aus einer neueren Version von Beetzeit.');
  }
  const beds = asList(file.beds).map(readBed);
  if (beds.length === 0) throw new GardenFileError('Die Sicherung enthält kein Beet.');
  const bedsById = new Map(beds.map((bed) => [bed.id, bed]));
  const ownPlants = file.ownPlants === undefined ? [] : asList(file.ownPlants).map(readOwnPlant);
  const known = new Set([...catalogIds, ...ownPlants.map(({ id }) => id)]);
  const plantings = asList(file.plantings).map((entry) => readPlanting(entry, bedsById, known));
  requireUnique(beds);
  requireUnique(ownPlants);
  requireUnique(plantings);
  const garden: Garden = { beds, plantings, ...optional('site', file.site, readSite) };
  return {
    ...ownPlants.reduce<Garden>((current, own) => withOwnPlant(current, own), garden),
    ...optional('journal', file.journal, (list) =>
      asEntries(list, (entry) => readJournalEntry(entry, bedsById, known)),
    ),
    ...optional('ownTasks', file.ownTasks, (list) =>
      asEntries(list, (entry) => readOwnTask(entry, bedsById)),
    ),
    ...optional('seeds', file.seeds, (list) => asEntries(list, (entry) => readSeedPacket(entry, known))),
    ...optional('notes', file.notes, (list) => asEntries(list, (entry) => readGardenNote(entry, bedsById))),
  };
}

/** Die Fotos aus einer Sicherungsdatei. */
export function readPhotos(text: string): Photos {
  return readPhotoContent(parseJson(text));
}

export function readPhotoContent(content: unknown): Photos {
  const { photos } = asRecord(content);
  if (photos === undefined) return {};
  return Object.fromEntries(
    Object.entries(asRecord(photos)).map(([id, photo]) => {
      const data = asText(photo);
      if (!PHOTO.test(data)) throw damaged();
      return [id, data];
    }),
  );
}

export { GardenFileError };
