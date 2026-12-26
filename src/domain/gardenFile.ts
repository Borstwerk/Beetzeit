import { toIsoDate, OPEN_END } from './calendar';
import { SOIL, createGround, isSoil, type BedGround } from './bedShape';
import { PLANTS, VARIETIES } from './catalog';
import { FRUIT_TREES } from './catalog/fruitTrees';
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
import { ownTasksOf } from './ownTasks';
import { ownPlantsOf, withOwnPlant } from './ownPlants';
import { MAX_BED, fitsInBed, isOpenEnded } from './garden';
import { seedPacketsOf } from './seeds';
import { STONE_FIELDS, STONE_KINDS } from './plantingStones';
import { MAX_THINGS, THING_KINDS, isInside } from './site';
import { SHALLOW_DEPTHS } from './soilDepth';
import type {
  Area,
  Bed,
  BedCover,
  BedKind,
  DoneMark,
  FruitTreeKind,
  Garden,
  GardenSite,
  Harvest,
  JournalEntry,
  MonthRange,
  OwnPlant,
  OwnTask,
  Planting,
  Repeat,
  SeasonEventKind,
  SeedPacket,
  ShallowDepth,
  StoneFields,
  StoneKind,
  SiteThing,
  SiteThingKind,
  Spacing,
} from './types';

const FORMAT = 'beetzeit';
const VERSION = 1;
const MAX_NAME_LENGTH = 60;
const BED_COVERS: readonly BedCover[] = ['fleece', 'coldFrame', 'greenhouse'];
const BED_KINDS: readonly BedKind[] = ['raised', 'ground', 'pot'];
const TASK_KINDS: readonly SeasonEventKind[] = [
  'sow',
  'plantOut',
  'harvest',
  'bloom',
  'clear',
  'cut',
  'feed',
  'protect',
];
const REPEATS: readonly Repeat[] = ['weekly', 'everyTwoWeeks', 'monthly', 'yearly'];
/** Großzügiger als im Editor, denn für viele Beete wächst der Garten von selbst. */
const MAX_SITE = 400;
const LAST_YEAR = 9999;
const MAX_TEXT_LENGTH = 5000;
const MAX_HARVEST = 1_000_000;
/** Etwas anderes als ein Bild kommt nicht in die Seite. */
const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
const COLOR = /^#[0-9a-f]{6}$/;
const MAX_HEIGHT_CM = 500;
const MAX_DAYS_TO_HARVEST = 400;
const MAX_NOTE_LENGTH = 500;
const MAX_TASK_LENGTH = 120;
const MAX_SEED_PLANTS = 100_000;
const MAX_PER_CELL = 36;
const MAX_SIDE = 6;
const plantIds: ReadonlySet<string> = new Set(PLANTS.map(({ id }) => id));
const catalogIds: ReadonlySet<string> = new Set([...plantIds, ...VARIETIES.map(({ id }) => id)]);

/** Fotos nach Kennung, jedes als `data:`-Adresse. */
export type Photos = Readonly<Record<string, string>>;

