import { describe, expect, it } from 'vitest';
import { CELL_CM } from '../src/domain/garden';
import { PLANTS } from '../src/domain/catalog';
import type { MonthRange, Plant } from '../src/domain/types';
import { monthsIn } from './builders';
import { REFERENCE_VALUES, type OpenMonthRange, type ReferenceValues } from './referenceValues';

/** Das 25-cm-Raster und engere Reihen im Beet verlangen Spielraum gegenüber den Reihenabständen. */
const AREA_FACTOR = 2;
const DAYS_TOLERANCE = 0.2;
const HEIGHT_TOLERANCE_CM = 5;

/** Bewusste Abweichungen. Jede braucht einen Grund. */
const EXCEPTIONS: Readonly<Record<string, string>> = {
  'radicchio areaCm2': '15 × 10 cm reichen nicht für einen Kopf; das Maß gilt wohl für Schnittradicchio.',
};

const CHECKED = PLANTS.filter((plant) => plant.sources.length > 0);

function referencesFor(plant: Plant): ReferenceValues[] {
  return REFERENCE_VALUES.filter(({ plants }) => plants.includes(plant.id));
}

/** Ein offenes Ende („ab Mai“) lässt alle weiteren Monate des Jahres zu. */
function allowedMonths(ranges: readonly OpenMonthRange[]): Set<number> {
  return new Set(ranges.flatMap(([from, to = 12]) => monthsIn([from, to])));
}

function expectWithin(ranges: readonly MonthRange[], allowed: readonly OpenMonthRange[]): void {
  if (allowed.length === 0) return;
  const months = allowedMonths(allowed);
  expect(ranges.flatMap(monthsIn).filter((month) => !months.has(month))).toEqual([]);
}

function areaPerPlant({ spacing }: Plant): number {
  const cell = CELL_CM * CELL_CM;
  return 'side' in spacing ? spacing.side ** 2 * cell : cell / spacing.perCell;
}

/** Abstand zur nächsten Pflanze, wenn sich alle den Platz gleichmäßig teilen. */
function distanceCm(plant: Plant): number {
  return Math.sqrt(areaPerPlant(plant));
}

function present<T>(values: readonly (T | undefined)[]): T[] {
  return values.filter((value) => value !== undefined);
}

describe('Katalog gegen Fachquellen', () => {
  it.each(PLANTS.map((plant) => [plant.name, plant] as const))(
    '%s nennt genau die Quellen, gegen die geprüft wird',
    (_, plant) => {
      const sources = new Set(referencesFor(plant).map(({ source }) => source));
      expect([...plant.sources].sort()).toEqual([...sources].sort());
    },
  );

  it.each(CHECKED.map((plant) => [plant.name, plant] as const))('%s: Monate', (_, plant) => {
    const references = referencesFor(plant);
    const { indoors, sow, sowAgain, plantOut, harvest } = plant.calendar;
    expectWithin(present([indoors]), present(references.map((r) => r.indoors)));
    expectWithin(
      present([sow, sowAgain]),
      references.flatMap((r) => r.sow ?? []),
    );
    expectWithin(
      present([plantOut]),
      references.flatMap((r) => r.plantOut ?? []),
    );
    // Zwischen zwei Erntespannen liegt keine Pause, die der Katalog zeigen müsste.
    const harvests = references.flatMap((r) => r.harvest ?? []);
    if (harvest && harvests.length > 0) {
      expect(allowedMonths(harvests)).toContain(harvest[0]);
      expect(allowedMonths(harvests)).toContain(harvest[1]);
    }
  });

  it.each(CHECKED.map((plant) => [plant.name, plant] as const))('%s: Maße und Dauer', (_, plant) => {
    const references = referencesFor(plant);
    const areas = present(references.map((r) => r.areaCm2)).flat();
    if (areas.length > 0 && !EXCEPTIONS[`${plant.id} areaCm2`]) {
      expect(areaPerPlant(plant)).toBeGreaterThanOrEqual(Math.min(...areas) / AREA_FACTOR);
      expect(areaPerPlant(plant)).toBeLessThanOrEqual(Math.max(...areas) * AREA_FACTOR);
    }
    const inRow = present(references.map((r) => r.inRowCm)).flat();
    if (inRow.length > 0) {
      expect(distanceCm(plant)).toBeGreaterThanOrEqual(Math.min(...inRow) / Math.sqrt(AREA_FACTOR));
      expect(distanceCm(plant)).toBeLessThanOrEqual(Math.max(...inRow) * Math.sqrt(AREA_FACTOR));
    }
    const days = present(references.map((r) => r.days)).flat();
    if (days.length > 0) {
      expect(plant.growth.daysToHarvest).toBeGreaterThanOrEqual(Math.min(...days) * (1 - DAYS_TOLERANCE));
      expect(plant.growth.daysToHarvest).toBeLessThanOrEqual(Math.max(...days) * (1 + DAYS_TOLERANCE));
    }
    const heights = present(references.map((r) => r.heightCm)).flat();
    if (heights.length > 0) {
      expect(plant.growth.heightCm).toBeGreaterThanOrEqual(Math.min(...heights) - HEIGHT_TOLERANCE_CM);
      expect(plant.growth.heightCm).toBeLessThanOrEqual(Math.max(...heights) + HEIGHT_TOLERANCE_CM);
    }
  });
});
