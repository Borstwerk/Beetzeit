import { toIsoDate, OPEN_END } from './calendar';
import { SOIL, createGround, isSoil, type BedGround } from './bedShape';
import { PLANTS } from './catalog';
import {
  GardenFileError,
  asCount,
  asDay,
  asList,
  asRecord,
  asText,
  damaged,
  parseJson,
  requireUnique,
} from './fileFields';
import { journalOf } from './journal';
import { MAX_BED, fitsInBed, isOpenEnded } from './garden';
import { SHALLOW_DEPTHS } from './soilDepth';
import type {
  Area,
  Bed,
  BedKind,
  DoneMark,
  Garden,
  Harvest,
  JournalEntry,
  Planting,
  SeasonEventKind,
  ShallowDepth,
} from './types';

const FORMAT = 'beetzeit';
const VERSION = 1;
const MAX_NAME_LENGTH = 60;
const BED_KINDS: readonly BedKind[] = ['raised', 'ground', 'pot'];
const TASK_KINDS: readonly SeasonEventKind[] = ['sow', 'plantOut', 'harvest', 'bloom', 'clear'];
const LAST_YEAR = 9999;
const MAX_TEXT_LENGTH = 5000;
const MAX_HARVEST = 1_000_000;
/** Etwas anderes als ein Bild kommt nicht in die Seite. */
const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
const knownPlants = new Set(PLANTS.map((plant) => plant.id));

/** Fotos nach Kennung, jedes als `data:`-Adresse. */
export type Photos = Readonly<Record<string, string>>;

/** Garten als lesbares JSON, für den Browserspeicher und, samt Fotos, für die Sicherungsdatei. */
export function writeGarden(garden: Garden, photos?: Photos): string {
  const { beds, plantings } = garden;
  const journal = journalOf(garden);
  const file = {
    format: FORMAT,
    version: VERSION,
    beds,
    plantings: plantings.map((planting) => ({
      ...planting,
      from: toIsoDate(planting.from),
      to: isOpenEnded(planting.to) ? null : toIsoDate(planting.to),
    })),
    ...(journal.length > 0
      ? { journal: journal.map((entry) => ({ ...entry, day: toIsoDate(entry.day) })) }
      : {}),
    ...(photos && Object.keys(photos).length > 0 ? { photos } : {}),
  };
  return JSON.stringify(file, null, 1);
}

/** Liest einen Garten und prüft jedes Feld, denn die Datei kann von überall kommen. */
export function readGarden(text: string): Garden {
  const file = asRecord(parseJson(text));
  if (file.format !== FORMAT) throw new GardenFileError('Das ist keine Sicherung von Beetzeit.');
  if (file.version !== VERSION) {
    throw new GardenFileError('Die Sicherung stammt aus einer neueren Version von Beetzeit.');
  }
  const beds = asList(file.beds).map(readBed);
  if (beds.length === 0) throw new GardenFileError('Die Sicherung enthält kein Beet.');
  const bedsById = new Map(beds.map((bed) => [bed.id, bed]));
  const plantings = asList(file.plantings).map((entry) => readPlanting(entry, bedsById));
  requireUnique(beds);
  requireUnique(plantings);
  if (file.journal === undefined) return { beds, plantings };
  const journal = asList(file.journal).map((entry) => readJournalEntry(entry, bedsById));
  requireUnique(journal);
  return { beds, plantings, journal };
}

/** Die Fotos aus einer Sicherungsdatei. */
export function readPhotos(text: string): Photos {
  const { photos } = asRecord(parseJson(text));
  if (photos === undefined) return {};
  return Object.fromEntries(
    Object.entries(asRecord(photos)).map(([id, photo]) => {
      const data = asText(photo);
      if (!PHOTO.test(data)) throw damaged();
      return [id, data];
    }),
  );
}

