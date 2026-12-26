import { ownTasksOf, type OwnChore } from '../domain/ownTasks';
import type { OwnTask } from '../domain/types';
import { openOwnTaskDialog, openOwnTaskListDialog } from '../ui/dialogs/ownTaskDialog';
import { today } from './clock';
import type { GardenEditor } from './gardenEditor';
import { createId } from './id';
import type { Store } from './state';

interface OwnTasking {
  readonly edit: (chore: OwnChore) => void;
  /** Zeigt alle. Gibt es noch keine, geht es gleich mit der ersten los. */
  readonly open: () => void;
}

/** Abläufe rund um selbst eingetragene Aufgaben. */
export function createOwnTasks(store: Store, editor: GardenEditor): OwnTasking {
  const edit = async (task: OwnTask, isNew: boolean): Promise<void> => {
    const result = await openOwnTaskDialog({ task, isNew, beds: store.state.garden.beds });
    if (result?.kind === 'save') editor.saveOwnTask(result.task);
    if (result?.kind === 'remove') editor.removeOwnTask(task);
  };

  const create = (): Promise<void> => edit({ id: createId(), text: '', day: today() }, true);

  /** Nach jeder Änderung geht es zurück in die Liste, bis sie jemand schließt. */
  const open = async (): Promise<void> => {
    if (ownTasksOf(store.state.garden).length === 0) {
      await create();
      return;
    }
    for (;;) {
      const tasks = ownTasksOf(store.state.garden);
      const result = tasks.length > 0 ? await openOwnTaskListDialog(tasks, today()) : undefined;
      if (!result) return;
      await (result.kind === 'new' ? create() : edit(result.task, false));
    }
  };

  return { edit: ({ task }) => void edit(task, false), open: () => void open() };
}
