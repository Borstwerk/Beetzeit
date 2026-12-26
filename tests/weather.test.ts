import { describe, expect, it } from 'vitest';
import { forecastUrl } from '../src/app/weatherReporting';
import { PLANTS } from '../src/domain/catalog';
import { FROST_TENDER } from '../src/domain/catalog/frostTender';
import { firstStartMonth } from '../src/domain/cover';
import { frostWarning, readForecast, wateringRain, type DayWeather } from '../src/domain/weather';
import { calmText, frostText } from '../src/ui/weatherText';
import { BED, aGarden, aPlanting, on } from './builders';

const TODAY = on(20, 5);
const forecast = (...nights: readonly number[]): readonly DayWeather[] =>
  nights.map((lowest, index) => ({ day: TODAY + index, lowest, rain: 0 }));

const tomato = aPlanting();
const kale = aPlanting({ plantId: 'gruenkohl', area: { x: 4, y: 0, w: 2, h: 2 } });

describe('Frostwarnung', () => {
  it('nennt den nächsten kalten Tag und nur, was keinen Frost verträgt', () => {
    const warning = frostWarning(aGarden(tomato, kale), forecast(8, 6, -1.4, -3), TODAY);
    expect(warning).toMatchObject({ day: TODAY + 2, lowest: -1.4, hasPots: false });
    expect(warning?.plants.map(({ id }) => id)).toEqual(['tomate']);
  });

  it('warnt nicht für heute, denn die Nacht ist schon vorbei', () => {
    expect(frostWarning(aGarden(tomato), forecast(-2, 9, 9, 9), TODAY)).toBeUndefined();
  });

  it('warnt schon bei wenig über null, aber nicht unter einem Schutz', () => {
    const covered = { ...aGarden(tomato), beds: [{ ...BED, cover: 'fleece' as const }] };
    expect(frostWarning(aGarden(tomato), forecast(8, 2.5), TODAY)).toBeDefined();
    expect(frostWarning(aGarden(tomato), forecast(8, 3.5), TODAY)).toBeUndefined();
    expect(frostWarning(covered, forecast(8, 2.5), TODAY)).toBeUndefined();
    expect(frostWarning(covered, forecast(8, -1), TODAY)).toBeDefined();
  });

  it('lässt weg, was noch nicht oder nicht mehr draußen steht', () => {
    const cleared = { ...tomato, done: [{ kind: 'clear' as const, year: 2027 }] };
    const later = aPlanting({ from: TODAY + 3 });
    expect(frostWarning(aGarden(cleared, later), forecast(8, -1, -1), TODAY)).toBeUndefined();
  });

  it('erklärt, wann es kalt wird und was zu tun ist', () => {
    const inPots = { ...aGarden(tomato), beds: [{ ...BED, kind: 'pot' as const }] };
    const warning = frostWarning(inPots, forecast(8, -1.4), TODAY);
    const text = warning ? frostText(warning).join(' ') : '';
    expect(text).toContain('Am Freitag, 21. Mai, sinkt es auf −1\u00a0Grad.');
    expect(text).toContain('Tomate');
    expect(text).toContain('Hauswand');
  });

  it('sagt auch, wenn nichts zu tun ist', () => {
    expect(calmText(forecast(1, 7.6, 9), TODAY)).toContain('Kälter als 8\u00a0Grad wird es nicht');
    expect(calmText(forecast(1, -0.3), TODAY)).toContain('bis zu 0\u00a0Grad');
  });
});

describe('Regen', () => {
  const rainy = (...litres: readonly number[]): readonly DayWeather[] =>
    litres.map((rain, index) => ({ day: TODAY + index, lowest: 9, rain }));

  it('ersetzt das Gießen erst, wenn heute und morgen genug fällt', () => {
    expect(wateringRain(rainy(9, 6.4, 0), TODAY)).toBe(15);
    expect(wateringRain(rainy(9, 5, 30), TODAY)).toBeUndefined();
  });
});

describe('Antwort des Wetterdienstes', () => {
  const daily = {
    time: ['2027-05-20', '2027-05-21'],
    temperature_2m_min: [8.1, null],
    precipitation_sum: [0, 2.5],
  };

  it('liest die Tage und lässt lückenhafte weg', () => {
    expect(readForecast({ daily })).toEqual([{ day: TODAY, lowest: 8.1, rain: 0 }]);
  });

  it.each([
    undefined,
    null,
    'x',
    {},
    { daily: null },
    { daily: { time: 'x' } },
    { error: true, reason: 'x' },
  ])('erkennt %j als unbrauchbar', (answer) => {
    expect(readForecast(answer)).toBeUndefined();
  });

  it('bekommt den Ort nur grob gerundet', () => {
    const url = new URL(forecastUrl({ lat: 48.8437, lon: 10.0912, height: 483 }));
    expect(Object.fromEntries(url.searchParams)).toEqual({
      latitude: '48.8',
      longitude: '10.1',
      elevation: '500',
      daily: 'temperature_2m_min,precipitation_sum',
      timezone: 'Europe/Berlin',
      forecast_days: '4',
    });
  });
});

describe('Frostempfindliche Pflanzen', () => {
  it('stehen im Katalog und dürfen fast alle erst ab Mai hinaus', () => {
    const tender = PLANTS.filter(({ id }) => FROST_TENDER.includes(id));
    expect(tender).toHaveLength(FROST_TENDER.length);
    const early = tender.filter((plant) => firstStartMonth(plant) < 5).map(({ id }) => id);
    expect(early.sort()).toEqual(['kartoffel', 'sonnenblume']);
  });
});
