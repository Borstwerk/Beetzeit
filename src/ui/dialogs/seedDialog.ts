import { plantById } from '../../domain/catalog';
import { seedLifeOf, seedState } from '../../domain/seeds';
import type { Plant, SeedPacket } from '../../domain/types';
import { button, h } from '../dom';
import { packetAdvice, packetText, SEED_TEST } from '../seedText';
import { sourceList } from '../sources';
import { openDialog } from './dialog';
import { closeButton, dialogActions, dialogForm, field, submitButton } from './formParts';
import { plantSelect } from './plantSelect';

const TEST_SOURCE = 'oekotest-samen';
const OLDEST_YEARS = 30;
const MOST_PLANTS = 100_000;

type SeedPacketResult = { readonly kind: 'save'; readonly packet: SeedPacket } | { readonly kind: 'remove' };

interface SeedPacketOptions {
  readonly id: string;
  /** Fehlt, wenn eine Tüte dazukommt. */
  readonly packet?: SeedPacket;
  readonly plants: readonly Plant[];
  readonly currentYear: number;
}

/** Trägt eine Tüte Samen ein oder ändert sie. */
export function openSeedPacketDialog(options: SeedPacketOptions): Promise<SeedPacketResult | undefined> {
  const { id, packet, plants, currentYear } = options;
  return openDialog<SeedPacketResult>(packet ? 'Samen ändern' : 'Samen eintragen', (close) => {
    const plant = plantSelect(plants, packet?.plantId);
    const oldest = Math.min(currentYear - OLDEST_YEARS, packet?.year ?? currentYear);
    // Im Herbst gibt es schon Tüten fürs nächste Jahr.
    const newest = Math.max(currentYear + 1, packet?.year ?? currentYear);
    const year = numberInput(oldest, newest, packet?.year ?? currentYear);
    year.required = true;
    const amount = numberInput(1, MOST_PLANTS, packet?.plants);
    const save = (): void => {
      close({
        kind: 'save',
        packet: {
          id,
          plantId: plant.value,
          year: year.valueAsNumber,
          ...(amount.value === '' ? {} : { plants: amount.valueAsNumber }),
        },
      });
    };
    const remove = button('Samen löschen', 'plain-button danger', () => {
      close({ kind: 'remove' });
    });
    return [
      dialogForm(
        save,
        field('Wovon sind die Samen?', plant),
        field(
          'Aus welchem Jahr?',
          year,
          hint('Steht auf der Tüte. Hast du sie selbst gesammelt, zählt das Jahr der Ernte.'),
        ),
        field(
          'Für wie viele Pflanzen?',
          amount,
          hint('Steht oft hinten auf der Tüte. Leer heißt: Es sind auf jeden Fall genug.'),
        ),
        dialogActions(packet && remove, closeButton('Abbrechen', close), submitButton('Speichern')),
      ),
    ];
  });
}

function hint(text: string): HTMLElement {
  return h('span', { class: 'hint' }, text);
}

function numberInput(min: number, max: number, value: number | undefined): HTMLInputElement {
  return h('input', {
    attributes: {
      type: 'number',
      inputmode: 'numeric',
      min: String(min),
      max: String(max),
      value: value === undefined ? '' : String(value),
    },
  });
}

type SeedListResult = { readonly kind: 'new' } | { readonly kind: 'edit'; readonly packet: SeedPacket };

/** Alle Samen im Schrank und ob sie noch gut sind. */
export function openSeedListDialog(
  packets: readonly SeedPacket[],
  currentYear: number,
): Promise<SeedListResult | undefined> {
  const isAnyDoubtful = packets.some((packet) => seedState(packet, currentYear) === 'test');
  return openDialog<SeedListResult>('Deine Samen', (close) => [
    h('p', {}, 'Was davon noch gut ist, musst du nicht kaufen. Ist eine Tüte leer, lösch sie.'),
    h(
      'ul',
      { class: 'bed-list' },
      ...byPlantName(packets).map((packet) =>
        packetItem(packet, currentYear, () => {
          close({ kind: 'edit', packet });
        }),
      ),
    ),
    ...(isAnyDoubtful
      ? [h('section', {}, h('h3', {}, 'So testest du ältere Samen'), h('p', {}, SEED_TEST))]
      : []),
    h('div', {}, ...sourceList(sourcesFor(packets, isAnyDoubtful), 'Für diese Samen gibt es keine Angaben.')),
    dialogActions(
      closeButton('Schließen', close),
      button('Samen eintragen', 'primary-button', () => {
        close({ kind: 'new' });
      }),
    ),
  ]);
}

function packetItem(packet: SeedPacket, currentYear: number, onEdit: () => void): HTMLElement {
  const { name } = plantById(packet.plantId);
  const edit = button('Ändern', 'plain-button', onEdit);
  edit.setAttribute('aria-label', `${name} von ${packet.year} ändern`);
  return h(
    'li',
    {},
    h(
      'span',
      {},
      h('strong', {}, name),
      h('span', { class: 'quiet' }, packetText(packet)),
      h('span', { class: 'quiet' }, packetAdvice(packet, currentYear)),
    ),
    edit,
  );
}

function byPlantName(packets: readonly SeedPacket[]): SeedPacket[] {
  const nameOf = ({ plantId }: SeedPacket): string => plantById(plantId).name;
  return packets.toSorted((a, b) => nameOf(a).localeCompare(nameOf(b), 'de') || a.year - b.year);
}

function sourcesFor(packets: readonly SeedPacket[], showsTest: boolean): string[] {
  const lives = packets.flatMap(({ plantId }) => seedLifeOf(plantId)?.source ?? []);
  return [...new Set([...lives, ...(showsTest ? [TEST_SOURCE] : [])])];
}
