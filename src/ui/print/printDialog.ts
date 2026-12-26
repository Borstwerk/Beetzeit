import type { Bed } from '../../domain/types';
import { openDialog } from '../dialogs/dialog';
import { checkbox, choices, closeButton, dialogActions, field, selectOf } from '../dialogs/formParts';
import { button, h } from '../dom';
import { bedSheets, calendarSheet, shoppingSheet, type PrintContent } from './sheets';

interface PrintDialogOptions {
  readonly year: number;
  readonly beds: readonly Bed[];
  /** Stellt zusammen, was für diese Beete gilt. */
  readonly contentFor: (beds: readonly Bed[]) => PrintContent;
}

const PARTS = [
  {
    label: 'Einkaufsliste',
    render: shoppingSheet,
    emptyText: 'Für dieses Jahr ist nichts mehr zu besorgen.',
  },
  { label: 'Gartenkalender', render: calendarSheet, emptyText: 'In diesem Jahr gibt es nichts zu tun.' },
  { label: 'Beetplan', render: bedSheets, emptyText: 'In diesem Jahr steht noch nichts im Beet.' },
] as const;

/** Zeigt die Seiten, wie sie aus dem Drucker kommen, und druckt sie auf Wunsch. */
export async function openPrintDialog({ year, beds, contentFor }: PrintDialogOptions): Promise<void> {
  await openDialog<undefined>(`Einkaufen und Drucken ${year}`, (close) => {
    const bedSelect = selectOf(
      [{ value: '', label: 'Alles zusammen' }, ...beds.map(({ id, name }) => ({ value: id, label: name }))],
      '',
    );
    const parts = PARTS.map((part) => ({ ...part, input: checkbox(true) }));
    const preview = h('div', { class: 'print-preview', attributes: { tabindex: '0', role: 'region' } });
    preview.setAttribute('aria-label', 'Vorschau');
    const print = button('Drucken', 'primary-button', () => {
      printPages(preview);
    });
    const show = (): void => {
      const chosenBeds = beds.filter(({ id }) => !bedSelect.value || id === bedSelect.value);
      const chosenParts = parts.filter(({ input }) => input.checked);
      const pages = pagesOf(chosenParts, contentFor(chosenBeds));
      print.disabled = !pages.hasSheets;
      preview.replaceChildren(...pages.elements);
    };
    for (const input of [bedSelect, ...parts.map((part) => part.input)]) {
      input.addEventListener('change', show);
    }
    show();

    return [
      h(
        'div',
        { class: 'print-options' },
        choices('Was möchtest du?', parts),
        beds.length > 1 && field('Für welches Beet?', bedSelect),
      ),
      preview,
      dialogActions(
        h('p', { class: 'quiet' }, 'Kein Drucker? Im nächsten Fenster kannst du es als PDF speichern.'),
        closeButton('Schließen', close),
        print,
      ),
    ];
  });
}

interface Pages {
  readonly elements: readonly HTMLElement[];
  /** Falsch, wenn es nichts zu drucken gibt, sondern nur Hinweise. */
  readonly hasSheets: boolean;
}

/** Blätter der gewählten Teile. Ist einer leer, steht da, warum. */
function pagesOf(parts: readonly (typeof PARTS)[number][], content: PrintContent): Pages {
  const pages = parts.map(({ render, emptyText }) => ({ sheets: render(content), emptyText }));
  return {
    elements: pages.flatMap(({ sheets, emptyText }) =>
      sheets.length > 0 ? sheets : [h('p', { class: 'print-empty' }, emptyText)],
    ),
    hasSheets: pages.some(({ sheets }) => sheets.length > 0),
  };
}

/** Ein Dialog lässt sich nicht über mehrere Seiten drucken. Deshalb kommt eine Kopie direkt in die Seite. */
function printPages(preview: HTMLElement): void {
  const pages = h('div', { class: 'print-pages' });
  pages.append(...[...preview.children].map((sheet) => sheet.cloneNode(true)));
  document.body.append(pages);
  window.addEventListener(
    'afterprint',
    () => {
      pages.remove();
    },
    { once: true },
  );
  window.print();
}
