import { h } from '../dom';

interface DialogPages {
  readonly element: HTMLElement;
  /** Ersetzt die Seite und beginnt wieder oben. */
  readonly show: (...content: readonly HTMLElement[]) => void;
}

/** Ein Dialog, in dem eine Auswahl auf die nächste Seite führt. */
export function createDialogPages(): DialogPages {
  const element = h('div', { class: 'dialog-pages' });
  return {
    element,
    show: (...content) => {
      element.replaceChildren(...content);
      element.closest('dialog')?.scrollTo({ top: 0 });
    },
  };
}

/** Überschrift einer Seite. Sie nimmt den Fokus, damit Vorlesehilfen den Wechsel bemerken. */
export function pageHeading(text: string): HTMLHeadingElement {
  return h('h3', { attributes: { tabindex: '-1' } }, text);
}
