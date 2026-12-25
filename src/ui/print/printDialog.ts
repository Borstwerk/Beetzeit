import type { Bed } from '../../domain/types';
import { openDialog } from '../dialogs/dialog';
import { button, h } from '../dom';
import { bedSheets, calendarSheet, shoppingSheet, type PrintContent } from './sheets';

export interface PrintDialogOptions {
  readonly year: number;
  readonly beds: readonly Bed[];
  /** Stellt zusammen, was für diese Beete gilt. */
  readonly contentFor: (beds: readonly Bed[]) => PrintContent;
}

const PARTS = [
  { label: 'Einkaufsliste', render: shoppingSheet, isEmpty: 'Für dieses Jahr ist nichts mehr zu besorgen.' },
  { label: 'Gartenkalender', render: calendarSheet, isEmpty: 'In diesem Jahr gibt es nichts zu tun.' },
  { label: 'Beetplan', render: bedSheets, isEmpty: 'In diesem Jahr steht noch nichts im Beet.' },
] as const;

/** Zeigt die Seiten, wie sie aus dem Drucker kommen, und druckt sie auf Wunsch. */
export async function openPrintDialog({ year, beds, contentFor }: PrintDialogOptions): Promise<void> {
  await openDialog<undefined>(`Einkaufen und Drucken ${year}`, (close) => {
    const bedSelect = h(
      'select',
      {},
      h('option', { attributes: { value: '' } }, 'Alles zusammen'),
      ...beds.map((bed) => h('option', { attributes: { value: bed.id } }, bed.name)),
    );
    const parts = PARTS.map((part) => {
      const input = h('input', { attributes: { type: 'checkbox' } });
      input.checked = true;
      return { ...part, input };
    });
    const preview = h('div', { class: 'print-preview', attributes: { tabindex: '0', role: 'region' } });
    preview.setAttribute('aria-label', 'Vorschau');
    const print = button('Drucken', 'primary-button', () => {
      printPages(preview);
    });

    const show = (): void => {
      const chosen = beds.filter(({ id }) => !bedSelect.value || id === bedSelect.value);
      const content = contentFor(chosen);
      const pages = parts
        .filter(({ input }) => input.checked)
        .map(({ render, isEmpty }) => ({ sheets: render(content), isEmpty }));
      print.disabled = pages.every(({ sheets }) => sheets.length === 0);
      preview.replaceChildren(
        ...pages.flatMap(({ sheets, isEmpty }) =>
          sheets.length > 0 ? sheets : [h('p', { class: 'print-empty' }, isEmpty)],
        ),
      );
    };
    for (const input of [bedSelect, ...parts.map((part) => part.input)])
      input.addEventListener('change', show);
    show();

    return [
      h(
        'div',
        { class: 'print-options' },
        h(
          'fieldset',
          { class: 'choices' },
          h('legend', {}, 'Was möchtest du?'),
          ...parts.map(({ label, input }) => h('label', {}, input, label)),
        ),
        ...(beds.length > 1 ? [h('label', { class: 'field' }, 'Für welches Beet?', bedSelect)] : []),
      ),
      preview,
      h(
        'div',
        { class: 'dialog-actions' },
        h('p', { class: 'quiet' }, 'Kein Drucker? Im nächsten Fenster kannst du es als PDF speichern.'),
        button('Schließen', 'plain-button', () => {
          close();
        }),
        print,
      ),
    ];
  });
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
