import type { Garden } from '../domain/types';
import { EXAMPLE_GARDEN } from './exampleGarden';
import { GardenStorage } from './gardenStorage';
import { NOTHING_PICKED } from './gardenEditor';
import type { Store } from './state';

const CANNOT_SAVE =
  'Dieser Browser speichert deinen Garten nicht. Sichere ihn unter „Mein Garten“ als Datei, bevor du die Seite schließt.';

const UNREADABLE =
  'Dein gespeicherter Garten ließ sich nicht öffnen. Eine Kopie bleibt im Browser aufbewahrt. ' +
  'Hast du eine Sicherung, kannst du sie unter „Mein Garten“ laden.';

/** `undefined`, wenn der Browser das Speichern verbietet, etwa durch strenge Datenschutzeinstellungen. */
const storage = openStorage();

export interface LoadedGarden {
  /** Fehlt, wenn noch nichts gespeichert ist oder es sich nicht lesen lässt. */
  readonly garden?: Garden;
  /** Was dabei schiefging. Sonst leer. */
  readonly problem: string;
}

export function loadGarden(): LoadedGarden {
  if (!storage) return { problem: CANNOT_SAVE };
  const stored = storage.load();
  if (stored.kind === 'garden') return { garden: stored.garden, problem: '' };
  return {
    problem: stored.kind === 'unreadable' ? UNREADABLE : '',
  };
}

/** Speichert jede Änderung und übernimmt Änderungen aus anderen Tabs. */
export function connectSaving(store: Store): void {
  if (!storage) return;
  store.subscribe((state, previous) => {
    if (state.garden === previous.garden) return;
    const problem = save(storage, state.garden) ? '' : CANNOT_SAVE;
    if (problem !== state.storageProblem) store.update({ storageProblem: problem });
  });
  storage.onExternalChange(() => {
    const stored = storage.load();
    if (stored.kind === 'unreadable') return;
    const garden = stored.kind === 'garden' ? stored.garden : EXAMPLE_GARDEN;
    store.update({ garden, undoable: [], redoable: [], ...NOTHING_PICKED });
  });
}

function save(target: GardenStorage, garden: Garden): boolean {
  try {
    // Das unveränderte Beispiel ist kein eigener Garten.
    if (garden === EXAMPLE_GARDEN) target.clear();
    else target.save(garden);
    return true;
  } catch (error) {
    console.error('Speichern nicht möglich', error);
    return false;
  }
}

function openStorage(): GardenStorage | undefined {
  try {
    return new GardenStorage(window.localStorage);
  } catch {
    return undefined;
  }
}
