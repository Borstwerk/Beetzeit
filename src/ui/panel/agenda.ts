import { formatDay } from '../../domain/calendar';
import { tasksFrom, type SeasonEvent, type Task } from '../../domain/season';
import { button, h, withFocusKey } from '../dom';
import { taskText } from '../wording';

/** Aufgaben mit Datum. Ein Tipp auf eine Zeile zeigt, wie es geht. */
export function agenda(events: readonly SeasonEvent[], onShowGuide: (task: Task) => void): HTMLElement {
  return h(
    'ul',
    { class: 'agenda' },
    ...tasksFrom(events).map((task) => {
      const row = button('', 'agenda-task', () => {
        onShowGuide(task);
      });
      row.append(h('span', { class: 'agenda-day' }, formatDay(task.day)), h('span', {}, taskText(task)));
      return h('li', {}, withFocusKey(row, `${task.day}${task.kind}${task.plantings[0].id}`));
    }),
  );
}
