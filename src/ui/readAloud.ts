import { button, svg, withFocusKey } from './dom';
import { germanVoice, onVoicesKnown, speak } from './speech';
import { spokenText } from './spokenText';

/** Überschriften, Sätze und Aufgaben. Quellen und Knöpfe will niemand vorgelesen bekommen. */
const READABLE =
  'h2, h3, h4, p:not(.source), .needs > li, .steps > li, .note > strong, .agenda-task, .fold-card > summary, .crop-button, .keeping > div';

interface ReadAloud {
  /** Unsichtbar, solange das Gerät keine deutsche Stimme hat. */
  readonly element: HTMLButtonElement;
  readonly stop: () => void;
}

/** Knopf, der vorliest, was in `container` gerade zu sehen ist. */
export function createReadAloud(container: () => HTMLElement | null): ReadAloud {
  const label = document.createTextNode('Vorlesen');
  let silence: (() => void) | undefined;
  const showStopped = (): void => {
    silence = undefined;
    label.data = 'Vorlesen';
  };
  const stop = (): void => {
    silence?.();
    showStopped();
  };
  const start = (): void => {
    const [voice, source] = [germanVoice(), container()];
    if (!voice || !source) return;
    silence = speak(textsIn(source), voice, showStopped);
    label.data = 'Nicht mehr vorlesen';
  };
  const toggle = button('', 'plain-button read-aloud', () => {
    if (silence) stop();
    else start();
  });
  toggle.append(speakerIcon(), label);
  const showIfVoiced = (): void => {
    toggle.hidden = !germanVoice();
  };
  showIfVoiced();
  if (toggle.hidden) onVoicesKnown(showIfVoiced);
  return { element: withFocusKey(toggle, 'read-aloud'), stop };
}

function textsIn(container: HTMLElement): string[] {
  return [...container.querySelectorAll<HTMLElement>(READABLE)]
    .filter((element) => element.checkVisibility())
    .map((element) => spokenText(partsOf(element).join(', ')))
    .filter((text) => text !== '');
}

/** Hier stehen Name und Hinweis nebeneinander. Ohne Pause dazwischen klänge das wie ein Wort. */
const TWO_PARTS = '.agenda-task, .fold-card > summary, .keeping > div';

function partsOf(element: HTMLElement): string[] {
  const parts = element.matches(TWO_PARTS) ? [...element.children] : [element];
  return parts.map(({ textContent }) => textContent);
}

/** Das Bild findet auch, wer nicht lesen kann. */
function speakerIcon(): SVGElement {
  return svg(
    'svg',
    { viewBox: '0 0 24 24', width: '22', height: '22', 'aria-hidden': 'true' },
    svg('path', { d: 'M4 9h4l5-4v14l-5-4H4z', fill: 'currentColor' }),
    svg('path', {
      d: 'M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
    }),
  );
}
