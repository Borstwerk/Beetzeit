import { overlaps } from './area';
import { yearOf } from './calendar';
import { familyOf, plantById, kindOf } from './catalog';
import type { Bed, Planting } from './types';

/** Kreuzblütler als Gründüngung vor Kohl fördern Kohlhernie. */
const RISKY_BEFORE_CABBAGE: ReadonlySet<string> = new Set(['gelbsenf']);
const CABBAGE_FAMILY = 'kreuzbluetler';

export interface RotationIssue {
  readonly earlier: Planting;
  /** Letztes Jahr, in dem die frühere Pflanze hier stand. */
  readonly year: number;
  readonly text: string;
  readonly source: string;
  /** Erstes Jahr, in dem die Stelle wieder frei ist. Fehlt, wenn es nur ums Vorjahr geht. */
  readonly freeFrom?: number;
}

/** Wie `rotationIssues`, aber in Töpfe kommt jedes Jahr frische Erde. Dort zählen die Vorjahre nicht. */
export function soilIssues(bed: Bed, planting: Planting, all: readonly Planting[]): RotationIssue[] {
  return bed.kind === 'pot' ? [] : rotationIssues(planting, all);
}

/** Was spricht in den Vorjahren gegen diese Pflanzung? Früheres im selben Jahr zählt nicht. */
export function rotationIssues(planting: Planting, all: readonly Planting[]): RotationIssue[] {
  return all
    .filter((earlier) => earlier.bedId === planting.bedId && yearOf(earlier.to) < yearOf(planting.from))
    .filter((earlier) => overlaps(planting.area, earlier.area))
    .flatMap((earlier) => [familyBreakIssue(planting, earlier), cabbageIssue(planting, earlier)])
    .filter((issue) => issue !== undefined);
}

function familyBreakIssue(planting: Planting, earlier: Planting): RotationIssue | undefined {
  const plant = plantById(planting.plantId);
  const previous = plantById(earlier.plantId);
  if (plant.family !== previous.family) return undefined;
  // Eine Dauerkultur steht einfach weiter, das ist kein Fruchtfolgefehler.
  if (plant.perennial && kindOf(plant) === kindOf(previous)) return undefined;

  const family = familyOf(plant);
  const year = yearOf(earlier.to);
  if (yearOf(planting.from) - year > family.breakYears) return undefined;
  const freeFrom = year + family.breakYears + 1;
  return {
    earlier,
    year,
    freeFrom,
    source: family.source,
    text:
      `${year} stand hier ${previous.name}, ebenfalls aus der ${family.name}. ` +
      `Empfohlene Pause: ${family.breakText}, frei ab ${freeFrom}.`,
  };
}

function cabbageIssue(planting: Planting, earlier: Planting): RotationIssue | undefined {
  const plant = plantById(planting.plantId);
  const isCabbageCrop = plant.family === CABBAGE_FAMILY && plant.category !== 'companion';
  const year = yearOf(earlier.to);
  const wasLastYear = yearOf(planting.from) - year === 1;
  if (!isCabbageCrop || !wasLastYear || !RISKY_BEFORE_CABBAGE.has(kindOf(plantById(earlier.plantId))))
    return undefined;
  return {
    earlier,
    year,
    source: 'sbb-fruchtfolge',
    text: `Im Vorjahr stand hier ${plantById(earlier.plantId).name}. Das ist mit Kohl verwandt und kann eine Wurzelkrankheit im Boden fördern.`,
  };
}
