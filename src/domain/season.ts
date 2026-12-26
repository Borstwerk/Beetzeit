import { plantById } from './catalog';
import { careIn } from './care';
import { DAYS_PER_YEAR, gardenDay, yearOf } from './calendar';
import { firstHarvestDay } from './growth';
import type { Region } from './region';
import type { GardenDay, Planting, SeasonEventKind } from './types';

export interface SeasonEvent {
  readonly day: GardenDay;
  readonly kind: SeasonEventKind;
  readonly planting: Planting;
}

/** Was an einem Tag mit einer Pflanzenart zu tun ist, auch wenn sie an mehreren Stellen im Beet steht. */
export interface Task {
  readonly day: GardenDay;
  readonly kind: SeasonEventKind;
  readonly plantings: readonly [Planting, ...Planting[]];
}

/** Steht die Pflanzung irgendwann in diesem Jahr im Beet? */
export function standsIn(planting: Planting, year: number): boolean {
  return planting.from <= gardenDay(year, DAYS_PER_YEAR) && planting.to >= gardenDay(year, 1);
}

/** Steht die Pflanzung an diesem Tag im Beet? */
export function standsOn(planting: Planting, day: GardenDay): boolean {
  return planting.from <= day && day <= planting.to;
}

/** Alles, was in einem Gartenjahr zu tun ist, nach Datum sortiert. */
export function seasonEvents(plantings: readonly Planting[], year: number, region: Region): SeasonEvent[] {
  return plantings
    .flatMap((planting) => eventsOf(planting, year, region))
    .filter((event) => yearOf(event.day) === year)
    .sort((a, b) => a.day - b.day);
}

export function eventsBetween(events: readonly SeasonEvent[], from: GardenDay, to: GardenDay): SeasonEvent[] {
  return events.filter((event) => event.day >= from && event.day <= to);
}

/** Fasst zusammen, was am selben Tag auf dieselbe Weise zu tun ist. Die Reihenfolge bleibt. */
export function tasksFrom(events: readonly SeasonEvent[]): Task[] {
  const tasks = new Map<string, Task>();
  for (const { day, kind, planting } of events) {
    const key = [day, kind, planting.plantId].join('|');
    const known = tasks.get(key);
    tasks.set(key, { day, kind, plantings: known ? [...known.plantings, planting] : [planting] });
  }
  return [...tasks.values()];
}

/** Womit die Pflanzung beginnt. */
export function startKind({ plantId }: Planting): 'sow' | 'plantOut' {
  return plantById(plantId).calendar.plantOut ? 'plantOut' : 'sow';
}

function eventsOf(planting: Planting, year: number, region: Region): SeasonEvent[] {
  const plant = plantById(planting.plantId);
  const events: SeasonEvent[] = [
    { day: planting.from, kind: startKind(planting), planting },
    { day: planting.to, kind: 'clear', planting },
  ];
  const harvest = firstHarvestDay(plant, planting, year, region);
  if (harvest !== undefined) {
    events.push({ day: harvest, kind: plant.category === 'companion' ? 'bloom' : 'harvest', planting });
  }
  const care = careIn(planting, year, region).map(({ day, job }) => ({ day, kind: job.kind, planting }));
  return [...events, ...care];
}
