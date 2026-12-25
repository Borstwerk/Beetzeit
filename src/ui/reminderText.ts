import { yearOf } from '../domain/calendar';
import type { CalendarEntry } from '../domain/calendarFile';
import { guideFor } from '../domain/guide';
import type { Task } from '../domain/season';
import type { Bed } from '../domain/types';
import { taskText } from './wording';

/** Termin mit Ort und Anleitung. So hilft er auch im Garten, wo nur das Handy dabei ist. */
export function calendarEntry(task: Task, beds: readonly Bed[]): CalendarEntry {
  const places = beds.filter(({ id }) => task.plantings.some(({ bedId }) => bedId === id));
  const { needs, steps, caution } = guideFor(task, places[0]?.kind);
  const [first] = task.plantings;
  return {
    id: [first.id, task.kind, yearOf(task.day)].join('-'),
    day: task.day,
    title: taskText(task),
    description: [
      places.map(({ name }) => name).join(', '),
      needs.length > 0 && `Du brauchst: ${needs.join(', ')}`,
      steps.map((step, index) => `${index + 1}. ${step}`).join('\n'),
      caution && `Vorsicht: ${caution}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
}
