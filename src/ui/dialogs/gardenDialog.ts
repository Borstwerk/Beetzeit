import { plantById } from '../../domain/catalog';
import type { Bed, OwnPlant } from '../../domain/types';
import { button, h } from '../dom';
import { countedText } from '../../domain/countedText';
import { bedText } from '../wording';
import { openDialog } from './dialog';
import { checkbox, closeButton, dialogActions } from './formParts';

type GardenDialogResult =
  | { readonly kind: 'editBed'; readonly bed: Bed }
  | { readonly kind: 'copyBed'; readonly bed: Bed }
  | { readonly kind: 'newBed' }
  | { readonly kind: 'arrange' }
  | { readonly kind: 'editPlant'; readonly own: OwnPlant }
  | { readonly kind: 'newPlant' }
  | { readonly kind: 'seeds' }
  | { readonly kind: 'showExample' }
  | { readonly kind: 'download' }
  | { readonly kind: 'restore'; readonly file: File };

interface GardenDialogOptions {
  readonly beds: readonly Bed[];
  readonly ownPlants: readonly OwnPlant[];
  readonly seedPacketCount: number;
  readonly isExample: boolean;
  readonly showsLife: boolean;
  /** Gilt sofort, der Dialog bleibt offen. */
  readonly onShowLife: (showsLife: boolean) => void;
}

/** Schließt den Dialog mit dem, was als Nächstes geschehen soll. */
type Choose = (result: GardenDialogResult) => void;

/** Übersicht der Beete und eigenen Pflanzen, dazu Sicherung und Beispiel. */
export function openGardenDialog(options: GardenDialogOptions): Promise<GardenDialogResult | undefined> {
  return openDialog<GardenDialogResult>('Mein Garten', (close) => [
    ...bedElements(options, close),
    ownPlantSection(options.ownPlants, close),
    seedSection(options.seedPacketCount, close),
    lifeSection(options),
    backupSection(options.isExample, close),
    dialogActions(closeButton('Schließen', close)),
  ]);
}

function bedElements({ beds, isExample }: GardenDialogOptions, choose: Choose): HTMLElement[] {
  const items = beds.map((bed) =>
    listItem(
      bed.name,
      bedText(bed),
      itemButton('Kopieren', `${bed.name} kopieren`, () => {
        choose({ kind: 'copyBed', bed });
      }),
      itemButton('Ändern', `${bed.name} ändern`, () => {
        choose({ kind: 'editBed', bed });
      }),
    ),
  );
  return [
    isExample ? h('p', {}, 'Gerade siehst du den Beispielgarten.') : h('ul', { class: 'bed-list' }, ...items),
    h(
      'div',
      { class: 'button-row' },
      button('Neues Beet oder Topf', 'primary-button', () => {
        choose({ kind: 'newBed' });
      }),
      button('Beete, Haus und Bäume anordnen', 'plain-button', () => {
        choose({ kind: 'arrange' });
      }),
      !isExample &&
        button('Beispielbeet ansehen', 'plain-button', () => {
          choose({ kind: 'showExample' });
        }),
    ),
  ];
}

function ownPlantSection(ownPlants: readonly OwnPlant[], choose: Choose): HTMLElement {
  const items = ownPlants.map((own) =>
    listItem(
      own.name,
      `ähnlich wie ${plantById(own.basedOn).name}`,
      itemButton('Ändern', `${own.name} ändern`, () => {
        choose({ kind: 'editPlant', own });
      }),
    ),
  );
  return h(
    'section',
    {},
    h('h3', {}, 'Eigene Pflanzen'),
    items.length > 0
      ? h('ul', { class: 'bed-list' }, ...items)
      : h(
          'p',
          {},
          'Hast du eine besondere Sorte oder eine Pflanze, die Beetzeit nicht kennt? Leg sie dir an.',
        ),
    h(
      'div',
      { class: 'button-row' },
      button('Eigene Pflanze anlegen', 'plain-button', () => {
        choose({ kind: 'newPlant' });
      }),
    ),
  );
}

function seedSection(packetCount: number, choose: Choose): HTMLElement {
  const text =
    packetCount === 0
      ? 'Hast du noch Samen im Schrank? Trag sie ein. Dann siehst du, ob sie noch gut sind, und kaufst nichts doppelt.'
      : `Eingetragen: ${countedText(packetCount, 'Tüte', 'Tüten')}.`;
  return h(
    'section',
    {},
    h('h3', {}, 'Samen'),
    h('p', {}, text),
    h(
      'div',
      { class: 'button-row' },
      button(packetCount === 0 ? 'Samen eintragen' : 'Samen ansehen', 'plain-button', () => {
        choose({ kind: 'seeds' });
      }),
    ),
  );
}

function lifeSection({ showsLife, onShowLife }: GardenDialogOptions): HTMLElement {
  const box = checkbox(showsLife);
  box.addEventListener('change', () => {
    onShowLife(box.checked);
  });
  return h(
    'section',
    {},
    h('h3', {}, 'Leben im Bild'),
    h('label', { class: 'check-field' }, box, h('span', {}, 'Bienen, fallende Blätter und Schnee zeigen')),
  );
}

function backupSection(isExample: boolean, choose: Choose): HTMLElement {
  const fileInput = h('input', { attributes: { type: 'file', accept: '.json,application/json' } });
  fileInput.hidden = true;
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) choose({ kind: 'restore', file });
  });
  return h(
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
          choose({ kind: 'download' });
        }),
      button('Sicherung laden', 'plain-button', () => {
        fileInput.click();
      }),
      fileInput,
    ),
  );
}

function listItem(name: string, description: string, ...buttons: readonly HTMLElement[]): HTMLElement {
  return h(
    'li',
    {},
    h('span', {}, h('strong', {}, name), h('span', { class: 'quiet' }, description)),
    h('div', { class: 'button-row' }, ...buttons),
  );
}

/** Vorlesehilfen sagen dazu, worum es geht, denn der Knopf steht in jeder Zeile. */
function itemButton(label: string, spokenLabel: string, onPress: () => void): HTMLButtonElement {
  const element = button(label, 'plain-button', onPress);
  element.setAttribute('aria-label', spokenLabel);
  return element;
}
