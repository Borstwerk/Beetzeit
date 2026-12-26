import { describe, expect, it } from 'vitest';
import { PLANTS } from '../src/domain/catalog';
import { FRUGAL, THIRSTY } from '../src/domain/catalog/waterNeeds';
import { wateringPlan } from '../src/domain/watering';
import { wateringTexts } from '../src/ui/wateringText';
import { BED, aPlanting, drawnBed, on } from './builders';

const SUMMER_DAY = on(10, 7);

describe('Gießen', () => {
  it('rechnet mit 15 Litern je Quadratmeter bepflanzter Fläche', () => {
    const planting = aPlanting({ area: { x: 0, y: 0, w: 4, h: 4 } });
    expect(wateringPlan(BED, [planting], SUMMER_DAY)).toMatchObject({ litres: 15, isPlanted: true });
  });

  it('nimmt bei leerem Beet die ganze Erde, aber nicht die Wege', () => {
    expect(wateringPlan(BED, [], SUMMER_DAY)).toMatchObject({ litres: 30, isPlanted: false });
    expect(
      wateringPlan(drawnBed('####....', '####....', '####....', '####....'), [], SUMMER_DAY).litres,
    ).toBe(15);
  });

  it('zählt nur, was an diesem Tag hier steht', () => {
    const elsewhere = aPlanting({ bedId: 'anderes' });
    const later = aPlanting({ from: on(1, 8) });
    expect(wateringPlan(BED, [elsewhere, later], SUMMER_DAY).isPlanted).toBe(false);
  });

  it('nennt Durstige und Genügsame einmal, auch wenn sie mehrmals im Beet stehen', () => {
    const plantings = [
      aPlanting(),
      aPlanting(),
      aPlanting({ plantId: 'thymian' }),
      aPlanting({ plantId: 'spinat' }),
    ];
    const { thirsty, frugal } = wateringPlan(BED, plantings, SUMMER_DAY);
    expect(thirsty.map(({ id }) => id)).toEqual(['tomate']);
    expect(frugal.map(({ id }) => id)).toEqual(['thymian']);
  });

  it('richtet sich nach der Jahreszeit', () => {
    const rhythmOn = (day: number): string =>
      wateringTexts(wateringPlan(BED, [], day), { kind: 'raised' }).rhythm;
    expect(rhythmOn(SUMMER_DAY)).toContain('alle zwei Tage');
    expect(rhythmOn(on(10, 4))).toContain('Regen');
    expect(rhythmOn(on(10, 1))).toContain('nicht gießen');
  });

  it('erinnert bei Pflanzsteinen daran, dass sie schneller trocknen', () => {
    const stonesOn = (day: number, stoneFields?: 1) =>
      wateringTexts(wateringPlan(BED, [], day), { kind: 'raised', ...(stoneFields && { stoneFields }) })
        .stones;
    expect(stonesOn(SUMMER_DAY, 1)).toContain('trocknet schneller');
    expect(stonesOn(on(10, 1), 1)).toBeUndefined();
    expect(stonesOn(SUMMER_DAY)).toBeUndefined();
  });

  it('sagt die Menge in Gießkannen, für Töpfe dagegen gar nicht', () => {
    const plan = wateringPlan(BED, [], SUMMER_DAY);
    expect(wateringTexts(plan, { kind: 'raised' }).amount).toContain('30 Liter, also 3 große Gießkannen');
    expect(wateringTexts(plan, { kind: 'pot' }).amount).toBeUndefined();
  });

  it('kennt nur Pflanzen aus dem Katalog, und keine ist zugleich durstig und genügsam', () => {
    expect(PLANTS.map(({ id }) => id)).toEqual(expect.arrayContaining([...THIRSTY, ...FRUGAL]));
    expect(THIRSTY.filter((id) => FRUGAL.includes(id))).toEqual([]);
  });
});
