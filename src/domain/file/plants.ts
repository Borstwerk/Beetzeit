import { OPEN_END } from '../calendar';
import { PLANTS, VARIETIES } from '../catalog';
import { MAX_BED, fitsInBed } from '../garden';
import { MAX_NICKNAME } from '../plantFriend';
import type { Area, Bed, MonthRange, OwnPlant, Planting, Spacing } from '../types';
import { readDoneMarks } from './doneMarks';
import {
  GardenFileError,
  MAX_NAME_LENGTH,
  asCount,
  asDay,
  asList,
  asRecord,
  asText,
  damaged,
  optional,
} from './fields';

const COLOR = /^#[0-9a-f]{6}$/;
const MAX_HEIGHT_CM = 500;
const MAX_DAYS_TO_HARVEST = 400;
const MAX_NOTE_LENGTH = 500;
const MAX_PER_CELL = 36;
const MAX_SIDE = 6;
const plantIds: ReadonlySet<string> = new Set(PLANTS.map(({ id }) => id));
/** Pflanzen und Sorten, die Beetzeit mitbringt. */
export const catalogIds: ReadonlySet<string> = new Set([...plantIds, ...VARIETIES.map(({ id }) => id)]);

export function readOwnPlant(entry: unknown): OwnPlant {
  const raw = asRecord(entry);
  const id = asText(raw.id);
  // Sonst ließe sich mit einer Datei eine Pflanze des Katalogs überschreiben.
  if (catalogIds.has(id)) throw damaged();
  return {
    id,
    name: asText(raw.name).slice(0, MAX_NAME_LENGTH),
    basedOn: asPlantId(raw.basedOn, plantIds),
    ...optional('heightCm', raw.heightCm, (value) => asCount(value, MAX_HEIGHT_CM)),
    ...optional('spacing', raw.spacing, readSpacing),
    ...optional('start', raw.start, readMonths),
    ...optional('harvest', raw.harvest, readMonths),
    ...optional('daysToHarvest', raw.daysToHarvest, (value) => asCount(value, MAX_DAYS_TO_HARVEST)),
    ...optional('color', raw.color, asColor),
    ...optional('note', raw.note, (value) => asText(value).slice(0, MAX_NOTE_LENGTH)),
  };
}

export function readPlanting(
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
    ...optional('done', raw.done, readDoneMarks),
    ...optional('nickname', raw.nickname, (name) => asText(name).slice(0, MAX_NICKNAME)),
  };
  const bed = beds.get(planting.bedId);
  if (!bed || !fitsInBed(bed, planting.area) || planting.to < planting.from) throw damaged();
  return planting;
}

export function asPlantId(value: unknown, knownPlants: ReadonlySet<string>): string {
  const plantId = asText(value);
  if (!knownPlants.has(plantId)) {
    throw new GardenFileError(`Die Pflanze „${plantId.slice(0, MAX_NAME_LENGTH)}“ kennt Beetzeit nicht.`);
  }
  return plantId;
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

function readArea(entry: unknown): Area {
  const { x, y, w, h } = asRecord(entry);
  return {
    x: asCount(x, MAX_BED.cols, 0),
    y: asCount(y, MAX_BED.rows, 0),
    w: asCount(w, MAX_BED.cols),
    h: asCount(h, MAX_BED.rows),
  };
}
