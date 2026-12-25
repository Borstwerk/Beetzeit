import { describe, expect, it } from 'vitest';
import { DEMO_BED, DEMO_HISTORY, DEMO_PLANTINGS } from '../src/app/demoGarden';
import { overlaps } from '../src/domain/area';
import { plantById } from '../src/domain/catalog';
import { toDate } from '../src/domain/calendar';
import { growTogether } from '../src/domain/neighbours';
import { rotationIssues } from '../src/domain/rotation';

const ALL = [...DEMO_PLANTINGS, ...DEMO_HISTORY];

describe('Beispielgarten', () => {
  it('passt ins Beet und belegt kein Feld doppelt', () => {
    for (const planting of ALL) {
      const { x, y, w, h } = planting.area;
      expect(x + w).toBeLessThanOrEqual(DEMO_BED.cols);
      expect(y + h).toBeLessThanOrEqual(DEMO_BED.rows);
      const clash = ALL.find(
        (other) => other !== planting && growTogether(planting, other) && overlaps(planting.area, other.area),
      );
      expect(clash?.id, `${planting.id} überschneidet sich`).toBeUndefined();
    }
  });

  it('sät und pflanzt nur in passenden Monaten', () => {
    for (const planting of DEMO_PLANTINGS) {
      const plant = plantById(planting.plantId);
      if (plant.perennial) continue;
      const [from, to] = plant.calendar.plantOut ?? plant.calendar.sow ?? [1, 12];
      const { month } = toDate(planting.from);
      const inSeason = from <= to ? month >= from && month <= to : month >= from || month <= to;
      expect(inSeason, `${planting.id} beginnt im Monat ${month}`).toBe(true);
    }
  });

  it('enthält genau einen Fruchtfolgefehler zum Entdecken: Tomate nach Kartoffel', () => {
    const issues = DEMO_PLANTINGS.flatMap((p) => rotationIssues(p, DEMO_HISTORY));
    expect(issues.map((issue) => issue.earlier.plantId)).toEqual(['kartoffel']);
  });
});
