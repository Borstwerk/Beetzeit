import { showTour, type TourStep } from '../ui/tour';
import { showsOnlyExample } from './exampleGarden';
import type { Navigation } from './navigating';
import type { Store } from './state';

const PICTURE: TourStep = {
  title: 'So sieht ein Beet aus',
  text: 'Zieh mit der Maus oder dem Finger daran, dann dreht es sich. Tippst du auf eine Pflanze, steht in der Leiste alles über sie.',
  target: '.stage',
  isFramed: false,
};
const OTHERS: readonly TourStep[] = [
  {
    title: 'Sieh dem Beet beim Wachsen zu',
    text: 'Drück auf den runden Knopf, dann läuft das Jahr als Film ab. Oder zieh den Strich zu einem Tag, der dich interessiert.',
    target: '.timeline',
    isFramed: true,
  },
  {
    title: 'Pflanzen setzt du im Plan',
    text: '„Plan“ zeigt das Beet von oben. Tippe dort auf eine freie Stelle, und Beetzeit schlägt vor, was hinpasst. „Garten“ zeigt alle Beete auf einmal, „Boden“ die Jahre davor.',
    target: '.view-switch',
    isFramed: true,
  },
  {
    title: 'Hier steht, was zu tun ist',
    text: 'Beetzeit nennt dir die nächsten Aufgaben. Tippe auf eine, und du liest Schritt für Schritt, wie es geht. Vorwissen brauchst du nicht. Für draußen steht das Wichtigste in großer Schrift unter „Heute“.',
    target: '.panel section:has(.agenda)',
    isFramed: true,
  },
];
const START: TourStep = {
  title: 'Jetzt du',
  text: 'Tipp an, was du gern isst, und sag, wie groß dein Beet ist. Beetzeit macht daraus einen Plan und lässt dein Beet einmal durchs ganze Jahr wachsen. Mit dem Pfeil oben machst du alles rückgängig.',
  target: '.stage',
  isFramed: false,
};

/** Führt einmal durch die Seite. Wer noch kein Beet hat, landet am Ende beim Anlegen. */
export function createTouring(store: Store, navigation: Navigation, createBed: () => void): () => void {
  return () => {
    const { is3DAvailable, garden } = store.state;
    navigation.select();
    navigation.changeView(is3DAvailable ? 'garden' : 'plan');
    const steps = [...(is3DAvailable ? [PICTURE] : []), ...OTHERS];
    showTour(
      showsOnlyExample(garden)
        ? { steps: [...steps, START], finish: { label: 'Eigenes Beet anlegen', run: createBed } }
        : { steps, finish: { label: 'Fertig', run: () => undefined } },
    );
  };
}
