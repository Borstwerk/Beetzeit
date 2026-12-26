import { toIsoDate, yearOf } from '../domain/calendar';
import type { CalendarEntry } from '../domain/calendarFile';
import { guideFor, woodyGuide } from '../domain/guide';
import { bedIdsOf, choreId, type Chore } from '../domain/chores';
import type { Bed } from '../domain/types';
import { taskText } from './wording';

/** Termin mit Ort und Anleitung. So hilft er auch im Garten, wo nur das Handy dabei ist. */
export function calendarEntry(task: Chore, beds: readonly Bed[]): CalendarEntry {
  const places = beds.filter(({ id }) => bedIdsOf(task).includes(id));
  const where = places.map(({ name }) => name).join(', ');
  if (task.kind === 'own') {
    return {
      id: `${task.task.id}-${toIsoDate(task.day)}`,
      day: task.day,
      title: taskText(task),
      description: where,
    };
  }
  const { needs, steps, caution } = task.kind === 'woody' ? woodyGuide(task) : guideFor(task, places[0]);
  return {
    id: `${choreId(task)}-${yearOf(task.day)}`,
    day: task.day,
    title: taskText(task),
    description: [
      where,
      needs.length > 0 && `Du brauchst: ${needs.join(', ')}`,
      steps.map((step, index) => `${index + 1}. ${step}`).join('\n'),
      caution && `Vorsicht: ${caution}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
}
