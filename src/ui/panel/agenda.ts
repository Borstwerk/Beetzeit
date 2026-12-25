import { formatDayIn, yearOf } from '../../domain/calendar';
import { isDone } from '../../domain/progress';
import type { Task } from '../../domain/season';
import type { CatchUpNote } from '../catchUpText';
import { button, h, withFocusKey } from '../dom';
import { taskText } from '../wording';
import type { PanelActions } from './panel';

/** Eine Aufgabe, bei Verpasstem mit dem Hinweis, ob sie noch geht. */
export interface AgendaItem extends Task {
  readonly note?: CatchUpNote | undefined;
  /** In welchem Topf, falls mehrere im Bild stehen. */
  readonly place?: string;
}

/** Aufgaben mit Datum. Ein Tipp auf eine Zeile zeigt, wie es geht, das Kästchen hakt sie ab. */
export function agenda(
  { onShowGuide, onSetDone }: PanelActions,
  items: readonly AgendaItem[],
  shownYear: number,
): HTMLElement {
  return h(
    'ul',
    { class: 'agenda' },
    ...items.map(({ note, place, ...task }) => {
      const key = [task.day, task.kind, task.plantings[0].id].join('|');
      const row = button('', 'agenda-task', () => {
        onShowGuide(task);
      });
      row.append(
        h('span', { class: 'agenda-day' }, formatDayIn(task.day, shownYear)),
        h(
          'span',
          { class: 'agenda-text' },
          taskText(task),
          ...(place ? [h('span', { class: 'agenda-place' }, place)] : []),
        ),
        ...(note
          ? [h('span', { class: `agenda-note${note.isTooLate ? ' is-too-late' : ''}` }, note.text)]
          : []),
      );
      // Die Fläche um das Kästchen gehört dazu, damit es sich mit dem Finger gut treffen lässt.
      const check = h('label', { class: 'agenda-check' });
      // Eine Blüte ist nichts, was man erledigt.
      if (task.kind !== 'bloom') check.append(withFocusKey(doneBox(task, onSetDone), `${key}|done`));
      return h('li', {}, check, withFocusKey(row, key));
    }),
  );
}

function doneBox(task: Task, onSetDone: PanelActions['onSetDone']): HTMLInputElement {
  const box = h('input', { attributes: { type: 'checkbox', 'aria-label': `Erledigt: ${taskText(task)}` } });
  box.checked = task.plantings.every((planting) => isDone(planting, task.kind, yearOf(task.day)));
  box.addEventListener('change', () => {
    onSetDone(task, box.checked);
  });
  return box;
}
