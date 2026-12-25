import { button, h } from './dom';

const VISIBLE_MS = 7000;

export interface Toast {
  readonly element: HTMLElement;
  readonly show: (text: string, options?: { readonly undo: boolean }) => void;
}

/** Kurze Rückmeldung am unteren Rand. Vorlesehilfen lesen sie mit. */
export function createToast(onUndo: () => void): Toast {
  const element = h('div', { class: 'toast', attributes: { role: 'status' } });
  let timer = 0;
  const hide = (): void => {
    element.replaceChildren();
  };
  return {
    element,
    show(text, { undo } = { undo: false }) {
      window.clearTimeout(timer);
      element.replaceChildren(
        h('span', {}, text),
        ...(undo
          ? [
              button('Rückgängig', 'toast-button', () => {
                hide();
                onUndo();
              }),
            ]
          : []),
      );
      timer = window.setTimeout(hide, VISIBLE_MS);
    },
  };
}
