import { familyOf, plantById } from '../domain/catalog';
import { dayOf, formatDay, monthName, toDate } from '../domain/calendar';
import { eventsBetween, type SeasonEvent } from '../domain/season';
import type { DayOfYear, Planting } from '../domain/types';
import { button, h } from './dom';
import { eventText } from './wording';

export interface TimelineOptions {
  readonly plantings: readonly Planting[];
  readonly events: readonly SeasonEvent[];
  readonly firstDay: DayOfYear;
  readonly lastDay: DayOfYear;
  readonly onScrub: (day: DayOfYear) => void;
  readonly onTogglePlay: () => void;
}

export interface Timeline {
  readonly element: HTMLElement;
  update(day: DayOfYear, isPlaying: boolean, selectedId: string | undefined): void;
}

/** Jahresregler. Dahinter liegt der Belegungsplan: ein Balken je Pflanzung. */
export function createTimeline(options: TimelineOptions): Timeline {
  const { plantings, events, firstDay, lastDay, onScrub, onTogglePlay } = options;
  const position = (day: DayOfYear): number =>
    Math.min(100, Math.max(0, ((day - firstDay) / (lastDay - firstDay)) * 100));

  const slider = h('input', {
    class: 'timeline-slider',
    attributes: {
      type: 'range',
      min: String(firstDay),
      max: String(lastDay),
      step: '1',
      'aria-label': 'Tag im Gartenjahr',
    },
  });
  slider.addEventListener('input', () => {
    onScrub(Number(slider.value));
  });

  const bars = new Map(plantings.map((planting) => [planting.id, createBar(planting, position)]));
  const lanes = assignLanes(plantings);
  const track = h(
    'div',
    { class: 'timeline-track', attributes: { 'aria-hidden': 'true' } },
    ...bars.values(),
  );
  track.style.setProperty('--lanes', String(Math.max(...lanes.values()) + 1));
  for (const [id, lane] of lanes) bars.get(id)?.style.setProperty('--lane', String(lane));

  const playButton = button('', 'play-button', onTogglePlay);
  const element = h(
    'section',
    { class: 'timeline', attributes: { 'aria-label': 'Gartenjahr' } },
    playButton,
    h('div', { class: 'timeline-body' }, createMonths(firstDay, lastDay, position), track, slider),
  );

  return {
    element,
    update(day, isPlaying, selectedId) {
      const today = Math.round(day);
      slider.value = String(today);
      const happening = eventsBetween(events, today, today).map(eventText);
      slider.setAttribute('aria-valuetext', [formatDay(today), ...happening].join(', '));
      playButton.dataset.playing = String(isPlaying);
      playButton.setAttribute('aria-label', isPlaying ? 'Anhalten' : 'Gartenjahr abspielen');
      for (const planting of plantings) {
        const bar = bars.get(planting.id);
        bar?.classList.toggle('is-active', day >= planting.from && day <= planting.to);
        bar?.classList.toggle('is-selected', planting.id === selectedId);
      }
    },
  };
}

function createBar(planting: Planting, position: (day: DayOfYear) => number): HTMLElement {
  const bar = h('span', { class: 'timeline-bar' });
  const start = position(planting.from);
  bar.style.left = `${start}%`;
  bar.style.width = `${position(planting.to) - start}%`;
  bar.style.backgroundColor = familyOf(plantById(planting.plantId)).color;
  return bar;
}

function createMonths(
  firstDay: DayOfYear,
  lastDay: DayOfYear,
  position: (day: DayOfYear) => number,
): HTMLElement {
  const first = toDate(firstDay).month;
  const last = toDate(lastDay).month;
  const labels = Array.from({ length: last - first + 1 }, (_, index) => {
    const month = first + index;
    const label = h('span', {}, monthName(month).slice(0, 3));
    label.style.left = `${position(dayOf(1, month))}%`;
    return label;
  });
  return h('div', { class: 'timeline-months', attributes: { 'aria-hidden': 'true' } }, ...labels);
}

/** Verteilt die Balken auf möglichst wenige Zeilen, ohne dass sich zwei überdecken. */
function assignLanes(plantings: readonly Planting[]): Map<string, number> {
  const laneEnds: DayOfYear[] = [];
  const lanes = new Map<string, number>();
  for (const planting of [...plantings].sort((a, b) => a.from - b.from)) {
    const free = laneEnds.findIndex((end) => end < planting.from);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = planting.to;
    lanes.set(planting.id, lane);
  }
  return lanes;
}
