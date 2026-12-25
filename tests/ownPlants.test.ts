import { describe, expect, it } from 'vitest';
import { PLANTS, plantById } from '../src/domain/catalog';
import { readGarden, writeGarden } from '../src/domain/gardenFile';
import { guideFor } from '../src/domain/guide';
import {
  completePlant,
  guessBase,
  isInUse,
  ownPlantProblem,
  plantsFor,
  withOwnPlant,
  withoutOwnPlant,
} from '../src/domain/ownPlants';
import { GERMANY } from '../src/domain/region';
import { findRelation } from '../src/domain/relations';
import { rotationIssues } from '../src/domain/rotation';
import { shoppingList } from '../src/domain/shopping';
import { depthProblem } from '../src/domain/soilDepth';
import { suggestPlants } from '../src/domain/suggestions';
import type { Garden, OwnPlant } from '../src/domain/types';
import { BED, aGarden, aPlanting, on, summerOf } from './builders';

const HARZFEUER: OwnPlant = {
  id: 'eigen-1',
  name: 'Harzfeuer',
  basedOn: 'tomate',
  heightCm: 180,
  daysToHarvest: 55,
  color: '#e03020',
  note: 'Von Oma',
};

const gardenWith = (own: OwnPlant, garden: Garden = aGarden()): Garden => withOwnPlant(garden, own);
const place = (garden: Garden) => ({
  garden,
  bed: BED,
  area: { x: 0, y: 0, w: 2, h: 2 },
  day: on(20, 5),
  region: GERMANY,
});

