import { describe, expect, it } from 'vitest';
import { OPEN_END, toDate, yearOf } from '../src/domain/calendar';
import { GERMANY } from '../src/domain/region';
import { standsOn } from '../src/domain/season';
import { pictureDays, tasksByMonth } from '../src/domain/yearPlan';
import { BED, aGarden, aPlanting, on } from './builders';

const radish = aPlanting({ plantId: 'radieschen', from: on(20, 3), to: on(8, 5) });
const tomato = aPlanting();
const garlic = aPlanting({ plantId: 'knoblauch', from: on(10, 10, 2026), to: on(10, 7) });
const rhubarb = aPlanting({ plantId: 'rhabarber', from: on(1, 10, 2025), to: OPEN_END });

describe('Bilder für den Beetplan', () => {
  it('zeigen jede Pflanzung des Jahres mindestens einmal', () => {
    const all = [radish, tomato, garlic, rhubarb];
    const days = pictureDays(all, 2027);
    for (const planting of all) expect(days.some((day) => standsOn(planting, day))).toBe(true);
    expect(days.every((day) => yearOf(day) === 2027)).toBe(true);
  });

  it('kommen mit so wenigen Tagen aus wie möglich', () => {
    expect(pictureDays([tomato, rhubarb], 2027)).toHaveLength(1);
    expect(pictureDays([radish, tomato, garlic, rhubarb], 2027)).toHaveLength(2);
    expect(pictureDays([], 2027)).toEqual([]);
  });

  it('lassen andere Jahre weg', () => {
    expect(pictureDays([aPlanting({ from: on(1, 5, 2026), to: on(1, 9, 2026) })], 2027)).toEqual([]);
  });
});

describe('Gartenkalender', () => {
  it('ordnet jede Aufgabe ihrem Monat zu und lässt leere Monate weg', () => {
    const months = tasksByMonth(aGarden(tomato), [BED], 2027, GERMANY);
    expect(months.map(({ month }) => month)).toEqual([5, 6, 7, 10]);
    for (const { month, tasks } of months) {
      for (const { day } of tasks) expect(toDate(day)).toMatchObject({ month, year: 2027 });
    }
  });

  it('führt keine Blüte auf, denn dabei ist nichts zu tun', () => {
    const marigold = aPlanting({ plantId: 'ringelblume', from: on(15, 4), to: on(20, 9) });
    const kinds = tasksByMonth(aGarden(marigold), [BED], 2027, GERMANY).flatMap(({ tasks }) =>
      tasks.map(({ kind }) => kind),
    );
    expect(kinds).not.toContain('bloom');
    expect(kinds).toContain('clear');
  });
});
