import { describe, expect, it } from 'vitest';
import { EXAMPLE_GARDEN, EXAMPLE_YEAR } from '../src/app/exampleGarden';
import { bedYear } from '../src/domain/bedYear';
import { toDate } from '../src/domain/calendar';
import { plantById } from '../src/domain/catalog';
import { plantingProblem } from '../src/domain/garden';
import { rotationIssues } from '../src/domain/rotation';

describe('Beispielgarten', () => {
  const { beds, plantings } = EXAMPLE_GARDEN;

  it('passt ins Beet und belegt kein Feld doppelt', () => {
    for (const planting of plantings) {
      expect(plantingProblem(EXAMPLE_GARDEN, planting), planting.id).toBeUndefined();
    }
  });

  it('sät und pflanzt nur in passenden Monaten', () => {
    for (const planting of plantings) {
      const { calendar } = plantById(planting.plantId);
      const [from, to] = calendar.plantOut ?? calendar.sow ?? [1, 12];
      const { month } = toDate(planting.from);
      const inSeason = from <= to ? month >= from && month <= to : month >= from || month <= to;
      expect(inSeason, `${planting.id} beginnt im Monat ${month}`).toBe(true);
    }
  });

  it('enthält genau einen Fruchtfolgefehler zum Entdecken: Tomate nach Kartoffel', () => {
    const issues = plantings.flatMap((planting) => rotationIssues(planting, plantings));
    expect(issues.map((issue) => issue.earlier.plantId)).toEqual(['kartoffel']);
  });

  it('erinnert sich an vier Vorjahre', () => {
    const [bed] = beds;
    if (!bed) throw new Error('Das Beispiel braucht ein Beet.');
    const years = bedYear(EXAMPLE_GARDEN, bed, EXAMPLE_YEAR).soilLayers.map((layer) => layer.year);
    expect(years).toEqual([2023, 2024, 2025, 2026]);
  });
});
