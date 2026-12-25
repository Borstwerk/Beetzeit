import type { BedYear } from '../domain/bedYear';
import { DAYS_PER_YEAR, MONTH_NAMES, dayOf, formatDay, gardenDay } from '../domain/calendar';
import { familyOf, plantById } from '../domain/catalog';
import { NATURE_SEASONS, natureSeasonAt, type Region } from '../domain/region';
import { eventsBetween, tasksFrom } from '../domain/season';
import type { GardenDay, Planting } from '../domain/types';
import { button, h } from './dom';
import { natureColor } from './natureColors';
import { taskText } from './wording';

export interface TimelineOptions {
  readonly onScrub: (day: GardenDay) => void;
  readonly onTogglePlay: () => void;
}

export interface TimelineState {
  readonly bedYear: BedYear;
  readonly day: GardenDay;
  readonly isPlaying: boolean;
  readonly selectedId: string | undefined;
}

export interface Timeline {
  readonly element: HTMLElement;
  update(state: TimelineState): void;
}

/** Jahresregler. Dahinter liegt der Belegungsplan: ein Balken je Pflanzung. */
export function createTimeline({ onScrub, onTogglePlay }: TimelineOptions): Timeline {
  const slider = h('input', {
    class: 'timeline-slider',
    attributes: { type: 'range', step: '1', 'aria-label': 'Tag im Gartenjahr' },
  });
  slider.addEventListener('input', () => {
    onScrub(Number(slider.value));
  });
  const track = h('div', { class: 'timeline-track', attributes: { 'aria-hidden': 'true' } });
  const natureBand = h('div', { class: 'nature-band', attributes: { 'aria-hidden': 'true' } });
  const playButton = button('', 'play-button', onTogglePlay);
  const element = h(
    'section',
    { class: 'timeline', attributes: { 'aria-label': 'Gartenjahr' } },
    playButton,
    h('div', { class: 'timeline-body' }, createMonths(), natureBand, track, slider),
  );

  let shown: BedYear | undefined;
  let bars = new Map<Planting, HTMLElement>();

  return {
    element,
    update({ bedYear, day, isPlaying, selectedId }) {
      if (bedYear !== shown) {
        shown = bedYear;
        slider.min = String(gardenDay(bedYear.year, 1));
        slider.max = String(gardenDay(bedYear.year, DAYS_PER_YEAR));
        bars = createBars(bedYear);
        natureBand.style.background = natureGradient(bedYear);
        track.replaceChildren(...bars.values());
        track.style.setProperty('--lanes', String(laneCount(bars)));
      }
      const today = Math.round(day);
      slider.value = String(today);
      const happening = tasksFrom(eventsBetween(bedYear.events, today, today)).map(taskText);
      slider.setAttribute(
        'aria-valuetext',
        [formatDay(today), natureSeasonAt(bedYear.region, today).season.name, ...happening].join(', '),
      );
      playButton.dataset.playing = String(isPlaying);
      playButton.setAttribute('aria-label', isPlaying ? 'Anhalten' : 'Gartenjahr abspielen');
      for (const [planting, bar] of bars) {
        bar.classList.toggle('is-active', day >= planting.from && day <= planting.to);
        bar.classList.toggle('is-selected', planting.id === selectedId);
      }
    },
  };
}

/** Stelle auf der Zeitachse in Prozent. Was davor oder danach liegt, endet am Rand. */
function position(day: GardenDay, year: number): number {
  const dayInYear = day - gardenDay(year, 1);
  return Math.min(100, Math.max(0, (dayInYear / (DAYS_PER_YEAR - 1)) * 100));
}

/** Die Jahreszeiten der Natur als farbige Abschnitte, der Winter liegt an beiden Enden. */
function natureGradient({ region, year }: { readonly region: Region; readonly year: number }): string {
  const winter = natureSeasonAt(region, gardenDay(year, 1)).season;
  const sections = [
    { color: natureColor(winter), from: 0 },
    ...NATURE_SEASONS.map((season, index) => ({
      color: natureColor(season),
      from: position(gardenDay(year, region.starts[index] ?? season.averageStart), year),
    })),
  ];
  const stops = sections.map(({ color, from }, index) => {
    const to = sections[index + 1]?.from ?? 100;
    return `${color} ${from.toFixed(1)}% ${to.toFixed(1)}%`;
  });
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

function createBars({ plantings, year }: BedYear): Map<Planting, HTMLElement> {
  const lanes = assignLanes(plantings);
  return new Map(
    plantings.map((planting) => {
      const bar = h('span', { class: 'timeline-bar' });
      const start = position(planting.from, year);
      bar.style.left = `${start}%`;
      bar.style.width = `${position(planting.to, year) - start}%`;
      bar.style.backgroundColor = familyOf(plantById(planting.plantId)).color;
      bar.style.setProperty('--lane', String(lanes.get(planting) ?? 0));
      return [planting, bar];
    }),
  );
}

function laneCount(bars: ReadonlyMap<Planting, HTMLElement>): number {
  const lanes = [...bars.values()].map((bar) => Number(bar.style.getPropertyValue('--lane')));
  return Math.max(0, ...lanes) + 1;
}

function createMonths(): HTMLElement {
  const labels = MONTH_NAMES.map((name, index) => {
    // Auf schmalen Bildschirmen bleibt nur der Anfangsbuchstabe stehen.
    const label = h('span', {}, name.charAt(0), h('span', { class: 'month-rest' }, name.slice(1, 3)));
    label.style.left = `${position(dayOf(1, index + 1), 0)}%`;
    return label;
  });
  return h('div', { class: 'timeline-months', attributes: { 'aria-hidden': 'true' } }, ...labels);
}

/** Verteilt die Balken auf möglichst wenige Zeilen, ohne dass sich zwei überdecken. */
function assignLanes(plantings: readonly Planting[]): Map<Planting, number> {
  const laneEnds: GardenDay[] = [];
  const lanes = new Map<Planting, number>();
  for (const planting of [...plantings].sort((a, b) => a.from - b.from)) {
    const free = laneEnds.findIndex((end) => end < planting.from);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = planting.to;
    lanes.set(planting, lane);
  }
  return lanes;
}
