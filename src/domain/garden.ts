import { overlaps } from './area';
import { notesWithoutBed } from './gardenNotes';
import { withoutBed } from './journal';
import { withoutTasksFor } from './ownTasks';
import { isSoil } from './bedShape';
import { OPEN_END, formatDayIn, yearOf } from './calendar';
import { plantById } from './catalog';
import { growTogether } from './neighbours';
import { isStone } from './plantingStones';
import type { Area, Bed, Garden, GardenDay, Plant, Planting, Spacing } from './types';

export const CELL_CM = 25;
export const MAX_BED = { cols: 24, rows: 24 } as const;
/** In Töpfen wächst Großes über den Rand hinaus. Deshalb genügen auch für Zucchini 50 × 50 cm. */
const MAX_SIDE_IN_POT = 2;

export const EMPTY_GARDEN: Garden = { beds: [], plantings: [] };

export function addBed(garden: Garden, bed: Bed): Garden {
  return { ...garden, beds: [...garden.beds, bed] };
}

export function replaceBed(garden: Garden, bed: Bed): Garden {
  return { ...garden, beds: garden.beds.map((other) => (other.id === bed.id ? bed : other)) };
}

/** Entfernt das Beet samt allem, was je darin stand. Tagebucheinträge bleiben, nur ohne das Beet. */
export function removeBed(garden: Garden, bedId: string): Garden {
  return {
    ...garden,
    ...withoutBed(garden, bedId),
    ...withoutTasksFor(garden, bedId),
    ...notesWithoutBed(garden, bedId),
    beds: garden.beds.filter((bed) => bed.id !== bedId),
    plantings: garden.plantings.filter((planting) => planting.bedId !== bedId),
  };
}

export function addPlanting(garden: Garden, planting: Planting): Garden {
  return { ...garden, plantings: [...garden.plantings, planting] };
}

export function replacePlanting(garden: Garden, planting: Planting): Garden {
  return {
    ...garden,
    plantings: garden.plantings.map((other) => (other.id === planting.id ? planting : other)),
  };
}

export function removePlanting(garden: Garden, plantingId: string): Garden {
  return { ...garden, plantings: garden.plantings.filter((planting) => planting.id !== plantingId) };
}

/** Warum die Pflanzung so nicht geht – oder `undefined`, wenn alles passt. */
export function plantingProblem(garden: Garden, planting: Planting): string | undefined {
  const bed = garden.beds.find((candidate) => candidate.id === planting.bedId);
  const plant = plantById(planting.plantId);
  if (!bed || !fitsInBed(bed, planting.area)) return `${plant.name} passt dort nicht ins Beet.`;
  if (planting.to < planting.from) return 'Das Ende liegt vor dem Anfang.';

  const side = sideIn(bed, plant);
  if (planting.area.w < side || planting.area.h < side) {
    return `${plant.name} braucht mindestens ${side * CELL_CM} × ${side * CELL_CM} cm.`;
  }
  const blocker = occupantsOf(garden, planting.bedId, planting.area).find(
    (other) => other.id !== planting.id && growTogether(planting, other),
  );
  return blocker && blockedText(blocker, yearOf(planting.from));
}

/**
 * Dieselbe Pflanzung, ein Stück breiter oder schmaler (`w`) oder tiefer (`h`). Ist nach Osten oder Süden
 * kein Platz, wächst sie in die andere Richtung. `undefined`, wenn es gar nicht geht.
 */
export function resizedPlanting(
  garden: Garden,
  planting: Planting,
  side: 'w' | 'h',
  direction: 1 | -1,
): Planting | undefined {
  const bed = garden.beds.find((candidate) => candidate.id === planting.bedId);
  if (!bed) return undefined;
  const step = direction * sideIn(bed, plantById(planting.plantId));
  const start = side === 'w' ? 'x' : 'y';
  const larger = { ...planting.area, [side]: planting.area[side] + step };
  const shifted = { ...larger, [start]: larger[start] - step };
  const candidates = direction === 1 ? [larger, shifted] : [larger];
  return candidates
    .map((area) => ({ ...planting, area }))
    .find((candidate) => plantingProblem(garden, candidate) === undefined);
}

/** Warum ein Beet nicht auf diese Größe gebracht werden kann – oder `undefined`. */
export function resizeProblem(garden: Garden, bed: Bed): string | undefined {
  const outside = garden.plantings.find((p) => p.bedId === bed.id && !fitsInBed(bed, p.area));
  if (!outside) return undefined;
  const { stoneFields, ...withoutStones } = bed;
  const place =
    stoneFields && fitsInBed(withoutStones, outside.area) ? 'halb auf den Pflanzsteinen' : 'außerhalb';
  return (
    `${plantById(outside.plantId).name} (${yearOf(outside.from)}) läge ${place}. ` +
    'Verschiebe oder entferne die Pflanze zuerst.'
  );
}

export function occupantsOf(garden: Garden, bedId: string, area: Area): Planting[] {
  return garden.plantings.filter((planting) => planting.bedId === bedId && overlaps(planting.area, area));
}

/** Liegt die Fläche ganz auf Erde? Sie darf nicht halb im Beet und halb in den Pflanzsteinen am Rand liegen. */
export function fitsInBed(bed: Bed, { x, y, w, h }: Area): boolean {
  if (x < 0 || y < 0 || x + w > bed.cols || y + h > bed.rows) return false;
  if (!bed.soil && !bed.stoneFields) return true;
  const isInStone = isStone(bed, x, y);
  for (let row = y; row < y + h; row++) {
    for (let column = x; column < x + w; column++) {
      if (!isSoil(bed, column, row) || isStone(bed, column, row) !== isInStone) return false;
    }
  }
  return true;
}

/** Kantenlänge in Feldern, die eine einzelne Pflanze in diesem Beet mindestens braucht. */
export function sideIn({ kind }: Pick<Bed, 'kind'>, { spacing }: Plant): number {
  const side = 'side' in spacing ? spacing.side : 1;
  return kind === 'pot' ? Math.min(side, MAX_SIDE_IN_POT) : side;
}

export function tooSmallText({ kind }: Pick<Bed, 'kind'>): string {
  return `${kind === 'pot' ? 'Der Topf' : 'Das Beet'} ist dafür zu klein.`;
}

/** Mindestens eine: Ältere Gärten können Flächen enthalten, die nach heutigem Abstand zu klein sind. */
export function plantCount({ spacing }: Plant, area: Area): number {
  if ('perCell' in spacing) return area.w * area.h * spacing.perCell;
  return Math.max(1, Math.floor(area.w / spacing.side) * Math.floor(area.h / spacing.side));
}

/** Wie sich die Pflanzen auf ihrer Fläche verteilen. */
export function plantGrid(area: Area, spacing: Spacing): [columns: number, rows: number] {
  if ('side' in spacing) {
    return [Math.max(1, Math.floor(area.w / spacing.side)), Math.max(1, Math.floor(area.h / spacing.side))];
  }
  const perRow = Math.ceil(Math.sqrt(spacing.perCell));
  return [area.w * perRow, area.h * Math.round(spacing.perCell / perRow)];
}

export function isOpenEnded(day: GardenDay): boolean {
  return day >= OPEN_END;
}

function blockedText(blocker: Planting, year: number): string {
  const { name } = plantById(blocker.plantId);
  if (isOpenEnded(blocker.to)) return `Dort steht dauerhaft ${name}.`;
  return `Dort steht ${name} vom ${formatDayIn(blocker.from, year)} bis ${formatDayIn(blocker.to, year)}.`;
}
