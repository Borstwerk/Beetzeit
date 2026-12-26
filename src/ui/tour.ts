import { button, h } from './dom';

export interface TourStep {
  readonly title: string;
  readonly text: string;
  /** Worum es geht. Wird umrandet, wenn es nicht das ganze Bild ist. Fehlt es gerade, bleibt nur der Text. */
  readonly target: string;
  readonly isFramed: boolean;
}

interface TourOptions {
  readonly steps: readonly TourStep[];
  /** Womit es am Ende weitergeht, etwa mit dem eigenen Beet. */
  readonly finish: { readonly label: string; readonly run: () => void };
}

const FRAME = 'tour-target';

/**
 * Zeigt die Schritte nacheinander in einer kleinen Karte. Die Seite bleibt dabei bedienbar, denn was gerade erklärt
 * wird, soll man gleich ausprobieren können. Escape und „Beenden“ hören jederzeit auf.
 */
export function showTour({ steps, finish }: TourOptions): void {
  const returnTo = document.activeElement;
  const card = h('div', { class: 'tour', attributes: { role: 'dialog', 'aria-labelledby': 'tour-title' } });
  let framed: Element | null = null;
  const unframe = (): void => {
    framed?.classList.remove(FRAME);
  };
  const end = (): void => {
    unframe();
    card.remove();
    if (returnTo instanceof HTMLElement && returnTo.isConnected) returnTo.focus();
  };
  const show = (index: number): void => {
    const step = steps[index];
    if (!step) return;
    unframe();
    framed = document.querySelector(step.target);
    if (step.isFramed) framed?.classList.add(FRAME);
    framed?.scrollIntoView({ block: 'start' });
    const isLast = index === steps.length - 1;
    const heading = h('h2', { attributes: { id: 'tour-title', tabindex: '-1' } }, step.title);
    card.replaceChildren(
      h('p', { class: 'quiet' }, `${index + 1} von ${steps.length}`),
      heading,
      h('p', {}, step.text),
      h(
        'div',
        { class: 'button-row' },
        button('Beenden', 'plain-button', end),
        index > 0 &&
          button('Zurück', 'plain-button', () => {
            show(index - 1);
          }),
        isLast
          ? button(finish.label, 'primary-button', () => {
              end();
              finish.run();
            })
          : button('Weiter', 'primary-button', () => {
              show(index + 1);
            }),
      ),
    );
    heading.focus({ preventScroll: true });
  };
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') end();
  });
  document.querySelector('.tour')?.remove();
  document.body.append(card);
  show(0);
}
