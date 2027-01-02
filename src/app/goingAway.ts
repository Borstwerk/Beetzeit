import { absenceFor, type Trip } from '../domain/absence';
import { yearOf } from '../domain/calendar';
import { notesOf } from '../domain/gardenNotes';
import { regionInYear } from '../domain/seasonReports';
import type { GardenDay } from '../domain/types';
import { openAwayDialog } from '../ui/dialogs/awayDialog';
import { today } from './clock';
import { shownDay, type Store } from './state';

const DAYS_TO_PREPARE = 7;
const USUAL_DAYS_AWAY = 14;

/** Was eine Reise für den ganzen Garten bedeutet. Die Reisetage merkt sich Beetzeit nicht, sie gehen niemanden etwas an. */
export function createGoingAway(store: Store): () => void {
  return () => {
    store.update({ isPlaying: false });
    const { garden, region, reports } = store.state;
    const now = today();
    void openAwayDialog({
      today: now,
      suggestedTrip: suggestedTrip(shownDay(store.state), now),
      notes: notesOf(garden),
      absenceFor: (trip) =>
        absenceFor(trip, { garden, today: now, region: regionInYear(region, reports, yearOf(trip.leave)) }),
    });
  };
}

/** Wer den Regler schon in den Sommer gezogen hat, meint meist diese Zeit. */
function suggestedTrip(shown: GardenDay, now: GardenDay): Trip {
  const leave = shown > now ? shown : now + DAYS_TO_PREPARE;
  return { leave, back: leave + USUAL_DAYS_AWAY };
}
