import { GERMANY, readRegion, writeRegion, type Region } from '../domain/region';
import { readTowns } from '../domain/towns';
import { openRegionDialog } from '../ui/dialogs/regionDialog';
import type { Announce } from './gardenEditor';
import type { Store } from './state';

/** Liegt getrennt vom Garten, damit eine weitergegebene Sicherung nicht verrät, wo jemand wohnt. */
const KEY = 'beetzeit.region';

export function loadRegion(): Region {
  try {
    return readRegion(window.localStorage.getItem(KEY) ?? '') ?? GERMANY;
  } catch {
    return GERMANY;
  }
}

/** Lässt den Ort für die Naturuhr wählen. Die Ortslisten werden erst dann geladen. */
export function createRegionChoice(store: Store, announce: Announce): () => void {
  const open = async (): Promise<void> => {
    const [{ places, years }, { default: townGroups }] = await Promise.all([
      import('../data/places.json'),
      import('../data/towns.json'),
    ]);
    const towns = readTowns(townGroups);
    const region = await openRegionDialog({ places, towns, years, region: store.state.region });
    if (!region) return;
    store.update({ region });
    saveRegion(region);
    announce(
      region === GERMANY
        ? 'Die Naturuhr zeigt wieder den deutschen Durchschnitt.'
        : `Naturuhr auf ${region.name} gestellt. Neue Vorschläge richten sich danach, eingetragene Termine bleiben.`,
    );
  };
  return () => {
    open().catch((error: unknown) => {
      console.error('Ortsliste nicht geladen', error);
      announce('Die Ortsliste ließ sich nicht laden. Prüfe die Verbindung und versuch es noch einmal.');
    });
  };
}

function saveRegion(region: Region): void {
  try {
    if (region === GERMANY) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, writeRegion(region));
  } catch (error) {
    // Ohne Speicher gilt der Ort bis zum Schließen der Seite. Dass nichts gespeichert wird, steht schon im Kopf.
    console.error('Speichern nicht möglich', error);
  }
}
