import { fromIsoDate, toIsoDate, OPEN_END } from './calendar';
import { SOIL, createGround, isSoil, type BedGround } from './bedShape';
import { PLANTS } from './catalog';
import { MAX_BED, fitsInBed, isOpenEnded } from './garden';
import { SHALLOW_DEPTHS } from './soilDepth';
import type {
  Area,
  Bed,
  BedKind,
  DoneMark,
  Garden,
  GardenDay,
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
const knownPlants = new Set(PLANTS.map((plant) => plant.id));

/** Die Datei lässt sich nicht als Garten lesen. Die Meldung ist für Nutzer geschrieben. */
export class GardenFileError extends Error {
  override readonly name = 'GardenFileError';
}

/** Garten als lesbares JSON, für den Browserspeicher und die Sicherungsdatei. */
export function writeGarden({ beds, plantings }: Garden): string {
  const file = {
    format: FORMAT,
    version: VERSION,
    beds,
    plantings: plantings.map((planting) => ({
      ...planting,
      from: toIsoDate(planting.from),
      to: isOpenEnded(planting.to) ? null : toIsoDate(planting.to),
    })),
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
  return { beds, plantings };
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
  const plantId = asText(raw.plantId);
  if (!knownPlants.has(plantId)) {
    throw new GardenFileError(`Die Pflanze „${plantId.slice(0, MAX_NAME_LENGTH)}“ kennt Beetzeit nicht.`);
  }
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

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new GardenFileError('Das ist keine Sicherung von Beetzeit.');
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw damaged();
  return value as Record<string, unknown>;
}

function asList(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw damaged();
  return value;
}

function asText(value: unknown): string {
  if (typeof value !== 'string' || value === '') throw damaged();
  return value;
}

function asCount(value: unknown, max: number, min = 1): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) throw damaged();
  return value;
}

function asDay(value: unknown): GardenDay {
  const day = fromIsoDate(asText(value));
  if (day === undefined) throw damaged();
  return day;
}

function requireUnique(entries: readonly { readonly id: string }[]): void {
  if (new Set(entries.map((entry) => entry.id)).size !== entries.length) throw damaged();
}

function damaged(): GardenFileError {
  return new GardenFileError('Die Sicherung ist beschädigt und wurde nicht geladen.');
}
