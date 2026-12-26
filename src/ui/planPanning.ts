import { button, h } from './dom';

/** So viel vom sichtbaren Ausschnitt rückt ein Tipp weiter. Der Rest bleibt zur Orientierung stehen. */
const STEP = 0.7;

/**
 * Macht einen Ausschnitt mit Knöpfen verschiebbar. Im Beet zieht der Finger schon Flächen auf und kann nicht auch noch
 * blättern. Passt alles hinein, sind die Knöpfe weg.
 */
export function createPanning(content: HTMLElement): readonly HTMLElement[] {
  const frame = h('div', { class: 'plan-frame' }, content);
  const move = (direction: -1 | 1): void => {
    frame.scrollBy({ left: direction * frame.clientWidth * STEP });
  };
  const back = button('← Nach links', 'plain-button', () => {
    move(-1);
  });
  const on = button('Nach rechts →', 'plain-button', () => {
    move(1);
  });
  const buttons = h('div', { class: 'plan-panning' }, back, on);
  buttons.hidden = true;
  const update = (): void => {
    const hidden = frame.scrollWidth - frame.clientWidth;
    buttons.hidden = hidden <= 1;
    back.disabled = frame.scrollLeft <= 1;
    on.disabled = frame.scrollLeft >= hidden - 1;
  };
  // Die Knöpfe verschieben selbst das Bild. Mitten in der Messung meldet Safari das als Fehler.
  const observer = new ResizeObserver(() => requestAnimationFrame(update));
  observer.observe(frame);
  observer.observe(content);
  frame.addEventListener('scroll', update, { passive: true });
  return [frame, buttons];
}
