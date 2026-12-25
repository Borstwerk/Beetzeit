import { overlaps } from './area';
import { familyOf, plantById } from './catalog';
import type { Planting } from './types';

/** Kreuzblütler als Gründüngung vor Kohl fördern Kohlhernie. */
const RISKY_BEFORE_CABBAGE: ReadonlySet<string> = new Set(['gelbsenf']);
const CABBAGE_FAMILY = 'kreuzbluetler';

export interface RotationIssue {
  readonly earlier: Planting;
  readonly text: string;
  readonly source: string;
  /** Erstes Jahr, in dem die Stelle wieder frei ist. Fehlt, wenn es nur ums Vorjahr geht. */
  readonly freeFrom?: number;
}

/** Was spricht in der Geschichte dieser Stelle gegen die Pflanzung? */
export function rotationIssues(planting: Planting, history: readonly Planting[]): RotationIssue[] {
  return history
    .filter((earlier) => earlier.bedId === planting.bedId && earlier.year < planting.year)
    .filter((earlier) => overlaps(planting.area, earlier.area))
    .flatMap((earlier) => [familyBreakIssue(planting, earlier), cabbageIssue(planting, earlier)])
    .filter((issue) => issue !== undefined);
}

function familyBreakIssue(planting: Planting, earlier: Planting): RotationIssue | undefined {
  const plant = plantById(planting.plantId);
  const previous = plantById(earlier.plantId);
  if (plant.family !== previous.family) return undefined;
  // Eine Dauerkultur steht einfach weiter, das ist kein Fruchtfolgefehler.
  if (plant.perennial && plant.id === previous.id) return undefined;

  const family = familyOf(plant);
  if (planting.year - earlier.year > family.breakYears) return undefined;
  const freeFrom = earlier.year + family.breakYears + 1;
  return {
    earlier,
    freeFrom,
    source: family.source,
    text:
      `${earlier.year} stand hier ${previous.name} (${family.name}). ` +
      `Empfohlene Pause: ${family.breakText}, frei ab ${freeFrom}.`,
  };
}

function cabbageIssue(planting: Planting, earlier: Planting): RotationIssue | undefined {
  const plant = plantById(planting.plantId);
  const isCabbageCrop = plant.family === CABBAGE_FAMILY && plant.category !== 'companion';
  const wasLastYear = planting.year - earlier.year === 1;
  if (!isCabbageCrop || !wasLastYear || !RISKY_BEFORE_CABBAGE.has(earlier.plantId)) return undefined;
  return {
    earlier,
    source: 'sbb-fruchtfolge',
    text: `Im Vorjahr stand hier ${plantById(earlier.plantId).name}, ebenfalls ein Kreuzblütler: Gefahr von Kohlhernie.`,
  };
}
