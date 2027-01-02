import type { BedGroup } from '../domain/bedGroup';
import { formatDay, formatDayIn, weekdayName, yearOf } from '../domain/calendar';
import { bedIdsOf, choreId, isChoreDone, refreshed, type Chore } from '../domain/chores';
import { friendsIn, type PlantFriend } from '../domain/plantFriend';
import type { DueChore } from '../domain/today';
import type { Garden, GardenDay } from '../domain/types';
import { frostWarning, wateringRain, type DayWeather } from '../domain/weather';
import { catchUpNote } from './catchUpText';
import { button, h, onlyShown, restoreFocus, withFocusKey } from './dom';
import type { PanelActions } from './panel/panel';
import { createReadAloud } from './readAloud';
import { frostNote, weatherSource } from './panel/weatherSection';
import { wateringSection } from './todayWatering';
import { placeText, taskText } from './wording';

/** Mehr schafft an einem Tag kaum jemand, und mehr passt auch nicht auf einen Blick. */
const SHOWN_AT_ONCE = 5;

interface TodayActions extends Pick<
  PanelActions,
  | 'onOpenTask'
  | 'onSetDone'
  | 'onExplainWatering'
  | 'onCook'
  | 'onFindCause'
  | 'onWriteEntry'
  | 'onGoAway'
  | 'onVisit'
  | 'onNewBed'
> {
  readonly onClose: () => void;
}

export interface TodayState {
  readonly garden: Garden;
  readonly today: GardenDay;
  /** Alle Beete zusammen. */
  readonly group: BedGroup;
  readonly due: readonly DueChore[];
  readonly next: readonly Chore[];
  /** Leer, solange das Wetter aus oder nicht zu bekommen ist. */
  readonly weather: readonly DayWeather[];
  readonly hasOwnBed: boolean;
}

interface TodayScreen {
  readonly element: HTMLElement;
  /** Ohne Zustand ist die Ansicht zu. */
  readonly update: (state: TodayState | undefined) => void;
}

/** Für draußen: wenig, groß und mit schmutzigen Fingern zu treffen. */
export function createTodayScreen(actions: TodayActions): TodayScreen {
  const element = emptyScreen(actions);
  const readAloud = createReadAloud(() => element);
  let shown: TodayState | undefined;
  let showsAll = false;
  /** Was seit dem Öffnen abgehakt wurde. Es verschwindet nicht sofort, sonst ließe sich ein Versehen kaum beheben. */
  let finished: readonly Chore[] = [];

  const draw = (state: TodayState): void => {
    finished = finished.flatMap((chore) => refreshed(chore, state.garden) ?? []).filter(isChoreDone);
    const focused = element.contains(document.activeElement) ? document.activeElement : null;
    element.replaceChildren(
      ...contentOf(state, { showsAll, finished, readAloud: readAloud.element }, screenActions),
    );
    if (focused) restoreFocus(element, focused);
  };
  const screenActions: ScreenActions = {
    ...actions,
    onOpenTask: (chore) => {
      readAloud.stop();
      actions.onOpenTask(chore);
    },
    onSetDone: (chore, done) => {
      if (done) finished = [...finished, chore];
      actions.onSetDone(chore, done);
    },
    onShowAll: () => {
      showsAll = true;
      if (shown) draw(shown);
    },
  };

  return {
    element,
    update: (state) => {
      const wasOpen = shown !== undefined;
      shown = state;
      element.hidden = !state;
      if (state) {
        if (!wasOpen) {
          showsAll = false;
          finished = [];
        }
        draw(state);
        if (!wasOpen) {
          element.scrollTop = 0;
          element.focus();
        }
      } else if (wasOpen) {
        readAloud.stop();
        document.querySelector<HTMLElement>('[data-focus-key="today"]')?.focus({ preventScroll: true });
      }
    },
  };
}

function emptyScreen({ onClose }: TodayActions): HTMLElement {
  const element = h('section', {
    class: 'today',
    attributes: { 'aria-labelledby': 'today-title', tabindex: '-1' },
  });
  element.hidden = true;
  element.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') onClose();
  });
  return element;
}

interface ScreenActions extends TodayActions {
  readonly onShowAll: () => void;
}

interface Parts {
  readonly readAloud: HTMLElement;
  readonly showsAll: boolean;
  readonly finished: readonly Chore[];
}

function contentOf(
  state: TodayState,
  { showsAll, finished, readAloud }: Parts,
  actions: ScreenActions,
): HTMLElement[] {
  const { garden, today, due, next, weather, hasOwnBed } = state;
  const frost = frostWarning(garden, weather, today);
  const rain = wateringRain(weather, today);
  const visible = showsAll ? due : due.slice(0, SHOWN_AT_ONCE);
  return [
    header(today, actions.onClose),
    h(
      'div',
      { class: 'today-content' },
      ...onlyShown(
        readAloud,
        !hasOwnBed && exampleNote(actions),
        frost && frostNote(frost),
        dueSection(state, visible, finished.length > 0, actions),
        due.length > visible.length && showAllButton(due.length, actions),
        finished.length > 0 &&
          section(
            'Geschafft',
            choreList(
              finished.map((chore) => ({ chore, note: '' })),
              state,
              actions,
            ),
          ),
        next.length > 0 &&
          section(
            'Als Nächstes',
            choreList(
              next.map((chore) => ({ chore, note: dateText(chore.day, today) })),
              state,
              actions,
            ),
          ),
        wateringSection(garden, today, rain, actions),
        friendsSection(friendsIn(garden, today), actions),
        helpRow(actions, hasOwnBed),
        (frost !== undefined || rain !== undefined) && weatherSource(),
      ),
    ),
  ];
}

