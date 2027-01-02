import { yearOf } from '../domain/calendar';
import { dishIdeas, nextCrop, ripeCrops } from '../domain/kitchen';
import { regionInYear } from '../domain/seasonReports';
import { openKitchenDialog } from '../ui/dialogs/kitchenDialog';
import { today } from './clock';
import { shownDay, type Store } from './state';

/** Die Küche für den ganzen Garten: am gezeigten Tag oder, aus „Heute“ heraus, am wirklichen. */
export function createCooking(store: Store): () => void {
  return () => {
    store.update({ isPlaying: false });
    const { garden, region, reports } = store.state;
    const day = shownDay(store.state);
    const moment = { garden, day, today: today(), region: regionInYear(region, reports, yearOf(day)) };
    const crops = ripeCrops(moment);
    const next = nextCrop(moment);
    void openKitchenDialog({
      day,
      isToday: day === moment.today,
      crops,
      ideas: dishIdeas(crops),
      ...(next ? { next } : {}),
    });
  };
}
