import type { Cause, Sign } from '../../domain/catalog/troubles';
import { affectedBy, signsFor } from '../../domain/troubleshooting';
import type { Plant } from '../../domain/types';
import { button, h } from '../dom';
import { signPicture } from '../signPictures';
import { sourceList } from '../sources';
import { openDialog } from './dialog';

/** Um welche Pflanzen es geht: eine bestimmte oder alles, was dieses Jahr wächst. */
export interface HelpTopic {
  readonly plant?: Plant;
  readonly grown: readonly Plant[];
}

/** Erst antippen, was man sieht, dann die möglichen Ursachen vergleichen. */
export function openHelpDialog({ plant, grown }: HelpTopic): Promise<void> {
  const plants = plant ? [plant] : grown;
  const title = plant ? `${plant.name}: Was siehst du?` : 'Was siehst du?';
  return openDialog<undefined>(title, (close) => {
    const content = h('div', { class: 'help-content' });
    const show = (...elements: readonly HTMLElement[]): void => {
      content.replaceChildren(...elements);
      content.closest('dialog')?.scrollTo({ top: 0 });
    };
    const showSigns = (previous?: Sign): void => {
      const signs = signsFor(plants);
      const buttons = signs.map((sign) => signButton(sign, showCauses));
      show(
        h('p', { class: 'quiet' }, 'Tippe an, was deiner Pflanze am ähnlichsten sieht.'),
        h('div', { class: 'signs' }, ...buttons),
      );
      if (previous) buttons[signs.findIndex(({ id }) => id === previous.id)]?.focus();
    };
    const showCauses = (sign: Sign): void => {
      const heading = h('h3', { attributes: { tabindex: '-1' } }, sign.name);
      show(
        button('‹ Etwas anderes', 'plain-button help-back', () => {
          showSigns(sign);
        }),
        heading,
        sign.causes.length > 1
          ? h('p', { class: 'quiet' }, 'Vergleiche, was zutrifft, und tippe darauf.')
          : h('p', { class: 'quiet' }, 'Das ist der übliche Grund.'),
        ...sign.causes.map((cause) =>
          causeDetails(cause, plant ? undefined : grown, sign.causes.length === 1),
        ),
      );
      heading.focus();
    };
    showSigns();
    return [
      content,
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

function signButton(sign: Sign, onChoose: (sign: Sign) => void): HTMLButtonElement {
  const element = button('', 'sign-button', () => {
    onChoose(sign);
  });
  element.append(signPicture(sign.id), sign.name);
  return element;
}

/** Zugeklappt sieht man nur Ursache und Erkennungszeichen, das reicht zum Vergleichen. */
function causeDetails(cause: Cause, grown: readonly Plant[] | undefined, isOpen: boolean): HTMLElement {
  const affected = grown && affectedBy(cause, grown);
  const details = h(
    'details',
    { class: 'cause' },
    h(
      'summary',
      {},
      h('strong', {}, cause.name),
      h('span', {}, cause.clue),
      affected?.length
        ? h('span', { class: 'quiet' }, `Bei dir: ${affected.map(({ name }) => name).join(', ')}`)
        : false,
    ),
    h('h4', {}, 'Das hilft jetzt'),
    h('ul', { class: 'needs' }, ...cause.now.map((step) => h('li', {}, step))),
    ...(cause.prevent.length > 0
      ? [
          h('h4', {}, 'Damit es nicht wiederkommt'),
          h('ul', { class: 'needs' }, ...cause.prevent.map((step) => h('li', {}, step))),
        ]
      : []),
    cause.caution !== undefined &&
      h('p', { class: 'note note-bad' }, h('strong', {}, 'Vorsicht: '), cause.caution),
    cause.alsoCalled !== undefined && h('p', { class: 'quiet' }, `Im Laden heißt das „${cause.alsoCalled}“.`),
    ...sourceList(cause.sources, 'Erfahrungswerte, an keiner Fachquelle geprüft.'),
  );
  details.open = isOpen;
  return details;
}
