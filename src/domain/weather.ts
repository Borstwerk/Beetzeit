import { fromIsoDate, yearOf } from './calendar';
import { kindOf, plantById } from './catalog';
import { FROST_TENDER } from './catalog/frostTender';
import { isDone } from './progress';
import { standsOn } from './season';
import type { Garden, GardenDay, Plant, Planting } from './types';
import { LITRES_PER_SQUARE_METRE } from './watering';

/** Vorhersage für einen Tag. */
export interface DayWeather {
  readonly day: GardenDay;
  /** Tiefste Lufttemperatur in 2 Metern Höhe. */
  readonly lowest: number;
  /** Regen in Litern je Quadratmeter. */
  readonly rain: number;
}

export type WeatherReport =
  | { readonly kind: 'off' }
  | { readonly kind: 'loading' }
  /** Kein Internet oder der Wetterdienst antwortet nicht. */
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'forecast'; readonly days: readonly DayWeather[] };

export interface FrostWarning {
  readonly day: GardenDay;
  readonly lowest: number;
  /** Was keinen Frost verträgt und an dem Tag draußen steht. */
  readonly plants: readonly Plant[];
  readonly hasPots: boolean;
}

/** In klaren Nächten friert es am Boden schon, wenn die Vorhersage noch Plusgrade nennt. */
export const GROUND_FROST_BELOW = 3;

/** Liest die Antwort von Open-Meteo. `undefined`, wenn sie anders aussieht als erwartet. */
export function readForecast(answer: unknown): readonly DayWeather[] | undefined {
  const { time, temperature_2m_min: lowest, precipitation_sum: rain } = dailyOf(answer);
  if (!Array.isArray(time) || !Array.isArray(lowest) || !Array.isArray(rain)) return undefined;
  const days = time.flatMap((date: unknown, index): DayWeather[] => {
    const day = typeof date === 'string' ? fromIsoDate(date) : undefined;
    const [coldest, litres] = [lowest[index] as unknown, rain[index] as unknown];
    if (day === undefined || typeof coldest !== 'number' || typeof litres !== 'number') return [];
    return [{ day, lowest: coldest, rain: litres }];
  });
  return days.length > 0 ? days : undefined;
}

function dailyOf(answer: unknown): Record<string, unknown> {
  if (typeof answer !== 'object' || answer === null || !('daily' in answer)) return {};
  const { daily } = answer;
  return typeof daily === 'object' && daily !== null ? (daily as Record<string, unknown>) : {};
}

/** Der nächste Tag, an dem Frost etwas im Garten schaden kann. Heute ist es zum Abdecken zu spät. */
export function frostWarning(
  garden: Garden,
  days: readonly DayWeather[],
  today: GardenDay,
): FrostWarning | undefined {
  for (const { day, lowest } of days) {
    if (day <= today || lowest > GROUND_FROST_BELOW) continue;
    const atRisk = tenderPlantings(garden, day).filter(
      ({ bedId }) => lowest <= 0 || !isCovered(garden, bedId),
    );
    if (atRisk.length === 0) continue;
    return {
      day,
      lowest,
      plants: [...new Set(atRisk.map(({ plantId }) => plantId))].map(plantById),
      hasPots: atRisk.some(({ bedId }) => bedOf(garden, bedId)?.kind === 'pot'),
    };
  }
  return undefined;
}

function tenderPlantings({ plantings }: Garden, day: GardenDay): Planting[] {
  return plantings.filter(
    (planting) =>
      standsOn(planting, day) &&
      !isDone(planting, 'clear', yearOf(planting.to)) &&
      FROST_TENDER.includes(kindOf(plantById(planting.plantId))),
  );
}

function isCovered(garden: Garden, bedId: string): boolean {
  return bedOf(garden, bedId)?.cover !== undefined;
}

function bedOf({ beds }: Garden, bedId: string): Garden['beds'][number] | undefined {
  return beds.find(({ id }) => id === bedId);
}

/** Regen von heute und morgen, wenn er einmal Gießen ersetzt. */
export function wateringRain(days: readonly DayWeather[], today: GardenDay): number | undefined {
  const litres = days
    .filter(({ day }) => day === today || day === today + 1)
    .reduce((sum, { rain }) => sum + rain, 0);
  return litres >= LITRES_PER_SQUARE_METRE ? Math.round(litres) : undefined;
}
