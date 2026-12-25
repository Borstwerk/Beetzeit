import { plantById } from './catalog';
import { firstHarvestDay } from './growth';
import type { DayOfYear, Planting } from './types';

export type SeasonEventKind = 'sow' | 'plantOut' | 'harvest' | 'bloom' | 'clear';

export interface SeasonEvent {
  readonly day: DayOfYear;
  readonly kind: SeasonEventKind;
  readonly planting: Planting;
}

/** Alles, was im Gartenjahr zu tun ist, nach Datum sortiert. */
export function seasonEvents(plantings: readonly Planting[]): SeasonEvent[] {
  return plantings.flatMap(eventsOf).sort((a, b) => a.day - b.day);
}

export function eventsBetween(events: readonly SeasonEvent[], from: DayOfYear, to: DayOfYear): SeasonEvent[] {
  return events.filter((event) => event.day >= from && event.day <= to);
}

function eventsOf(planting: Planting): SeasonEvent[] {
  const plant = plantById(planting.plantId);
  const events: SeasonEvent[] = [];
  // Dauerkulturen stehen schon, dort beginnt keine neue Pflanzung.
  if (!plant.perennial) {
    events.push({ day: planting.from, kind: plant.calendar.plantOut ? 'plantOut' : 'sow', planting });
    events.push({ day: planting.to, kind: 'clear', planting });
  }
  const harvest = firstHarvestDay(plant, planting);
  if (harvest !== undefined) {
    events.push({ day: harvest, kind: plant.category === 'companion' ? 'bloom' : 'harvest', planting });
  }
  return events;
}
