import { h } from '../dom';

/** Ein Dialog lässt sich nicht über mehrere Seiten drucken. Deshalb kommt eine Kopie direkt in die Seite. */
export function printPages(preview: HTMLElement): void {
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