/** Garten als lesbares JSON, für den Browserspeicher und, samt Fotos, für die Sicherungsdatei. */
export function writeGarden(garden: Garden, photos?: Photos): string {
  const { beds, plantings } = garden;
  const journal = journalOf(garden);
  const ownPlants = ownPlantsOf(garden);
  const ownTasks = ownTasksOf(garden);
  const seeds = seedPacketsOf(garden);
  const { site } = garden;
  const file = {
    format: FORMAT,
    version: VERSION,
    beds,
    ...(site ? { site } : {}),
    ...(ownPlants.length > 0 ? { ownPlants } : {}),
    plantings: plantings.map((planting) => ({
      ...planting,
      from: toIsoDate(planting.from),
      to: isOpenEnded(planting.to) ? null : toIsoDate(planting.to),
    })),
    ...(journal.length > 0
      ? { journal: journal.map((entry) => ({ ...entry, day: toIsoDate(entry.day) })) }
      : {}),
    ...(ownTasks.length > 0 ? { ownTasks: ownTasks.map(writeOwnTask) } : {}),
    ...(seeds.length > 0 ? { seeds } : {}),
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
  const ownPlants = file.ownPlants === undefined ? [] : asList(file.ownPlants).map(readOwnPlant);
  const known = new Set([...catalogIds, ...ownPlants.map(({ id }) => id)]);
  const plantings = asList(file.plantings).map((entry) => readPlanting(entry, bedsById, known));
  requireUnique(beds);
  requireUnique(ownPlants);
  requireUnique(plantings);
  const garden = ownPlants.reduce<Garden>((current, own) => withOwnPlant(current, own), {
    beds,
    plantings,
    ...(file.site === undefined ? {} : { site: readSite(file.site) }),
  });
  const journal = readOptional(file.journal, (entry) => readJournalEntry(entry, bedsById, known));
  const ownTasks = readOptional(file.ownTasks, (entry) => readOwnTask(entry, bedsById));
  const seeds = readOptional(file.seeds, (entry) => readSeedPacket(entry, known));
  return {
    ...garden,
    ...(journal ? { journal } : {}),
    ...(ownTasks ? { ownTasks } : {}),
    ...(seeds ? { seeds } : {}),
  };
}

/** Liste, die in Sicherungen älterer Versionen fehlt. */
function readOptional<T extends { readonly id: string }>(
  list: unknown,
  read: (entry: unknown) => T,
): T[] | undefined {
  if (list === undefined) return undefined;
  const entries = asList(list).map(read);
  requireUnique(entries);
  return entries;
}

function writeOwnTask(task: OwnTask): object {
  const { day, until, doneDays, ...rest } = task;
  return {
    ...rest,
    day: toIsoDate(day),
    ...(until === undefined ? {} : { until: toIsoDate(until) }),
    ...(doneDays === undefined ? {} : { doneDays: doneDays.map(toIsoDate) }),
  };
}

function readOwnTask(entry: unknown, beds: ReadonlyMap<string, Bed>): OwnTask {
  const { id, text, day, repeat, until, bedId, doneDays } = asRecord(entry);
  const knownRepeat = REPEATS.find((candidate) => candidate === repeat);
  if (repeat !== undefined && !knownRepeat) throw damaged();
  if (bedId !== undefined && !beds.has(asText(bedId))) throw damaged();
  return {
    id: asText(id),
    text: asText(text).slice(0, MAX_TASK_LENGTH),
    day: asDay(day),
    ...(knownRepeat ? { repeat: knownRepeat } : {}),
    ...(until === undefined ? {} : { until: asDay(until) }),
    ...(bedId === undefined ? {} : { bedId: asText(bedId) }),
    ...(doneDays === undefined ? {} : { doneDays: asList(doneDays).map(asDay) }),
  };
}

function readSeedPacket(entry: unknown, knownPlants: ReadonlySet<string>): SeedPacket {
  const { id, plantId, year, plants } = asRecord(entry);
  return {
    id: asText(id),
    plantId: asPlantId(plantId, knownPlants),
    year: asCount(year, LAST_YEAR),
    ...(plants === undefined ? {} : { plants: asCount(plants, MAX_SEED_PLANTS) }),
  };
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
  const { id, name, kind, cols, rows, soil, depthCm, stoneFields, stoneKind, cover } = asRecord(entry);
  const knownKind = BED_KINDS.find((candidate) => candidate === kind);
  if (!knownKind) throw damaged();
  return {
    id: asText(id),
    name: asText(name).slice(0, MAX_NAME_LENGTH),
    kind: knownKind,
    ...readGround({ cols: asCount(cols, MAX_BED.cols), rows: asCount(rows, MAX_BED.rows) }, soil),
    ...(depthCm === undefined ? {} : { depthCm: asDepth(depthCm) }),
    ...(stoneFields === undefined ? {} : { stoneFields: asStoneFields(stoneFields) }),
    ...(stoneKind === undefined ? {} : { stoneKind: asStoneKind(stoneKind) }),
    ...(cover === undefined ? {} : { cover: asCover(cover) }),
  };
}

function asStoneFields(value: unknown): StoneFields {
  const known = STONE_FIELDS.find((fields) => fields === value);
  if (!known) throw damaged();
  return known;
}

function asStoneKind(value: unknown): StoneKind {
  const known = STONE_KINDS.find((kind) => kind === value);
  if (!known) throw damaged();
  return known;
}

function asDepth(value: unknown): ShallowDepth {
  const known = SHALLOW_DEPTHS.find((depth) => depth === value);
  if (!known) throw damaged();
  return known;
}

function asCover(value: unknown): BedCover {
  const known = BED_COVERS.find((cover) => cover === value);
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

/** Plätze unbekannter Beete stören nicht, `layoutOf` beachtet sie nicht. */
function readSite(entry: unknown): GardenSite {
  const { cols, rows, places, things } = asRecord(entry);
  const size = { cols: asCount(cols, MAX_SITE), rows: asCount(rows, MAX_SITE) };
  const list = asList(things).map(readThing);
  if (list.length > MAX_THINGS || !list.every(({ area }) => isInside(size, area))) throw damaged();
  requireUnique(list);
  const known = Object.entries(asRecord(places)).map(([bedId, place]) => {
    const { x, y } = asRecord(place);
    return [bedId, { x: asCount(x, MAX_SITE, 0), y: asCount(y, MAX_SITE, 0) }] as const;
  });
  return { ...size, places: Object.fromEntries(known), things: list };
}

function readThing(entry: unknown): SiteThing {
  const { id, kind, area, heightM, fruit, done } = asRecord(entry);
  const knownKind = (Object.keys(THING_KINDS) as SiteThingKind[]).find((candidate) => candidate === kind);
  if (!knownKind) throw damaged();
  const { heights } = THING_KINDS[knownKind];
  const height = heights.find((candidate) => candidate === heightM);
  if (heights.length > 0 && height === undefined) throw damaged();
  if (fruit !== undefined && knownKind !== 'tree') throw damaged();
  const { x, y, w, h } = asRecord(area);
  return {
    id: asText(id),
    kind: knownKind,
    area: {
      x: asCount(x, MAX_SITE, 0),
      y: asCount(y, MAX_SITE, 0),
      w: asCount(w, MAX_SITE),
      h: asCount(h, MAX_SITE),
    },
    ...(height === undefined ? {} : { heightM: height }),
    ...(fruit === undefined ? {} : { fruit: asFruitTree(fruit) }),
    ...(done === undefined ? {} : { done: asList(done).map(readDoneMark) }),
  };
}

function asFruitTree(value: unknown): FruitTreeKind {
  const known = (Object.keys(FRUIT_TREES) as FruitTreeKind[]).find((candidate) => candidate === value);
  if (!known) throw damaged();
  return known;
}

function readOwnPlant(entry: unknown): OwnPlant {
  const raw = asRecord(entry);
  const id = asText(raw.id);
  // Sonst ließe sich mit einer Datei eine Pflanze des Katalogs überschreiben.
  if (catalogIds.has(id)) throw damaged();
  return {
    id,
    name: asText(raw.name).slice(0, MAX_NAME_LENGTH),
    basedOn: asPlantId(raw.basedOn, plantIds),
    ...(raw.heightCm === undefined ? {} : { heightCm: asCount(raw.heightCm, MAX_HEIGHT_CM) }),
    ...(raw.spacing === undefined ? {} : { spacing: readSpacing(raw.spacing) }),
    ...(raw.start === undefined ? {} : { start: readMonths(raw.start) }),
    ...(raw.harvest === undefined ? {} : { harvest: readMonths(raw.harvest) }),
    ...(raw.daysToHarvest === undefined
      ? {}
      : { daysToHarvest: asCount(raw.daysToHarvest, MAX_DAYS_TO_HARVEST) }),
    ...(raw.color === undefined ? {} : { color: asColor(raw.color) }),
    ...(raw.note === undefined ? {} : { note: asText(raw.note).slice(0, MAX_NOTE_LENGTH) }),
  };
}

function readSpacing(entry: unknown): Spacing {
  const { perCell, side } = asRecord(entry);
  return side === undefined ? { perCell: asCount(perCell, MAX_PER_CELL) } : { side: asCount(side, MAX_SIDE) };
}

function readMonths(entry: unknown): MonthRange {
  const [from, to] = asList(entry);
  return [asCount(from, 12), asCount(to, 12)];
}

function asColor(value: unknown): string {
  const color = asText(value);
  if (!COLOR.test(color)) throw damaged();
  return color;
}

function readPlanting(
  entry: unknown,
  beds: ReadonlyMap<string, Bed>,
  knownPlants: ReadonlySet<string>,
): Planting {
  const raw = asRecord(entry);
  const plantId = asPlantId(raw.plantId, knownPlants);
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

function readJournalEntry(
  entry: unknown,
  beds: ReadonlyMap<string, Bed>,
  knownPlants: ReadonlySet<string>,
): JournalEntry {
  const { id, day, text, plantId, bedId, harvest, photoIds } = asRecord(entry);
  if (typeof text !== 'string' || (bedId !== undefined && !beds.has(asText(bedId)))) throw damaged();
  return {
    id: asText(id),
    day: asDay(day),
    text: text.slice(0, MAX_TEXT_LENGTH),
    ...(plantId === undefined ? {} : { plantId: asPlantId(plantId, knownPlants) }),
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

function asPlantId(value: unknown, knownPlants: ReadonlySet<string>): string {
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
