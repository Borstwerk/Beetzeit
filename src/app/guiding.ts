import { yearOf } from '../domain/calendar';
import { catchUpFor } from '../domain/catchUp';
import type { Task } from '../domain/season';
import { regionInYear } from '../domain/seasonReports';
import { openGuideDialog } from '../ui/dialogs/guideDialog';
import { today } from './clock';
import type { GardenEditor } from './gardenEditor';
import type { Navigation } from './navigating';
import { currentBed, type Store } from './state';

/** Erklärt eine Aufgabe. Danach geht es auf Wunsch zur Stelle im Beet, oder Verpasstes wird umgeplant. */
export function createGuiding(
  store: Store,
  editor: GardenEditor,
  navigation: Navigation,
): (task: Task) => void {
  const showGuide = async (task: Task): Promise<void> => {
    store.update({ isPlaying: false });
    const { garden, region, reports } = store.state;
    const now = today();
    const catchUp = catchUpFor(task, {
      garden,
      today: now,
      region: regionInYear(region, reports, yearOf(now)),
    });
    const missed = catchUp && { catchUp, today: now };
    const answer = await openGuideDialog(task, currentBed(store.state), missed);
    if (answer === 'restart') editor.restart(task);
    if (answer === 'remove') editor.removePlantings(task.plantings);
    if (answer === 'show') navigation.selectOn(task.plantings[0].id, task.day);
  };
  return (task) => void showGuide(task);
}
