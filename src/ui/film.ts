import { button, h, onlyShown } from './dom';
import type { Caption, Closing } from './filmText';

interface FilmScreenOptions {
  /** Beschreibt Vorlesehilfen, was gerade läuft. */
  readonly label: string;
  /** Springt zum Schlussbild. */
  readonly onSkip: () => void;
  readonly onReplay: () => void;
  /** Der Film ist zu, ob nach dem Schluss oder mittendrin mit Escape. */
  readonly onClose: () => void;
  /** Beschriftung des Knopfs, der den Film am Ende schließt. */
  readonly back: string;
  /** Womit es danach weitergehen kann, etwa mit dem eigenen Beet. */
  readonly next: { readonly label: string; readonly run: () => void } | undefined;
}

interface FilmScreen {
  /** Zeigt den Satz zum laufenden Bild, oder keinen. */
  readonly say: (caption: Caption | undefined) => void;
  readonly end: (closing: Closing) => void;
}

/**
 * Legt sich als durchsichtiges Fenster über die Seite. Solange es offen ist, blendet das Stylesheet alles andere aus,
 * und nur Beet, Datum und ein Satz bleiben stehen.
 */
export function openFilmScreen({
  label,
  onSkip,
  onReplay,
  onClose,
  back,
  next,
}: FilmScreenOptions): FilmScreen {
  const returnTo = document.activeElement;
  const text = h('div', { class: 'film-text' });
  const dialog = h('dialog', { class: 'film', attributes: { 'aria-label': label } }, text);
  const close = (): void => {
    dialog.close();
  };
  const skip = button('Überspringen', 'plain-button film-skip', onSkip);
  const playOn = (): void => {
    text.replaceChildren();
    dialog.append(skip);
  };
  dialog.addEventListener('close', () => {
    dialog.remove();
    onClose();
    refocus(returnTo);
  });
  playOn();
  document.body.append(dialog);
  dialog.showModal();

  let said: Caption | undefined;
  return {
    say: (caption) => {
      if (caption === said) return;
      said = caption;
      text.replaceChildren(...(caption ? [captionElement(caption)] : []));
    },
    end: (closing) => {
      said = undefined;
      const replay = button('Noch einmal ansehen', 'plain-button', () => {
        playOn();
        skip.focus();
        onReplay();
      });
      const goBack = button(back, next ? 'plain-button' : 'primary-button', close);
      const goOn =
        next &&
        button(next.label, 'primary-button', () => {
          close();
          next.run();
        });
      const heading = h('h2', { attributes: { tabindex: '-1' } }, closing.title);
      text.replaceChildren(closingCard(heading, closing.lines, onlyShown([replay, goBack], goOn)));
      skip.remove();
      heading.focus();
    },
  };
}

function closingCard(
  heading: HTMLElement,
  lines: readonly string[],
  buttons: readonly HTMLElement[],
): HTMLElement {
  return h(
    'div',
    { class: 'film-closing' },
    heading,
    ...lines.map((line) => h('p', {}, line)),
    h('div', { class: 'button-row' }, ...buttons),
  );
}

function captionElement({ kicker, text }: Caption): HTMLElement {
  return h(
    'p',
    { class: 'film-caption' },
    h('span', { class: 'film-kicker' }, kicker),
    h('span', { class: 'film-line' }, text),
  );
}

/** Während des Films war alles andere verborgen und wurde neu gezeichnet. Deshalb findet der Browser nicht zurück. */
function refocus(element: Element | null): void {
  if (!(element instanceof HTMLElement)) return;
  const { focusKey } = element.dataset;
  const current = focusKey ? document.querySelector<HTMLElement>(`[data-focus-key="${focusKey}"]`) : element;
  current?.focus({ preventScroll: true });
}