describe('Eigene Pflanzen', () => {
  it('übernehmen von der Grundlage, was nicht selbst eingetragen ist', () => {
    const tomato = plantById('tomate');
    const plant = completePlant(HARZFEUER);
    expect(plant).toMatchObject({ name: 'Harzfeuer', tip: 'Von Oma', family: tomato.family });
    expect(plant.growth).toEqual({ ...tomato.growth, heightCm: 180, daysToHarvest: 55, accent: '#e03020' });
    expect(plant.calendar).toEqual(tomato.calendar);
  });

  it('kommen zu eigenen Zeiten ins Beet, gesät oder gepflanzt wie die Grundlage', () => {
    const early = completePlant({ id: 'a', name: 'A', basedOn: 'spinat', start: [2, 3] });
    expect(early.calendar).toEqual({ harvest: plantById('spinat').calendar.harvest, sow: [2, 3] });
    const late = completePlant({ id: 'b', name: 'B', basedOn: 'tomate', start: [6, 6] });
    expect(late.calendar.plantOut).toEqual([6, 6]);
    expect(late.calendar.sow).toBeUndefined();
  });

  it.each(PLANTS.map((plant) => [plant.name, plant] as const))(
    'lassen sich von %s ableiten',
    (_, { id: basedOn }) => {
      const own = { id: `eigen-${basedOn}`, name: 'Meine Sorte', basedOn };
      expect(ownPlantProblem(aGarden(), own)).toBeUndefined();
      expect(readGarden(writeGarden(gardenWith(own))).ownPlants).toEqual([own]);
    },
  );

  it('stehen in den Vorschlägen und lassen sich dort pflanzen', () => {
    const garden = gardenWith(HARZFEUER);
    expect(plantsFor(garden)).toHaveLength(PLANTS.length + 1);
    const found = suggestPlants(place(garden)).find(({ plant }) => plant.id === HARZFEUER.id);
    expect(found?.planting?.plantId).toBe(HARZFEUER.id);
    expect(suggestPlants(place(aGarden())).some(({ plant }) => plant.id === HARZFEUER.id)).toBe(false);
  });

  it('haben Nachbarn, Erdtiefe, Anbaupause und Anleitung der Grundlage', () => {
    gardenWith(HARZFEUER);
    expect(findRelation(HARZFEUER.id, 'kartoffel')).toEqual(findRelation('tomate', 'kartoffel'));
    expect(findRelation(HARZFEUER.id, 'tomate')).toBeUndefined();
    const shallow = { ...BED, depthCm: 15 } as const;
    expect(depthProblem(shallow, plantById(HARZFEUER.id))).toBe(depthProblem(shallow, plantById('tomate')));
    const earlier = aPlanting({ ...summerOf(2026) });
    expect(rotationIssues(aPlanting({ plantId: HARZFEUER.id }), [earlier])).toHaveLength(1);
    const guideOf = (plantId: string) =>
      guideFor({ kind: 'harvest', plantings: [aPlanting({ plantId })] }, { kind: 'ground' }).steps;
    expect(guideOf(HARZFEUER.id)).toEqual(guideOf('tomate'));
  });

  it('stehen unter ihrem Namen auf der Einkaufsliste', () => {
    const garden = gardenWith(HARZFEUER, aGarden(aPlanting({ plantId: HARZFEUER.id })));
    const items = shoppingList([BED], 2027, { garden, today: on(1, 1), region: GERMANY });
    expect(items.map(({ what }) => what)).toContain('Harzfeuer');
  });

  it('nehmen beim Ändern Beet und Tagebuch mit, der frühere Stand bleibt gültig', () => {
    const planted = aGarden(aPlanting({ plantId: HARZFEUER.id }), aPlanting());
    const note = { id: 'e1', day: on(1, 8), text: 'Süß', plantId: HARZFEUER.id };
    const before = gardenWith(HARZFEUER, { ...planted, journal: [note] });
    const after = withOwnPlant(before, { ...HARZFEUER, id: 'eigen-2', name: 'Harzfeuer F1' }, HARZFEUER.id);
    expect(after.ownPlants?.map(({ id }) => id)).toEqual(['eigen-2']);
    expect(after.plantings.map(({ plantId }) => plantId)).toEqual(['eigen-2', 'tomate']);
    expect(after.journal?.[0]?.plantId).toBe('eigen-2');
    expect(plantById(before.plantings[0]?.plantId ?? '').name).toBe('Harzfeuer');
  });

  it('gelten als gebraucht, solange sie im Beet oder im Tagebuch stehen', () => {
    const garden = gardenWith(HARZFEUER);
    expect(isInUse(garden, HARZFEUER.id)).toBe(false);
    expect(isInUse({ ...garden, plantings: [aPlanting({ plantId: HARZFEUER.id })] }, HARZFEUER.id)).toBe(
      true,
    );
    const journal = [{ id: 'e', day: on(1, 8), text: '', plantId: HARZFEUER.id }];
    expect(isInUse({ ...garden, journal }, HARZFEUER.id)).toBe(true);
    expect(withoutOwnPlant(garden, HARZFEUER.id).ownPlants).toEqual([]);
  });

  it('weisen doppelte Namen und unmögliche Zeiten zurück', () => {
    const garden = gardenWith(HARZFEUER);
    expect(ownPlantProblem(garden, { ...HARZFEUER, id: 'neu' })).toContain('gibt es schon');
    expect(ownPlantProblem(garden, { ...HARZFEUER, id: 'neu', name: 'tomate' })).toContain('gibt es schon');
    expect(ownPlantProblem(garden, HARZFEUER)).toBeUndefined();
    expect(ownPlantProblem(garden, { ...HARZFEUER, daysToHarvest: 300 })).toContain('nicht rechtzeitig reif');
  });

  it.each([
    ['Harzfeuer-Tomate', 'tomate'],
    ['Süßkartoffel Erato', 'suesskartoffel'],
    ['Zucchini gelb', 'zucchini'],
    ['Black Cherry', undefined],
  ])('erraten bei „%s“ die Grundlage', (name, expected) => {
    expect(guessBase(name)?.id).toBe(expected);
  });

  it.each([
    ['Kennung einer Pflanze im Katalog', { id: 'tomate' }],
    ['unbekannte Grundlage', { basedOn: 'gibtsnicht' }],
    ['Grundlage, die selbst eigen ist', { basedOn: 'eigen-1' }],
    ['Farbe mit Schadcode', { color: 'red;background:url(x)' }],
    ['unmöglicher Monat', { start: [0, 13] }],
    ['unmögliche Höhe', { heightCm: 100_000 }],
    ['unmöglicher Abstand', { spacing: { side: 99 } }],
  ])('aus einer Datei: %s wird abgelehnt', (_, change) => {
    const file = JSON.parse(writeGarden(gardenWith(HARZFEUER))) as { ownPlants: object[] };
    file.ownPlants = [{ ...HARZFEUER, ...change }];
    expect(() => readGarden(JSON.stringify(file))).toThrow();
    expect(plantById('tomate').name).toBe('Tomate');
  });
});
