import { GERMANY, readRegion, writeRegion, type Region } from '../domain/region';
import { readTowns } from '../domain/towns';
import { openRegionDialog } from '../ui/dialogs/regionDialog';
import { readSetting, writeSetting } from './browserStorage';
import type { Announce } from './gardenEditor';
import type { Store } from './state';

/** Liegt getrennt vom Garten, damit eine weitergegebene Sicherung nicht verrät, wo jemand wohnt. */
const KEY = 'beetzeit.region';

export function loadRegion(): Region {
  return readRegion(readSetting(KEY)) ?? GERMANY;
}

export function adoptRegion(store: Store, region: Region): void {
  store.update({ region });
  writeSetting(KEY, region === GERMANY ? undefined : writeRegion(region));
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
    adoptRegion(store, region);
    announce(
      region === GERMANY
        ? 'Neue Termine richten sich wieder nach dem deutschen Durchschnitt.'
        : `Neue Termine passen jetzt zur Gegend um ${region.name}, eingetragene bleiben.`,
    );
  };
  return () => {
    open().catch((error: unknown) => {
      console.error('Ortsliste nicht geladen', error);
      announce('Die Ortsliste ließ sich nicht öffnen. Lade die Seite neu und versuch es noch einmal.');
    });
  };
}
