import type { Garden } from '../domain/types';
import { EXAMPLE_GARDEN } from './exampleGarden';
import { GardenStorage } from './gardenStorage';
import { isGiftDamaged, receivedGift } from './receivedGift';
import { NOTHING_PICKED, type Store } from './state';

const CANNOT_SAVE =
  'Dieser Browser speichert deinen Garten nicht. Sichere ihn unter „Mein Garten“ als Datei, bevor du die Seite schließt.';

const UNREADABLE =
  'Dein gespeicherter Garten ließ sich nicht öffnen. Eine Kopie bleibt im Browser aufbewahrt. ' +
  'Hast du eine Sicherung, kannst du sie unter „Mein Garten“ laden.';

const DAMAGED_GIFT =
  'In dieser Datei steckt ein Garten, der sich nicht öffnen lässt. Lass ihn dir am besten noch einmal schicken.';

/** `undefined`, wenn der Browser das Speichern verbietet, etwa durch strenge Datenschutzeinstellungen. */
const storage = openStorage();

export interface LoadedGarden {
  /** Fehlt, wenn noch nichts gespeichert ist oder es sich nicht lesen lässt. */
  readonly garden?: Garden;
  /** Was dabei schiefging. Sonst leer. */
  readonly problem: string;
}

export function loadGarden(): LoadedGarden {
  const given = giftedGarden();
  if (!storage) return { ...given, problem: CANNOT_SAVE };
  const stored = storage.load();
  if (stored.kind === 'garden') return { garden: stored.garden, problem: '' };
  if (stored.kind === 'unreadable') return { ...given, problem: UNREADABLE };
  return { ...given, problem: isGiftDamaged() ? DAMAGED_GIFT : '' };
}

/** Solange am Geschenk nichts geändert ist, kommt der Garten aus der Datei. */
function giftedGarden(): Pick<LoadedGarden, 'garden'> {
  const gift = receivedGift();
  return gift ? { garden: gift.garden } : {};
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
    const garden = stored.kind === 'garden' ? stored.garden : (giftedGarden().garden ?? EXAMPLE_GARDEN);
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
