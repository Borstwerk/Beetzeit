import type { Bed } from '../../domain/types';
import { button, h } from '../dom';
import { sizeText } from '../wording';
import { openDialog } from './dialog';

export type GardenDialogResult =
  | { readonly kind: 'editBed'; readonly bed: Bed }
  | { readonly kind: 'newBed' }
  | { readonly kind: 'showExample' }
  | { readonly kind: 'download' }
  | { readonly kind: 'restore'; readonly file: File };

/** Übersicht der Beete, dazu Sicherung und Beispiel. */
export function openGardenDialog(
  beds: readonly Bed[],
  isExample: boolean,
): Promise<GardenDialogResult | undefined> {
  return openDialog<GardenDialogResult>('Mein Garten', (close) => {
    const fileInput = h('input', { attributes: { type: 'file', accept: '.json,application/json' } });
    fileInput.hidden = true;
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (file) close({ kind: 'restore', file });
    });
    const bedList = h(
      'ul',
      { class: 'bed-list' },
      ...beds.map((bed) => {
        const edit = button('Ändern', 'plain-button', () => {
          close({ kind: 'editBed', bed });
        });
        edit.setAttribute('aria-label', `${bed.name} ändern`);
        return h(
          'li',
          {},
          h(
            'span',
            {},
            h('strong', {}, bed.name),
            h('span', { class: 'quiet' }, sizeText({ w: bed.cols, h: bed.rows })),
          ),
          edit,
        );
      }),
    );
    return [
      isExample ? h('p', {}, 'Gerade siehst du den Beispielgarten.') : bedList,
      h(
        'div',
        { class: 'button-row' },
        button('Neues Beet', 'primary-button', () => {
          close({ kind: 'newBed' });
        }),
        !isExample &&
          button('Beispielbeet ansehen', 'plain-button', () => {
            close({ kind: 'showExample' });
          }),
      ),
      h(
        'section',
        {},
        h('h3', {}, 'Sicherung'),
        h(
          'p',
          {},
          'Dein Garten liegt nur in diesem Browser. Löschst du die Browserdaten, ist er weg. ' +
            'Als Datei gesichert kannst du ihn behalten und auf ein anderes Gerät mitnehmen.',
        ),
        h(
          'div',
          { class: 'button-row' },
          !isExample &&
            button('Als Datei sichern', 'plain-button', () => {
              close({ kind: 'download' });
            }),
          button('Sicherung laden', 'plain-button', () => {
            fileInput.click();
          }),
          fileInput,
        ),
      ),
      h(
        'div',
        { class: 'dialog-actions' },
        button('Schließen', 'plain-button', () => {
          close();
        }),
      ),
    ];
  });
}
