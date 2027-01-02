import { toIsoDate } from '../calendar';
import type { Bed, GardenNote, Harvest, JournalEntry, OwnTask, Repeat, SeedPacket } from '../types';
import { LAST_YEAR } from './doneMarks';
import {
  MAX_NAME_LENGTH,
  asCount,
  asDay,
  asList,
  asOneOf,
  asRecord,
  asText,
  damaged,
  optional,
} from './fields';
import { asPlantId } from './plants';

const REPEATS: readonly Repeat[] = ['weekly', 'everyTwoWeeks', 'monthly', 'yearly'];
const HARVEST_UNITS: readonly Harvest['unit'][] = ['gram', 'piece'];
const MAX_TEXT_LENGTH = 5000;
const MAX_TASK_LENGTH = 120;
const MAX_HARVEST = 1_000_000;
const MAX_SEED_PLANTS = 100_000;

export function writeJournalEntry(entry: JournalEntry): object {
  return { ...entry, day: toIsoDate(entry.day) };
}

export function readJournalEntry(
  entry: unknown,
  beds: ReadonlyMap<string, Bed>,
  knownPlants: ReadonlySet<string>,
): JournalEntry {
  const { id, day, text, plantId, bedId, harvest, photoIds } = asRecord(entry);
  // Anders als sonst darf der Text leer sein: Ein Foto oder eine Ernte genügt.
  if (typeof text !== 'string') throw damaged();
  requireKnownBed(bedId, beds);
  return {
    id: asText(id),
    day: asDay(day),
    text: text.slice(0, MAX_TEXT_LENGTH),
    ...optional('plantId', plantId, (value) => asPlantId(value, knownPlants)),
    ...optional('bedId', bedId, asText),
    ...optional('harvest', harvest, readHarvest),
    ...optional('photoIds', photoIds, (list) => asList(list).map(asText)),
  };
}

function readHarvest(entry: unknown): Harvest {
  const { amount, unit } = asRecord(entry);
  return { amount: asCount(amount, MAX_HARVEST), unit: asOneOf(unit, HARVEST_UNITS) };
}

export function writeOwnTask({ day, until, doneDays, ...rest }: OwnTask): object {
  return {
    ...rest,
    day: toIsoDate(day),
    ...(until === undefined ? {} : { until: toIsoDate(until) }),
    ...(doneDays === undefined ? {} : { doneDays: doneDays.map(toIsoDate) }),
  };
}

export function readOwnTask(entry: unknown, beds: ReadonlyMap<string, Bed>): OwnTask {
  const { id, text, day, repeat, until, bedId, doneDays } = asRecord(entry);
  requireKnownBed(bedId, beds);
  return {
    id: asText(id),
    text: asText(text).slice(0, MAX_TASK_LENGTH),
    day: asDay(day),
    ...optional('repeat', repeat, (value) => asOneOf(value, REPEATS)),
    ...optional('until', until, asDay),
    ...optional('bedId', bedId, asText),
    ...optional('doneDays', doneDays, (list) => asList(list).map(asDay)),
  };
}

export function readSeedPacket(entry: unknown, knownPlants: ReadonlySet<string>): SeedPacket {
  const { id, plantId, year, plants } = asRecord(entry);
  return {
    id: asText(id),
    plantId: asPlantId(plantId, knownPlants),
    year: asCount(year, LAST_YEAR),
    ...optional('plants', plants, (value) => asCount(value, MAX_SEED_PLANTS)),
  };
}

export function readGardenNote(entry: unknown, beds: ReadonlyMap<string, Bed>): GardenNote {
  const { id, text, bedId, by } = asRecord(entry);
  requireKnownBed(bedId, beds);
  return {
    id: asText(id),
    text: asText(text).slice(0, MAX_TEXT_LENGTH),
    ...optional('bedId', bedId, asText),
    ...optional('by', by, (value) => asText(value).slice(0, MAX_NAME_LENGTH)),
  };
}

function requireKnownBed(bedId: unknown, beds: ReadonlyMap<string, Bed>): void {
  if (bedId !== undefined && !beds.has(asText(bedId))) throw damaged();
}
