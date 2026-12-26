import { describe, expect, it } from 'vitest';
import { BED_IDEAS, type BedIdea } from '../src/domain/catalog/bedIdeas';
import { PLANTS, plantById } from '../src/domain/catalog';
import { firstStartMonth } from '../src/domain/cover';
import { HARVEST_SEASONS, harvestPeriod, ripensDuring } from '../src/domain/harvestSeasons';
import { neighboursOf } from '../src/domain/neighbours';
import { planBed } from '../src/domain/planner';
import { GERMANY } from '../src/domain/region';
import type { Bed, Plant } from '../src/domain/types';
import { BED, on } from './builders';

const WINDOW_BOX: Bed = { id: 'kasten', name: 'Kasten', kind: 'pot', cols: 4, rows: 1, depthCm: 20 };

function planFor(bed: Bed, { plantIds, season }: BedIdea) {
  const garden = { beds: [bed], plantings: [] };
  const harvest = HARVEST_SEASONS.filter(({ id }) => id === season).map((s) => harvestPeriod(s, 2027))[0];
  return planBed({
    garden,
    bed,
    region: GERMANY,
    from: on(1, 1),
    wishes: plantIds,
    harvest,
    fillGaps: false,
  });
}

describe('Beet-Ideen', () => {
  it.each(BED_IDEAS.map((idea) => [idea.name, idea] as const))(
    '„%s“ passt in ein übliches Beet und verträgt sich',
    (_, idea) => {
      const { wanted, leftOut } = planFor({ ...BED, rows: 5 }, idea);
      expect(leftOut.map(({ plant }) => plant.name)).toEqual([]);
      const quarrels = wanted.filter((planting) =>
        neighboursOf(planting, wanted).some(({ relation }) => relation.kind === 'bad'),
      );
      expect(quarrels.map(({ plantId }) => plantId)).toEqual([]);
    },
  );

  it('bringt die Kräuter auch in einem Balkonkasten unter', () => {
    const herbs = BED_IDEAS.find(({ name }) => name.includes('Balkon'));
    expect(herbs && planFor(WINDOW_BOX, herbs).leftOut).toEqual([]);
    expect(herbs?.plantIds).toHaveLength(4);
  });

  it('heißt jede Idee anders', () => {
    expect(new Set(BED_IDEAS.map(({ name }) => name)).size).toBe(BED_IDEAS.length);
  });
});

describe('Beet nach Erntezeit', () => {
  const seasonal = BED_IDEAS.filter(({ season }) => season !== undefined);

  it('gibt es für jede Jahreszeit', () => {
    expect(seasonal.map(({ season }) => season)).toEqual(HARVEST_SEASONS.map(({ id }) => id));
  });

  it.each(HARVEST_SEASONS.map((season) => [season.name, season] as const))(
    '%s: Die Ernte beginnt in dieser Zeit, und zur Wahl steht nur, was dann reif wird',
    (_, season) => {
      const harvest = harvestPeriod(season, 2027);
      const [idea] = seasonal.filter((other) => other.season === season.id);
      const { wanted } = planFor({ ...BED, rows: 5 }, idea ?? { name: '', about: '', plantIds: [] });
      expect(wanted.length).toBeGreaterThan(0);
      for (const { plantId, from } of wanted) {
        const firstDay = from + plantById(plantId).growth.daysToHarvest;
        expect(firstDay, plantId).toBeGreaterThanOrEqual(harvest.from);
        expect(firstDay, plantId).toBeLessThanOrEqual(harvest.to);
        expect(ripensDuring(plantById(plantId), harvest, on(1, 1), { region: GERMANY })).toBe(true);
      }
    },
  );

  it('schickt für eine frühe Ernte nichts in den Frost', () => {
    const [spring] = HARVEST_SEASONS;
    if (!spring) throw new Error('Kein Frühling');
    const harvest = harvestPeriod(spring, 2027);
    const early = PLANTS.filter((plant) => ripensDuring(plant, harvest, on(1, 1), { region: GERMANY }));
    expect(early.length).toBeGreaterThan(20);
    const isFromMay = (plant: Plant): boolean => firstStartMonth(plant) >= 5;
    for (const plant of early.filter(isFromMay)) {
      const [planting] = planFor(BED, {
        name: '',
        about: '',
        plantIds: [plant.id],
        season: 'spring',
      }).wanted;
      expect(planting?.from, plant.name).toBeGreaterThanOrEqual(on(15, 5));
    }
    expect(early.map(({ id }) => id)).not.toContain('cocktailtomate');
  });

  it('sagt, was zu der Zeit nicht reif wird', () => {
    const idea = { name: '', about: '', plantIds: ['tomate'], season: 'spring' } as const;
    expect(planFor(BED, idea).leftOut).toMatchObject([
      { reason: 'Zu der gewünschten Zeit wird es hier nicht reif.' },
    ]);
  });

  it('lässt Mehrjähriges weg und merkt, wann es zu spät ist', () => {
    const [spring] = HARVEST_SEASONS;
    if (!spring) throw new Error('Kein Frühling');
    const harvest = harvestPeriod(spring, 2027);
    const site = { region: GERMANY };
    expect(ripensDuring(plantById('erdbeere'), harvest, on(1, 1), site)).toBe(false);
    expect(ripensDuring(plantById('radieschen'), harvest, on(1, 1), site)).toBe(true);
    expect(ripensDuring(plantById('radieschen'), harvest, on(15, 6), site)).toBe(false);
  });
});
