import { today } from './clock';
import type { Store } from './state';

const HASH = '#heute';
/** Steht im Verlauf, wenn „Heute“ von Beetzeit aus geöffnet wurde und nicht über ein Lesezeichen. */
const OPENED_HERE = 'heute';

export function isTodayInAddress(): boolean {
  return location.hash === HASH;
}

/**
 * Hält „Heute“ und die Adresse gleich. So führt auf dem Handy die Zurück-Taste aus der Ansicht statt aus Beetzeit, und
 * lädt der Browser die Seite neu, weil sie lange im Hintergrund lag, ist sie noch da.
 */
export function connectTodayAddress(store: Store): void {
  store.subscribe(({ isTodayOpen }, previous) => {
    if (isTodayOpen === previous.isTodayOpen || isTodayOpen === isTodayInAddress()) return;
    if (isTodayOpen) history.pushState(OPENED_HERE, '', HASH);
    else if (history.state === OPENED_HERE) history.back();
    else history.replaceState(null, '', location.href.replace(HASH, ''));
  });
  window.addEventListener('popstate', () => {
    store.update({ isTodayOpen: isTodayInAddress() });
  });
}

/** Wer die Seite über Nacht offen lässt, sieht am Morgen den neuen Tag. */
export function connectNewDay(store: Store): void {
  let shownOn = today();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || shownOn === today()) return;
    shownOn = today();
    store.update({});
  });
}
