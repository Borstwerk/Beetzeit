import type { BedGroup } from './bedGroup';
import { DAYS_PER_YEAR, gardenDay } from './calendar';
import { plantById } from './catalog';
import { growthAt, smoothstep } from './growth';
import type { Region } from './region';
import { standsOn, type SeasonEvent } from './season';
import type { GardenDay, Planting, SeasonEventKind } from './types';

/** Was im Film einen Satz wert ist. Abräumen und Düngen gehören zum Garten, aber nicht auf die Leinwand. */
export type MomentKind = 'start' | 'bloom' | 'harvest';

export interface Moment {
  readonly kind: MomentKind;
  /** Jede Pflanze kommt je Art nur einmal vor, auch wenn sie mehrmals gesät wird. */
  readonly plantIds: readonly [string, ...string[]];
}

/** Ein Abschnitt des Films, lang genug, um einen Satz zu lesen. */
export interface Chapter {
  /** Der mittlere Tag. Wer wenig Bewegung möchte, sieht von jedem Abschnitt nur dieses Bild. */
  readonly day: GardenDay;
  readonly moment: Moment | undefined;
}

/** Das Gartenjahr als kurzer Film: von der ersten Pflanze bis zum Winter und zurück zum schönsten Tag. */
export interface YearFilm {
  readonly seconds: number;
  /** Womit das Jahr beginnt. Darauf liegt am Anfang der Blick. */
  readonly opening: Planting;
  readonly chapters: readonly Chapter[];
  /** Der Tag, an dem am meisten wächst und reif ist. Damit endet der Film. */
  readonly finale: GardenDay;
  readonly dayAt: (seconds: number) => GardenDay;
}

export const CHAPTER_SECONDS = 2.6;
const REWIND_SECONDS = 2.8;
/** Ein langes Gartenjahr füllt zehn Abschnitte, ein kurzer Rest davon nur wenige. */
const CHAPTERS = { fewest: 3, most: 10, daysEach: 26 } as const;

/** Wie lange ein Tag zu sehen ist, im Verhältnis zu einem Tag, an dem einfach alles wächst. */
const PACE = { empty: 0.35, usual: 1, moment: 2.2, opening: 4 } as const;
/** So viele Tage vorher und nachher wird der Film langsamer. */
const MOMENT_REACH = 6;
/** So lange bleibt der Blick anfangs auf dem ersten Grün. */
const OPENING_DAYS = 32;

const MOMENT_OF: Readonly<Partial<Record<SeasonEventKind, MomentKind>>> = {
  sow: 'start',
  plantOut: 'start',
  bloom: 'bloom',
  harvest: 'harvest',
};
/** Passiert vieles auf einmal, zählt das Schönste. */
const BEST_FIRST: readonly MomentKind[] = ['harvest', 'bloom', 'start'];

interface DatedMoment {
  readonly day: GardenDay;
  readonly kind: MomentKind;
  readonly plantId: string;
}

/** `undefined`, wenn in diesem Jahr nichts beginnt, blüht oder reif wird. */
export function yearFilm({ year, region, plantings, events }: BedGroup): YearFilm | undefined {
  const first = events.find(({ kind }) => MOMENT_OF[kind]);
  if (!first) return undefined;
  const moments = firstMoments(events);
  const lastDay = gardenDay(year, DAYS_PER_YEAR);
  const count = chapterCount(lastDay - first.day);
  const running = count * CHAPTER_SECONDS;
  const dayWhile = pacedDays(first.day, lastDay, plantings, moments);
  const finale = fullestDay(plantings, first.day, lastDay, region);
  return {
    seconds: running + REWIND_SECONDS,
    opening: first.planting,
    finale,
    chapters: Array.from({ length: count }, (_, index) => ({
      day: Math.round(dayWhile((index + 0.5) / count)),
      moment: bestMoment(moments, dayWhile((index - 0.5) / count), dayWhile((index + 0.5) / count)),
    })),
    dayAt: (seconds) => {
      if (seconds <= running) return dayWhile(seconds / running);
      return lastDay + (finale - lastDay) * smoothstep(0, REWIND_SECONDS, seconds - running);
    },
  };
}

