import { yearOf } from '../domain/calendar';
import { catchUpFor } from '../domain/catchUp';
import type { WoodyChore } from '../domain/woodyPlants';
import type { Task } from '../domain/season';
import { regionInYear } from '../domain/seasonReports';
import { openGuideDialog, openWoodyGuideDialog } from '../ui/dialogs/guideDialog';
import { today } from './clock';
import type { GardenEditor } from './gardenEditor';
import type { Navigation } from './navigating';
import { currentBed, type Store } from './state';

/** Erklärt eine Aufgabe. Danach geht es auf Wunsch zur Stelle im Beet, oder Verpasstes wird umgeplant. */
export function createGuiding(
  store: Store,
  editor: GardenEditor,
  navigation: Navigation,
): (task: Task | WoodyChore) => void {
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
    const bed = garden.beds.find(({ id }) => id === task.plantings[0].bedId) ?? currentBed(store.state);
    const answer = await openGuideDialog(task, bed, missed);
    if (answer === 'restart') editor.restart(task);
    if (answer === 'remove') editor.removePlantings(task.plantings);
    if (answer === 'show') navigation.selectOn(task.plantings[0].id, task.day);
  };
  const showWoodyGuide = async (chore: WoodyChore): Promise<void> => {
    store.update({ isPlaying: false });
    await openWoodyGuideDialog(chore, today());
  };
  return (task) => void (task.kind === 'woody' ? showWoodyGuide(task) : showGuide(task));
}
