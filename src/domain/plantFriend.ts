import { yearOf } from './calendar';
import { plantById } from './catalog';
import { plantCount } from './garden';
import { firstHarvestDay, growthAt, type GrowthState } from './growth';
import { isDone } from './progress';
import type { Region } from './region';
import type { Garden, GardenDay, Planting } from './types';

/** Länger passt kein Name auf das Schild im Beet. */
export const MAX_NICKNAME = 20;

/** Eine Pflanzung, die einen Namen bekommen hat. */
export type PlantFriend = Planting & { readonly nickname: string };

/** Ein leerer Name nimmt den alten weg. */
export function withNickname(planting: Planting, name: string): Planting {
  const { nickname: previous, ...unnamed } = planting;
  const nickname = name.trim().slice(0, MAX_NICKNAME).trim();
  if (nickname === (previous ?? '')) return planting;
  return nickname ? { ...unnamed, nickname } : unnamed;
}

export function isFriend(planting: Planting): planting is PlantFriend {
  return planting.nickname !== undefined;
}

/** Wen man besuchen kann, auch wenn er erst noch einzieht. */
export function friendsIn({ plantings }: Garden, today: GardenDay): PlantFriend[] {
  return plantings.filter(isFriend).filter((planting) => today <= planting.to && !isCleared(planting));
}

function isCleared(planting: Planting): boolean {
  return isDone(planting, 'clear', yearOf(planting.to));
}

interface Living {
  /** Tage seit dem Einzug ins Beet. */
  readonly daysHere: number;
  /** Gleiche Pflanzen daneben. */
  readonly siblings: number;
}

type Mood = 'growing' | 'ripe' | 'fading';

const MOODS: Readonly<Record<GrowthState['phase'], Mood>> = {
  growing: 'growing',
  harvest: 'ripe',
  fading: 'fading',
  resting: 'fading',
};

/** Wie es der Pflanze an einem Tag vermutlich geht. */
export type Visit =
  | { readonly kind: 'notYet'; readonly daysLeft: number }
  | { readonly kind: 'gone' }
  | (Living & { readonly kind: 'asleep' })
  | (Living & {
      readonly kind: 'awake';
      /** Aus dem Wachstumsmodell geschätzt. */
      readonly heightCm: number;
      readonly mood: Mood;
      /** Tage bis zur ersten Ernte oder Blüte, solange sie noch bevorsteht. */
      readonly daysToRipe?: number;
    });

export function visitOn(planting: Planting, today: GardenDay, region: Region): Visit {
  if (today < planting.from) return { kind: 'notYet', daysLeft: planting.from - today };
  const plant = plantById(planting.plantId);
  const state = growthAt(plant, planting, today, region);
  if (!state || isCleared(planting)) return { kind: 'gone' };
  const living: Living = {
    daysHere: today - planting.from,
    siblings: plantCount(plant, planting.area) - 1,
  };
  if (state.phase === 'resting') return { ...living, kind: 'asleep' };
  const mood = MOODS[state.phase];
  const ripeDay = [yearOf(today), yearOf(today) + 1]
    .map((year) => firstHarvestDay(plant, planting, year, region))
    .find((day) => day !== undefined && day > today);
  return {
    ...living,
    kind: 'awake',
    heightCm: Math.round(plant.growth.heightCm * state.size),
    mood,
    ...(mood === 'growing' && ripeDay !== undefined ? { daysToRipe: ripeDay - today } : {}),
  };
}
