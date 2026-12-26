import { formatDayIn } from '../../domain/calendar';
import { isChoreDone, type Chore } from '../../domain/chores';
import type { CatchUpNote } from '../catchUpText';
import { button, h, withFocusKey } from '../dom';
import { taskText } from '../wording';
import type { PanelActions } from './panel';

/** Eine Aufgabe, bei Verpasstem mit dem Hinweis, ob sie noch geht. */
interface AgendaItem {
  readonly task: Chore;
  readonly note?: CatchUpNote | undefined;
  /** In welchem Topf, falls mehrere im Bild stehen. */
  readonly place?: string;
}

/** Aufgaben mit Datum. Ein Tipp auf eine Zeile zeigt, wie es geht, das Kästchen hakt sie ab. */
export function agenda(
  { onOpenTask, onSetDone }: PanelActions,
  items: readonly AgendaItem[],
  shownYear: number,
): HTMLElement {
  return h(
    'ul',
    { class: 'agenda' },
    ...items.map(({ task, note, place }) => {
      const key = [task.day, task.kind, task.kind === 'own' ? task.task.id : task.plantings[0].id].join('|');
      const row = button('', 'agenda-task', () => {
        onOpenTask(task);
      });
      row.append(
        h(
          'span',
          { class: 'agenda-text' },
          taskText(task),
          ...(place ? [h('span', { class: 'agenda-place' }, place)] : []),
        ),
        h('span', { class: 'agenda-day' }, formatDayIn(task.day, shownYear)),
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

function doneBox(task: Chore, onSetDone: PanelActions['onSetDone']): HTMLInputElement {
  const box = h('input', { attributes: { type: 'checkbox', 'aria-label': `Erledigt: ${taskText(task)}` } });
  box.checked = isChoreDone(task);
  box.addEventListener('change', () => {
    onSetDone(task, box.checked);
  });
  return box;
}
