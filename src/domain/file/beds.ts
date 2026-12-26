import { SOIL, createGround, isSoil, type BedGround } from '../bedShape';
import { FRUIT_TREES } from '../catalog/fruitTrees';
import { MEASURE_LIMITS } from '../bedMeasures';
import { MAX_BED } from '../garden';
import { STONE_FIELDS, STONE_KINDS } from '../plantingStones';
import { MAX_THINGS, THING_KINDS, isInside } from '../site';
import { SHALLOW_DEPTHS } from '../soilDepth';
import type {
  Bed,
  BedCover,
  BedKind,
  BedMeasures,
  FruitTreeKind,
  GardenSite,
  SiteThing,
  SiteThingKind,
} from '../types';
import { readDoneMarks } from './doneMarks';
import {
  MAX_NAME_LENGTH,
  asCount,
  asList,
  asOneOf,
  asRecord,
  asText,
  damaged,
  optional,
  requireUnique,
} from './fields';

const BED_COVERS: readonly BedCover[] = ['fleece', 'coldFrame', 'greenhouse'];
const BED_KINDS: readonly BedKind[] = ['raised', 'ground', 'pot'];
const FRUIT_TREE_KINDS = Object.keys(FRUIT_TREES) as FruitTreeKind[];
const SITE_THING_KINDS = Object.keys(THING_KINDS) as SiteThingKind[];
/** Großzügiger als im Editor, denn für viele Beete wächst der Garten von selbst. */
const MAX_SITE = 400;

export function readBed(entry: unknown): Bed {
  const { id, name, kind, cols, rows, soil, measuredCm, depthCm, stoneFields, stoneKind, cover } =
    asRecord(entry);
  return {
    id: asText(id),
    name: asText(name).slice(0, MAX_NAME_LENGTH),
    kind: asOneOf(kind, BED_KINDS),
    ...readGround({ cols: asCount(cols, MAX_BED.cols), rows: asCount(rows, MAX_BED.rows) }, soil),
    ...optional('measuredCm', measuredCm, readMeasures),
    ...optional('depthCm', depthCm, (value) => asOneOf(value, SHALLOW_DEPTHS)),
    ...optional('stoneFields', stoneFields, (value) => asOneOf(value, STONE_FIELDS)),
    ...optional('stoneKind', stoneKind, (value) => asOneOf(value, STONE_KINDS)),
    ...optional('cover', cover, (value) => asOneOf(value, BED_COVERS)),
  };
}

function readMeasures(entry: unknown): BedMeasures {
  const { width, length } = asRecord(entry);
  const { min, max } = MEASURE_LIMITS;
  return { width: asCount(width, max, min), length: asCount(length, max, min) };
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
export function readSite(entry: unknown): GardenSite {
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
  const knownKind = asOneOf(kind, SITE_THING_KINDS);
  const { heights } = THING_KINDS[knownKind];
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
    // Flaches wie ein Weg hat keine Höhe.
    ...(heights.length > 0 ? { heightM: asOneOf(heightM, heights) } : {}),
    ...optional('fruit', fruit, (value) => asOneOf(value, FRUIT_TREE_KINDS)),
    ...optional('done', done, readDoneMarks),
  };
}
