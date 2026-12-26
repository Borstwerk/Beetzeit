import { plantById } from '../../domain/catalog';
import type { Bed, OwnPlant } from '../../domain/types';
import { button, h } from '../dom';
import { bedText } from '../wording';
import { openDialog } from './dialog';

export type GardenDialogResult =
  | { readonly kind: 'editBed'; readonly bed: Bed }
  | { readonly kind: 'newBed' }
  | { readonly kind: 'arrange' }
  | { readonly kind: 'editPlant'; readonly own: OwnPlant }
  | { readonly kind: 'newPlant' }
  | { readonly kind: 'showExample' }
  | { readonly kind: 'download' }
  | { readonly kind: 'restore'; readonly file: File };

interface GardenDialogOptions {
  readonly beds: readonly Bed[];
  readonly ownPlants: readonly OwnPlant[];
  readonly isExample: boolean;
  readonly showsLife: boolean;
  /** Gilt sofort, der Dialog bleibt offen. */
  readonly onShowLife: (showsLife: boolean) => void;
}

/** Übersicht der Beete und eigenen Pflanzen, dazu Sicherung und Beispiel. */
export function openGardenDialog(options: GardenDialogOptions): Promise<GardenDialogResult | undefined> {
  const { beds, ownPlants, isExample, showsLife, onShowLife } = options;
  return openDialog<GardenDialogResult>('Mein Garten', (close) => {
    const fileInput = h('input', { attributes: { type: 'file', accept: '.json,application/json' } });
    fileInput.hidden = true;
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (file) close({ kind: 'restore', file });
    });
    const lifeBox = h('input', { attributes: { type: 'checkbox' } });
    lifeBox.checked = showsLife;
    lifeBox.addEventListener('change', () => {
      onShowLife(lifeBox.checked);
    });
    const bedList = h(
      'ul',
      { class: 'bed-list' },
      ...beds.map((bed) =>
        editableItem(bed.name, bedText(bed), () => {
          close({ kind: 'editBed', bed });
        }),
      ),
    );
    return [
      isExample ? h('p', {}, 'Gerade siehst du den Beispielgarten.') : bedList,
      h(
        'div',
        { class: 'button-row' },
        button('Neues Beet oder Topf', 'primary-button', () => {
          close({ kind: 'newBed' });
        }),
        button('Beete, Haus und Bäume anordnen', 'plain-button', () => {
          close({ kind: 'arrange' });
        }),
        !isExample &&
          button('Beispielbeet ansehen', 'plain-button', () => {
            close({ kind: 'showExample' });
          }),
      ),
      h(
        'section',
        {},
        h('h3', {}, 'Eigene Pflanzen'),
        ownPlants.length === 0
          ? h(
              'p',
              {},
              'Hast du eine besondere Sorte oder eine Pflanze, die Beetzeit nicht kennt? Leg sie dir an.',
            )
          : h(
              'ul',
              { class: 'bed-list' },
              ...ownPlants.map((own) =>
                editableItem(own.name, `ähnlich wie ${plantById(own.basedOn).name}`, () => {
                  close({ kind: 'editPlant', own });
                }),
              ),
            ),
        h(
          'div',
          { class: 'button-row' },
          button('Eigene Pflanze anlegen', 'plain-button', () => {
            close({ kind: 'newPlant' });
          }),
        ),
      ),
      h(
        'section',
        {},
        h('h3', {}, 'Leben im Bild'),
        h(
          'label',
          { class: 'check-field' },
          lifeBox,
          h('span', {}, 'Bienen, fallende Blätter und Schnee zeigen'),
        ),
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

function editableItem(name: string, description: string, onEdit: () => void): HTMLElement {
  const edit = button('Ändern', 'plain-button', onEdit);
  edit.setAttribute('aria-label', `${name} ändern`);
  return h('li', {}, h('span', {}, h('strong', {}, name), h('span', { class: 'quiet' }, description)), edit);
}
