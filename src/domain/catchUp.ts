import { plantById } from './catalog';
import { yearOf } from './calendar';
import { careUntil } from './care';
import { occupantsOf } from './garden';
import { lastHarvestDay } from './growth';
import { isOverdue } from './progress';
import type { Region } from './region';
import { gapAround, nextChance, type Period, type Site } from './schedule';
import { seasonEvents, tasksFrom, type SeasonEvent, type Task } from './season';
import type { Garden, GardenDay, Planting } from './types';
import type { WoodyChore } from './woodyPlants';

/** Ob sich eine verpasste Aufgabe noch lohnt. */
export type CatchUp =
  /** Säen oder pflanzen geht noch, ab `from` (heute oder später) bis `until`. */
  | {
      readonly kind: 'start';
      readonly from: GardenDay;
      readonly until: GardenDay;
      /** Erste Ernte oder Blüte, wenn es an `from` losgeht. */
      readonly reward?: Pick<SeasonEvent, 'day' | 'kind'>;
    }
  /** Zu spät zum Säen oder Pflanzen. `nextUp` steht dabei, wenn nur die nächste Pflanze im Weg ist. */
  | { readonly kind: 'tooLate'; readonly nextUp?: Planting }
  | { readonly kind: 'harvest'; readonly until: GardenDay }
  | { readonly kind: 'harvestOver' }
  /** Pflege lohnt sich noch bis `until`. */
  | { readonly kind: 'care'; readonly until: GardenDay }
  /** Abräumen geht immer. `nextUp` braucht den Platz noch in diesem Jahr. */
  | { readonly kind: 'clear'; readonly nextUp?: Planting };

/** Verpasste Aufgabe, bei der für alle Pflanzungen dasselbe gilt. */
interface MissedTask extends Task {
  readonly catchUp: CatchUp;
}

/** Was es zum Beurteilen braucht. `today` ist der wirkliche Tag, nicht der gezeigte. */
export interface Situation {
  readonly garden: Garden;
  readonly today: GardenDay;
  readonly region: Region;
}

/** Fasst verpasste Aufgaben zusammen, aber nur, wo dieselbe Auskunft gilt. */
export function missedTasks(events: readonly SeasonEvent[], situation: Situation): MissedTask[] {
  return tasksFrom(events).flatMap(({ day, kind, plantings }) => {
    const byAnswer = new Map<string, MissedTask>();
    for (const planting of plantings) {
      const catchUp = catchUpOf({ day, kind, planting }, situation);
      const key = JSON.stringify(catchUp);
      const known = byAnswer.get(key);
      byAnswer.set(key, {
        day,
        kind,
        plantings: known ? [...known.plantings, planting] : [planting],
        catchUp,
      });
    }
    return [...byAnswer.values()];
  });
}

/** An Baum und Hecke ist nichts im Weg: Es geht, bis die Zeit vorbei ist. */
export function woodyCatchUp({ work, until }: WoodyChore): CatchUp {
  return { kind: work === 'harvest' ? 'harvest' : 'care', until };
}

/** Auskunft zu einer Aufgabe – oder `undefined`, wenn sie nicht verpasst ist oder für jede Pflanzung etwas anderes gilt. */
export function catchUpFor({ day, kind, plantings }: Task, situation: Situation): CatchUp | undefined {
  const events = plantings.map((planting) => ({ day, kind, planting }));
  if (!events.every((event) => isOverdue(event, situation.today))) return undefined;
  const [task, ...others] = missedTasks(events, situation);
  return others.length === 0 ? task?.catchUp : undefined;
}

/** Dieselbe Pflanzung zum nächsten guten Termin – oder `undefined`, wenn es zu spät ist. */
export function restarted(planting: Planting, situation: Situation): Planting | undefined {
  const chance = nextChance(
    plantById(planting.plantId),
    situation.today,
    gapFor(planting, situation),
    siteOf(planting, situation),
  );
  if (!chance) return undefined;
  const { from, to } = chance.period;
  // Wer das Abräumen später geplant hat, behält seinen Termin.
  return { ...planting, from, to: Math.max(planting.to, to) };
}

function catchUpOf({ day, kind, planting }: SeasonEvent, situation: Situation): CatchUp {
  switch (kind) {
    case 'sow':
    case 'plantOut':
      return startAnswer(planting, situation);
    case 'harvest':
    case 'bloom':
      return harvestAnswer(planting, situation);
    case 'cut':
    case 'feed':
    case 'protect':
      return { kind: 'care', until: careUntil(planting, kind, day) };
    case 'clear': {
      const nextUp = nextOccupant(planting, situation);
      return nextUp && yearOf(nextUp.from) <= yearOf(situation.today) ? { kind, nextUp } : { kind };
    }
  }
}

function startAnswer(planting: Planting, situation: Situation): CatchUp {
  const { today, region } = situation;
  const plant = plantById(planting.plantId);
  const gap = gapFor(planting, situation);
  const site = siteOf(planting, situation);
  const chance = nextChance(plant, today, gap, site);
  if (chance) {
    const { from } = chance.period;
    const later = { ...planting, ...chance.period };
    const reward = [yearOf(from), yearOf(from) + 1]
      .flatMap((year) => seasonEvents([later], year, region))
      .find(({ kind }) => kind === 'harvest' || kind === 'bloom');
    return {
      kind: 'start',
      from,
      until: chance.latestStart,
      ...(reward && { reward: { day: reward.day, kind: reward.kind } }),
    };
  }
  const hasTimeLeft = nextChance(plant, today, { ...gap, to: Infinity }, site) !== undefined;
  const nextUp = nextOccupant(planting, situation);
  return hasTimeLeft && nextUp ? { kind: 'tooLate', nextUp } : { kind: 'tooLate' };
}

function harvestAnswer(planting: Planting, { today, region }: Situation): CatchUp {
  const until = lastHarvestDay(plantById(planting.plantId), planting, yearOf(today), region);
  return until < today ? { kind: 'harvestOver' } : { kind: 'harvest', until };
}

function siteOf({ bedId }: Planting, { garden, region }: Situation): Site {
  return { region, cover: garden.beds.find(({ id }) => id === bedId)?.cover };
}

function gapFor(planting: Planting, { garden, today }: Situation): Period {
  // Zu früh kommt niemand in die Quere: Gesucht wird ohnehin erst ab heute.
  return gapAround(today, othersAt(planting, garden)) ?? { from: today, to: planting.to };
}

function nextOccupant(planting: Planting, { garden }: Situation): Planting | undefined {
  return othersAt(planting, garden)
    .filter((other) => other.from > planting.to)
    .sort((a, b) => a.from - b.from)[0];
}

function othersAt({ id, bedId, area }: Planting, garden: Garden): Planting[] {
  return occupantsOf(garden, bedId, area).filter((other) => other.id !== id);
}