function readBed(entry: unknown): Bed {
  const { id, name, kind, cols, rows, soil, depthCm } = asRecord(entry);
  const knownKind = BED_KINDS.find((candidate) => candidate === kind);
  if (!knownKind) throw damaged();
  return {
    id: asText(id),
    name: asText(name).slice(0, MAX_NAME_LENGTH),
    kind: knownKind,
    ...readGround({ cols: asCount(cols, MAX_BED.cols), rows: asCount(rows, MAX_BED.rows) }, soil),
    ...(depthCm === undefined ? {} : { depthCm: asDepth(depthCm) }),
  };
}

function asDepth(value: unknown): ShallowDepth {
  const known = SHALLOW_DEPTHS.find((depth) => depth === value);
  if (!known) throw damaged();
  return known;
}

function readGround(size: Pick<Bed, 'cols' | 'rows'>, entry: unknown): BedGround {
  if (entry === undefined) return size;
  const soil = asList(entry).map(asText);
  const isComplete =
    soil.length === size.rows && soil.every((row) => row.length === size.cols && /^[#.]+$/.test(row));
  if (!isComplete || !soil.some((row) => row.includes(SOIL))) throw damaged();
  return createGround(size, (x, y) => isSoil({ ...size, soil }, x, y));
}

function readPlanting(entry: unknown, beds: ReadonlyMap<string, Bed>): Planting {
  const raw = asRecord(entry);
  const plantId = asPlantId(raw.plantId);
  const planting: Planting = {
    id: asText(raw.id),
    bedId: asText(raw.bedId),
    plantId,
    area: readArea(raw.area),
    from: asDay(raw.from),
    to: raw.to === null ? OPEN_END : asDay(raw.to),
    ...(raw.done === undefined ? {} : { done: asList(raw.done).map(readDoneMark) }),
  };
  const bed = beds.get(planting.bedId);
  if (!bed || !fitsInBed(bed, planting.area) || planting.to < planting.from) throw damaged();
  return planting;
}

function readJournalEntry(entry: unknown, beds: ReadonlyMap<string, Bed>): JournalEntry {
  const { id, day, text, plantId, bedId, harvest, photoIds } = asRecord(entry);
  if (typeof text !== 'string' || (bedId !== undefined && !beds.has(asText(bedId)))) throw damaged();
  return {
    id: asText(id),
    day: asDay(day),
    text: text.slice(0, MAX_TEXT_LENGTH),
    ...(plantId === undefined ? {} : { plantId: asPlantId(plantId) }),
    ...(bedId === undefined ? {} : { bedId: asText(bedId) }),
    ...(harvest === undefined ? {} : { harvest: readHarvest(harvest) }),
    ...(photoIds === undefined ? {} : { photoIds: asList(photoIds).map(asText) }),
  };
}

function readHarvest(entry: unknown): Harvest {
  const { amount, unit } = asRecord(entry);
  if (unit !== 'gram' && unit !== 'piece') throw damaged();
  return { amount: asCount(amount, MAX_HARVEST), unit };
}

function asPlantId(value: unknown): string {
  const plantId = asText(value);
  if (!knownPlants.has(plantId)) {
    throw new GardenFileError(`Die Pflanze „${plantId.slice(0, MAX_NAME_LENGTH)}“ kennt Beetzeit nicht.`);
  }
  return plantId;
}

function readDoneMark(entry: unknown): DoneMark {
  const { kind, year } = asRecord(entry);
  const knownKind = TASK_KINDS.find((candidate) => candidate === kind);
  if (!knownKind) throw damaged();
  return { kind: knownKind, year: asCount(year, LAST_YEAR) };
}

function readArea(entry: unknown): Area {
  const { x, y, w, h } = asRecord(entry);
  return {
    x: asCount(x, MAX_BED.cols, 0),
    y: asCount(y, MAX_BED.rows, 0),
    w: asCount(w, MAX_BED.cols),
    h: asCount(h, MAX_BED.rows),
  };
}

export { GardenFileError };