function header(today: GardenDay, onClose: () => void): HTMLElement {
  return h(
    'header',
    { class: 'today-header' },
    h('h2', { attributes: { id: 'today-title' } }, `${weekdayName(today)}, ${formatDay(today)}`),
    button('Schließen', 'today-close', onClose),
  );
}

function exampleNote({ onNewBed }: TodayActions): HTMLElement {
  return h(
    'div',
    { class: 'note note-good' },
    h('p', {}, 'Das sind die Aufgaben aus dem Beispiel. Mit deinem eigenen Beet stehen hier deine.'),
    button('Eigenes Beet anlegen', 'primary-button spaced', onNewBed),
  );
}

function dueSection(
  state: TodayState,
  visible: readonly DueChore[],
  hasFinished: boolean,
  actions: TodayActions,
): HTMLElement {
  if (visible.length === 0) {
    const text = hasFinished
      ? 'Alles erledigt. Setz dich hin und schau, wie es wächst.'
      : 'Heute ist nichts zu tun. Deine Pflanzen arbeiten für dich.';
    return h('p', { class: 'today-calm' }, text);
  }
  const rows = visible.map(({ chore, catchUp }) => ({
    chore,
    note: catchUp ? catchUpNote(catchUp, state.today).text : '',
  }));
  return section('Das ist dran', choreList(rows, state, actions));
}

function showAllButton(count: number, { onShowAll }: ScreenActions): HTMLElement {
  return button(`Alle ${count} Aufgaben zeigen`, 'plain-button', onShowAll);
}

interface ChoreRow {
  readonly chore: Chore;
  readonly note: string;
}

/** Ein Tipp auf den Namen zeigt, wie es geht, der Kreis hakt ab. */
function choreList(
  rows: readonly ChoreRow[],
  { group }: TodayState,
  { onOpenTask, onSetDone }: TodayActions,
): HTMLElement {
  return h(
    'ul',
    { class: 'today-list' },
    ...rows.map(({ chore, note }) => {
      const key = `${chore.day}|${choreId(chore)}`;
      const box = h('input', {
        attributes: { type: 'checkbox', 'aria-label': `Erledigt: ${taskText(chore)}` },
      });
      box.checked = isChoreDone(chore);
      box.addEventListener('change', () => {
        onSetDone(chore, box.checked);
      });
      const row = button('', 'agenda-task', () => {
        onOpenTask(chore);
      });
      const details = [placeText(bedIdsOf(chore), group), note].filter(Boolean).join(' · ');
      row.append(
        h('span', { class: 'agenda-text' }, taskText(chore)),
        ...(details ? [h('span', { class: 'agenda-day' }, details)] : []),
      );
      return h(
        'li',
        {},
        h('label', { class: 'agenda-check' }, withFocusKey(box, `${key}|done`)),
        withFocusKey(row, key),
      );
    }),
  );
}

/** In den nächsten Tagen hilft der Wochentag, danach das Datum. */
function dateText(day: GardenDay, today: GardenDay): string {
  if (day === today + 1) return 'Morgen';
  return day <= today + 6 ? weekdayName(day) : formatDayIn(day, yearOf(today));
}

function friendsSection(friends: readonly PlantFriend[], { onVisit }: TodayActions): HTMLElement | undefined {
  if (friends.length === 0) return undefined;
  return section(
    'Wen besuchst du heute?',
    h(
      'div',
      { class: 'button-row' },
      ...friends.map((friend) =>
        withFocusKey(
          button(friend.nickname, 'plain-button', () => {
            onVisit(friend);
          }),
          `visit-${friend.id}`,
        ),
      ),
    ),
  );
}

function helpRow(
  { onCook, onFindCause, onWriteEntry, onGoAway }: TodayActions,
  hasOwnBed: boolean,
): HTMLElement {
  return h(
    'div',
    { class: 'today-help' },
    withFocusKey(button('Was koche ich heute?', 'plain-button', onCook), 'today-cook'),
    withFocusKey(
      button('Pflanze sieht krank aus', 'plain-button', () => {
        onFindCause();
      }),
      'today-cause',
    ),
    // Was jemand am Beispiel aufschreibt, ginge mit dem ersten eigenen Beet verloren.
    hasOwnBed &&
      withFocusKey(
        button('Ernte oder Notiz aufschreiben', 'plain-button', () => {
          onWriteEntry();
        }),
        'today-entry',
      ),
    withFocusKey(button('Ich fahre weg', 'plain-button', onGoAway), 'today-go-away'),
  );
}

function section(title: string, ...content: readonly HTMLElement[]): HTMLElement {
  return h('section', {}, h('h3', {}, title), ...content);
}
