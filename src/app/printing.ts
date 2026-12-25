import { yearOf } from '../domain/calendar';
import { regionInYear } from '../domain/seasonReports';
import { shoppingList } from '../domain/shopping';
import { openPrintDialog } from '../ui/print/printDialog';
import { today } from './clock';
import type { Store } from './state';

/** Stellt Einkaufsliste, Kalender und Beetplan für das gezeigte Jahr zusammen. */
export function createPrinting(store: Store): () => void {
  return () => {
    const { garden, day, region: home, reports } = store.state;
    const year = yearOf(day);
    const now = today();
    // Ob sich Verpasstes noch lohnt, entscheidet das laufende Jahr.
    const situation = { garden, today: now, region: regionInYear(home, reports, yearOf(now)) };
    void openPrintDialog({
      year,
      beds: garden.beds,
      contentFor: (beds) => ({
        beds,
        plantings: garden.plantings,
        year,
        region: regionInYear(home, reports, year),
        shopping: shoppingList(beds, year, situation),
      }),
    });
  };
}
