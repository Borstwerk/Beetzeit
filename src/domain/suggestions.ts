import { familyOf } from './catalog';
import { fitsInBed, occupantsOf, sideIn, tooSmallText } from './garden';
import { hungryBefore } from './hunger';
import { neighboursOf, type Neighbour } from './neighbours';
import { plantsAndVarietiesFor } from './ownPlants';
import type { Region } from './region';
import { soilIssues, type RotationIssue } from './rotation';
import { gapAround, schedulePlant } from './schedule';
import { lightProblem } from './shade';
import { groundProblem } from './soilDepth';
import type { Area, Bed, Garden, GardenDay, Plant, Planting } from './types';

export type SuggestionRating = 'good' | 'possible' | 'unfavourable' | 'impossible';

/** Was es bedeuten würde, eine Pflanze an diese Stelle zu setzen. */
export interface Suggestion {
  readonly plant: Plant;
  readonly rating: SuggestionRating;
  /** Wichtigster Grund für die Einstufung. */
  readonly reason: string;
  /** Fertige Pflanzung. Fehlt, wenn es an dieser Stelle nicht geht. */
  readonly planting?: Planting;
}

const DRAFT_ID = 'entwurf';
const WEIGHT = { goodNeighbour: 2, badNeighbour: -3, rotation: -4, shade: -5, hungryAgain: -2 } as const;

const HUNGRY_AGAIN = 'Im Vorjahr stand hier schon etwas mit großem Hunger. Hier musst du gut düngen.';

/** Eine freie Stelle an einem Tag, für die eine Pflanze gesucht wird. */
export interface PickedPlace {
  readonly garden: Garden;
  readonly bed: Bed;
  readonly area: Area;
  readonly day: GardenDay;
  readonly region: Region;
}

/** Bewertet jede Pflanze und Sorte für eine freie Stelle, die besten zuerst. */
export function suggestPlants(place: PickedPlace): Suggestion[] {
  return plantsAndVarietiesFor(place.garden)
    .map((plant) => suggest(place, plant))
    .sort((a, b) => b.score - a.score || a.suggestion.plant.name.localeCompare(b.suggestion.plant.name, 'de'))
    .map(({ suggestion }) => suggestion);
}

interface Scored {
  readonly suggestion: Suggestion;
  readonly score: number;
}

function suggest({ garden, bed, area, day, region }: PickedPlace, plant: Plant): Scored {
  const tooLittleSoil = groundProblem(bed, plant, area);
  if (tooLittleSoil) return impossible(plant, tooLittleSoil);
  const areas = areasFor(bed, area, sideIn(bed, plant));
  if (areas.length === 0) {
    const isPot = bed.kind === 'pot';
    return impossible(plant, isPot ? tooSmallText(bed) : 'An dieser Stelle ist das Beet dafür zu schmal.');
  }

  let reason = 'Hier ist nicht genug Platz frei.';
  const options: Scored[] = [];
  for (const candidate of areas) {
    const gap = gapAround(day, occupantsOf(garden, bed.id, candidate));
    if (!gap) continue;
    const schedule = schedulePlant(plant, day, gap, { region, cover: bed.cover });
    if ('reason' in schedule) {
      reason = schedule.reason;
      continue;
    }
    options.push(
      rate(garden, bed, plant, {
        id: DRAFT_ID,
        bedId: bed.id,
        plantId: plant.id,
        area: candidate,
        ...schedule.period,
      }),
    );
  }
  const best = options.sort((a, b) => b.score - a.score)[0];
  return best ?? impossible(plant, reason);
}

function rate(garden: Garden, bed: Bed, plant: Plant, planting: Planting): Scored {
  const neighbours = neighboursOf(planting, garden.plantings);
  const good = neighbours.filter(({ relation }) => relation.kind === 'good');
  const bad = neighbours.filter(({ relation }) => relation.kind === 'bad' || relation.kind === 'sameFamily');
  const issues = soilIssues(bed, planting, garden.plantings);
  const tooDark = lightProblem(garden, bed, plant);
  const isHungryAgain = hungryBefore(bed, planting, garden.plantings) !== undefined;
  const score =
    good.length * WEIGHT.goodNeighbour +
    bad.length * WEIGHT.badNeighbour +
    issues.length * WEIGHT.rotation +
    (isHungryAgain ? WEIGHT.hungryAgain : 0) +
    (tooDark ? WEIGHT.shade : 0);
  const isUnfavourable = issues.length > 0 || tooDark !== undefined || bad.length > 0;
  const favourable = good.length > 0 && !isHungryAgain ? 'good' : 'possible';
  return {
    score,
    suggestion: {
      plant,
      rating: isUnfavourable ? 'unfavourable' : favourable,
      planting,
      reason: isHungryAgain && !isUnfavourable ? HUNGRY_AGAIN : reasonFor(plant, good, bad, issues, tooDark),
    },
  };
}

function reasonFor(
  plant: Plant,
  good: readonly Neighbour[],
  bad: readonly Neighbour[],
  issues: readonly RotationIssue[],
  tooDark: string | undefined,
): string {
  const [issue] = issues;
  if (issue) return issue.text;
  if (tooDark) return tooDark;
  const [worst] = bad;
  if (worst) return worst.relation.reason;
  const [best] = good;
  return best ? best.relation.reason : familyOf(plant).name;
}

function impossible(plant: Plant, reason: string): Scored {
  return { score: -Infinity, suggestion: { plant, rating: 'impossible', reason } };
}

/**
 * Flächen, die für die Pflanze in Frage kommen. Ist die gewählte Fläche groß genug, bleibt sie, auf ganze
 * Pflanzen abgerundet. Sonst wird sie so vergrößert, dass sie die gewählte Stelle weiter enthält.
 */
function areasFor(bed: Bed, area: Area, side: number): Area[] {
  const w = Math.max(side, Math.floor(area.w / side) * side);
  const h = Math.max(side, Math.floor(area.h / side) * side);
  const areas: Area[] = [];
  for (const y of offsets(area.y, area.h, h)) {
    for (const x of offsets(area.x, area.w, w)) areas.push({ x, y, w, h });
  }
  return areas.filter((candidate) => fitsInBed(bed, candidate));
}

/** Mögliche Anfänge, bei denen sich gewählte und benötigte Länge überdecken. */
function offsets(start: number, chosen: number, needed: number): number[] {
  if (needed <= chosen) return [start];
  return Array.from({ length: needed - chosen + 1 }, (_, i) => start - i);
}
