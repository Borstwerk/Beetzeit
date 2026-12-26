import { SHADOW_HOURS } from '../ui/panel/siteOverview';
import { loadUnsecuredChanges } from './backupReminder';
import { EXAMPLE_GARDEN } from './exampleGarden';
import { NOTHING_PICKED } from './gardenEditor';
import { loadShowsLife } from './lifeSetting';
import { openingDay } from './openingDay';
import { loadRegion } from './regionChoice';
import { loadReports } from './reporting';
import type { LoadedGarden } from './saving';
import type { AppState } from './state';

/** Womit die Seite aufgeht: der gespeicherte Garten oder das Beispiel, dazu die gemerkten Einstellungen. */
export function openingState({ garden = EXAMPLE_GARDEN, problem }: LoadedGarden): AppState {
  return {
    garden,
    undoable: [],
    redoable: [],
    region: loadRegion(),
    reports: loadReports(),
    bedId: garden.beds[0]?.id ?? '',
    day: openingDay(garden),
    view: 'garden',
    ...NOTHING_PICKED,
    isPlaying: false,
    is3DAvailable: true,
    hour: SHADOW_HOURS.usual,
    showsLife: loadShowsLife(),
    unsecuredChanges: loadUnsecuredChanges(garden),
    storageProblem: problem,
  };
}
