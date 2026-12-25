import { dayOf, gardenDay } from '../domain/calendar';
import type { GardenDay } from '../domain/types';

export function today(now = new Date()): GardenDay {
  return gardenDay(now.getFullYear(), dayOf(now.getDate(), now.getMonth() + 1));
}