function chapterCount(days: number): number {
  return Math.min(CHAPTERS.most, Math.max(CHAPTERS.fewest, Math.round(days / CHAPTERS.daysEach)));
}

function firstMoments(events: readonly SeasonEvent[]): DatedMoment[] {
  const moments = new Map<string, DatedMoment>();
  for (const { day, kind: eventKind, planting } of events) {
    const kind = MOMENT_OF[eventKind];
    const key = `${kind}|${planting.plantId}`;
    if (kind && !moments.has(key)) moments.set(key, { day, kind, plantId: planting.plantId });
  }
  return [...moments.values()];
}

/** Was nach `from` bis `to` geschieht, aber nur eine Art davon: Mehr als einen Satz liest niemand mit. */
function bestMoment(moments: readonly DatedMoment[], from: GardenDay, to: GardenDay): Moment | undefined {
  const happening = moments.filter(({ day }) => day > from && day <= to);
  const kind = BEST_FIRST.find((candidate) => happening.some((moment) => moment.kind === candidate));
  const [first, ...others] = happening.filter((moment) => moment.kind === kind).map(({ plantId }) => plantId);
  return kind && first !== undefined ? { kind, plantIds: [first, ...others] } : undefined;
}

/**
 * Macht aus einem Anteil der Laufzeit einen Tag. Bei der ersten Pflanze und bei jeder Ernte verweilt der Film, über
 * ein leeres Beet eilt er hinweg.
 */
function pacedDays(
  from: GardenDay,
  to: GardenDay,
  plantings: readonly Planting[],
  moments: readonly DatedMoment[],
): (share: number) => GardenDay {
  const elapsed = [0];
  for (let day = from; day < to; day++) {
    elapsed.push((elapsed.at(-1) ?? 0) + paceOn(day, from, plantings, moments));
  }
  const total = elapsed.at(-1) ?? 0;
  return (share) => {
    const wanted = Math.min(1, Math.max(0, share)) * total;
    const next = Math.max(
      1,
      elapsed.findIndex((time) => time >= wanted),
    );
    const [before = 0, after = 0] = [elapsed[next - 1], elapsed[next]];
    return Math.min(to, from + next - 1 + (after > before ? (wanted - before) / (after - before) : 0));
  };
}

function paceOn(
  day: GardenDay,
  firstDay: GardenDay,
  plantings: readonly Planting[],
  moments: readonly DatedMoment[],
): number {
  const nearest = Math.min(...moments.map((moment) => Math.abs(moment.day - day)));
  const usual = plantings.some((planting) => standsOn(planting, day)) ? PACE.usual : PACE.empty;
  return (
    usual +
    PACE.moment * Math.max(0, 1 - nearest / MOMENT_REACH) +
    PACE.opening * Math.max(0, 1 - (day - firstDay) / OPENING_DAYS)
  );
}

function fullestDay(
  plantings: readonly Planting[],
  from: GardenDay,
  to: GardenDay,
  region: Region,
): GardenDay {
  let best = { day: from, splendour: -1 };
  for (let day = from; day <= to; day++) {
    const splendour = plantings.reduce((sum, planting) => sum + splendourOf(planting, day, region), 0);
    if (splendour > best.splendour) best = { day, splendour };
  }
  return best.day;
}

/** Wie viel eine Pflanzung an einem Tag hermacht: große, grüne Flächen zählen, Reifes zählt doppelt. */
function splendourOf(planting: Planting, day: GardenDay, region: Region): number {
  const state = growthAt(plantById(planting.plantId), planting, day, region);
  if (!state) return 0;
  const { size, foliage, fading, ripeness } = state;
  return planting.area.w * planting.area.h * size * foliage * (1 - fading) * (1 + ripeness);
}
