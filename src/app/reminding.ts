import { yearOf } from '../domain/calendar';
import { writeCalendar } from '../domain/calendarFile';
import { openTasks } from '../domain/yearPlan';
import { regionInYear } from '../domain/seasonReports';
import { openReminderDialog } from '../ui/dialogs/reminderDialog';
import { calendarEntry } from '../ui/reminderText';
import { today } from './clock';
import { downloadFile } from './download';
import type { Announce } from './gardenEditor';
import type { Store } from './state';

/** Gibt die offenen Aufgaben des gezeigten Jahres als Kalenderdatei aus. */
export function createReminding(store: Store, announce: Announce): () => void {
  const open = async (): Promise<void> => {
    const { garden, day, region, reports } = store.state;
    const year = yearOf(day);
    const tasks = openTasks(garden.plantings, year, regionInYear(region, reports, year), today());
    const choice = await openReminderDialog(year, tasks);
    if (!choice) return;
    const entries = choice.tasks.map((task) => calendarEntry(task, garden.beds));
    downloadFile(
      `beetzeit-termine-${year}.ics`,
      writeCalendar(entries, choice.reminder, new Date()),
      'text/calendar',
    );
    announce('Die Kalenderdatei liegt bei deinen Downloads.');
  };
  return () => void open();
}
