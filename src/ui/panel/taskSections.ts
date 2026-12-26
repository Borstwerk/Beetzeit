import type { BedGroup } from '../../domain/bedGroup';
import { missedTasks, type Situation } from '../../domain/catchUp';
import { bedIdsOf, type Chore, type GardenChore } from '../../domain/chores';
import { tasksFrom, type SeasonEvent } from '../../domain/season';
import type { GardenDay } from '../../domain/types';
import { catchUpNote, woodyCatchUp, type CatchUpNote } from '../catchUpText';
import { button, h, withFocusKey } from '../dom';
import { placeText } from '../wording';
import { agenda } from './agenda';
import type { PanelActions } from './panel';

/** Was offen ist und was ansteht. Bäume und eigene Aufgaben stehen getrennt, weil sie an keiner Pflanzung hängen. */
export interface DueTasks {
  /** Verpasst und noch nicht abgehakt. */
  readonly overdue: readonly SeasonEvent[];
  readonly upcoming: readonly SeasonEvent[];
  readonly otherOverdue: readonly GardenChore[];
  readonly otherUpcoming: readonly GardenChore[];
}

export function overdueSection(
  actions: PanelActions,
  { overdue, otherOverdue }: Pick<DueTasks, 'overdue' | 'otherOverdue'>,
  situation: Situation,
  group: BedGroup,
): HTMLElement {
  const missed = missedTasks(overdue, situation).map(({ catchUp, ...task }) => ({
    task,
    note: catchUpNote(catchUp, situation.today),
    place: placeText(bedIdsOf(task), group),
  }));
  return h(
    'section',
    { class: 'overdue' },
    h('h2', {}, 'Noch offen'),
    h(
      'p',
      { class: 'quiet' },
      'Hak ab, was du schon gemacht hast. Beim Rest steht, ob es noch geht. Tippe darauf, um mehr zu erfahren.',
    ),
    agenda(
      actions,
      byDay([...missed, ...otherOverdue.map((task) => overdueItem(task, situation.today, group))]),
      group.year,
    ),
  );
}

export function upcomingSection(
  actions: PanelActions,
  { upcoming, otherUpcoming }: Pick<DueTasks, 'upcoming' | 'otherUpcoming'>,
  group: BedGroup,
  isExample: boolean,
): HTMLElement {
  const items = byDay([...tasksFrom(upcoming), ...otherUpcoming].map((task) => itemFor(task, group)));
  return h(
    'section',
    {},
    h('h2', {}, 'In den nächsten zwei Wochen'),
    items.length > 0 && h('p', { class: 'quiet' }, 'Tippe auf eine Aufgabe, dann siehst du, wie es geht.'),
    items.length > 0
      ? agenda(actions, items, group.year)
      : h('p', { class: 'quiet' }, 'Nichts zu tun. Deine Pflanzen arbeiten für dich.'),
    // Was jemand am Beispiel einträgt, ginge mit dem ersten eigenen Beet verloren.
    !isExample &&
      h(
        'div',
        { class: 'button-row' },
        withFocusKey(button('Eigene Aufgaben', 'plain-button', actions.onOpenOwnTasks), 'own-tasks'),
      ),
  );
}

interface PlacedTask {
  readonly task: Chore;
  readonly place: string;
  readonly note?: CatchUpNote;
}

function itemFor(task: Chore, group: BedGroup): PlacedTask {
  return { task, place: placeText(bedIdsOf(task), group) };
}

/** Bei Bäumen steht dabei, wie lange es noch geht. Eigene Aufgaben kennt nur, wer sie eingetragen hat. */
function overdueItem(task: GardenChore, today: GardenDay, group: BedGroup): PlacedTask {
  const item = itemFor(task, group);
  return task.kind === 'woody' ? { ...item, note: catchUpNote(woodyCatchUp(task), today) } : item;
}

function byDay<T extends PlacedTask>(items: readonly T[]): T[] {
  return items.toSorted((a, b) => a.task.day - b.task.day);
}
