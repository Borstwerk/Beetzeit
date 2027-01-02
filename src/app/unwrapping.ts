import { gardenDay } from '../domain/calendar';
import { notesOf } from '../domain/gardenNotes';
import { showpiece } from '../domain/gift';
import { giftClosingFrom } from '../ui/filmText';
import { openGiftCard } from '../ui/unwrapping';
import { readSetting, writeSetting } from './browserStorage';
import type { Announce } from './gardenEditor';
import { savePhotos } from './journaling';
import { PLANNING_DAY, planningYear } from './openingDay';
import type { PhotoStore } from './photoStore';
import type { Presenting } from './presenting';
import { receivedGift } from './receivedGift';
import { adoptRegion } from './regionChoice';
import type { Store } from './state';

const KEY = 'beetzeit.ausgepackt';
const DONE = 'ja';

export interface UnwrappingNeeds {
  readonly photos: PhotoStore;
  readonly presenting: Presenting;
  readonly openNotes: () => Promise<void>;
  readonly announce: Announce;
}

interface Unwrapping {
  /** Beim ersten Öffnen einer verschenkten Datei. Sonst geschieht nichts. */
  readonly welcome: () => void;
  readonly again: () => void;
}

/** Erst die Karte, dann der Film. Danach gehört der Garten dem Beschenkten. */
export function createUnwrapping(
  store: Store,
  { photos, presenting, openNotes, announce }: UnwrappingNeeds,
): Unwrapping {
  const show = async (isFirstTime: boolean): Promise<void> => {
    const gift = receivedGift();
    if (!gift || !(await openGiftCard(gift))) return;
    if (isFirstTime) {
      if (gift.region) adoptRegion(store, gift.region);
      if (!(await savePhotos(photos, new Map(Object.entries(gift.photos))))) {
        announce('Dieser Browser kann die Fotos aus dem Geschenk nicht speichern.');
      }
      writeSetting(KEY, DONE);
    }
    const shown = showpiece(store.state.garden, planningYear());
    if (shown) store.update({ bedId: shown.bedId, day: gardenDay(shown.year, PLANNING_DAY) });
    const hasNotes = notesOf(store.state.garden).length > 0;
    presenting.unveil({
      closing: giftClosingFrom(gift.from),
      next: hasNotes ? { label: 'Gut zu wissen', run: () => void openNotes() } : undefined,
    });
  };
  return {
    welcome: () => {
      if (readSetting(KEY) !== DONE) void show(true);
    },
    again: () => void show(false),
  };
}
