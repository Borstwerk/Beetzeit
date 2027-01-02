import { formatDay } from '../../domain/calendar';
import { keepingOf, NO_JARS, type KeepingWay } from '../../domain/catalog/keeping';
import { ideasWith, type Crop, type DishIdea } from '../../domain/kitchen';
import type { GardenDay } from '../../domain/types';
import { button, h, onlyShown } from '../dom';
import { createReadAloud } from '../readAloud';
import { sourceList } from '../sources';
import { openDialog } from './dialog';
import { createDialogPages, pageHeading } from './dialogPages';
import { closeButton, dialogActions } from './formParts';

interface Kitchen {
  readonly day: GardenDay;
  readonly isToday: boolean;
  /** Was an diesem Tag reif ist. */
  readonly crops: readonly Crop[];
  /** Gerichte daraus, das beste zuerst. */
  readonly ideas: readonly DishIdea[];
  readonly next?: { readonly crop: Crop; readonly day: GardenDay };
}

/** Mehr Auswahl hilft niemandem, der nur wissen will, was es heute gibt. */
const SHOWN_AT_ONCE = 5;
const FROM_EXPERIENCE = 'Die Gerichte sind Ideen aus Erfahrung, keine geprüften Rezepte.';

/** Erst alles, was reif ist, mit Gerichten dazu. Ein Tipp auf eine Ernte zeigt, wohin mit ihr. */
export async function openKitchenDialog(kitchen: Kitchen): Promise<void> {
  const { day, isToday } = kitchen;
  const pages = createDialogPages();
  const readAloud = createReadAloud(() => pages.element.closest('dialog'));
  const turnTo = (...content: readonly HTMLElement[]): void => {
    readAloud.stop();
    pages.show(...content);
  };
  const showAll = (previous?: Crop): void => {
    const buttons = kitchen.crops.map((crop) => cropButton(crop, showCrop));
    turnTo(readAloud.element, ...overview(kitchen, buttons));
    if (previous) buttons[kitchen.crops.indexOf(previous)]?.focus();
  };
  const showCrop = (crop: Crop): void => {
    const heading = pageHeading(crop.name);
    const back = button('‹ Alles, was reif ist', 'plain-button page-back', () => {
      showAll(crop);
    });
    turnTo(back, heading, readAloud.element, ...cropPage(crop, kitchen.ideas));
    heading.focus();
  };
  await openDialog<undefined>(`Was koche ich ${isToday ? 'heute' : `am ${formatDay(day)}`}?`, (close) => {
    showAll();
    return [pages.element, dialogActions(closeButton('Schließen', close))];
  });
  readAloud.stop();
}

function overview(
  { isToday, crops, ideas, next }: Kitchen,
  cropButtons: readonly HTMLElement[],
): HTMLElement[] {
  const outlook =
    next && h('p', {}, `Als Nächstes wird reif: ${next.crop.name}, etwa ab ${formatDay(next.day)}.`);
  if (crops.length === 0) {
    const nothing = isToday
      ? 'Im Garten ist gerade nichts reif.'
      : 'An diesem Tag ist im Garten nichts reif.';
    return onlyShown(h('p', {}, nothing), outlook);
  }
  return onlyShown(
    h('h3', {}, 'Das ist reif'),
    h('p', { class: 'quiet' }, 'Zu viel von etwas? Tippe darauf, dann siehst du, wie du es aufhebst.'),
    h('div', { class: 'crops' }, ...cropButtons),
    outlook,
    dishSection(ideas),
  );
}

function cropPage(crop: Crop, ideas: readonly DishIdea[]): HTMLElement[] {
  const { caution } = crop;
  return onlyShown(
    caution !== undefined && warning(caution),
    // Wer hierher tippt, hat meist zu viel. Kochen steht deshalb erst an zweiter Stelle.
    keepingSection(crop),
    dishSection(ideasWith(crop, ideas)),
  );
}

function cropButton(crop: Crop, onChoose: (crop: Crop) => void): HTMLButtonElement {
  return button(crop.name, 'crop-button', () => {
    onChoose(crop);
  });
}

function dishSection(ideas: readonly DishIdea[]): HTMLElement[] {
  if (ideas.length === 0) return [];
  const [first, others] = [ideas.slice(0, SHOWN_AT_ONCE), ideas.slice(SHOWN_AT_ONCE)];
  const more = button('Mehr Ideen', 'plain-button page-back', () => {
    const cards = others.map(dishCard);
    more.replaceWith(...cards);
    cards[0]?.querySelector('summary')?.focus();
  });
  return onlyShown(
    h('h3', {}, 'Das wird daraus'),
    first.map(dishCard),
    others.length > 0 && more,
    h('p', { class: 'source' }, FROM_EXPERIENCE),
  );
}

/** Zugeklappt steht da, was aus dem eigenen Garten kommt. Das entscheidet, worauf man Lust hat. */
function dishCard({ dish, crops, missing }: DishIdea): HTMLElement {
  const needed = [...missing, ...dish.pantry];
  const cautions = [...new Set(crops.flatMap(({ caution }) => caution ?? []))];
  return h(
    'details',
    { class: 'fold-card' },
    h(
      'summary',
      {},
      h('strong', {}, dish.name),
      h('span', { class: 'quiet' }, `Aus deinem Garten: ${crops.map(({ name }) => name).join(', ')}`),
    ),
    ...(needed.length > 0 ? [h('h4', {}, 'Das brauchst du noch'), h('p', {}, `${needed.join(', ')}.`)] : []),
    h('h4', {}, 'So geht’s'),
    h('ol', { class: 'steps' }, ...dish.steps.map((step) => h('li', {}, step))),
    ...cautions.map(warning),
  );
}

function keepingSection({ id, isFruit }: Crop): HTMLElement[] {
  const { fresh, freeze, dry } = keepingOf(id);
  const ways = [
    ...(fresh ? [{ title: 'Frisch halten', ...fresh }] : []),
    ...(freeze ? [{ title: 'Einfrieren', ...freeze }] : []),
    ...(dry ? [{ title: 'Trocknen', ...dry }] : []),
  ];
  const notes: readonly KeepingWay[] = isFruit ? ways : [...ways, NO_JARS];
  return onlyShown(
    h('h3', {}, 'Zu viel davon?'),
    h(
      'dl',
      { class: 'keeping' },
      ...ways.map(({ title, text }) => h('div', {}, h('dt', {}, title), h('dd', {}, text))),
      h(
        'div',
        {},
        h('dt', {}, 'Verschenken'),
        h(
          'dd',
          {},
          'Stell eine Kiste mit „Zum Mitnehmen“ an den Zaun. Über Selbstgezogenes freut sich fast jeder.',
        ),
      ),
    ),
    ways.length === 0 &&
      h('p', { class: 'quiet' }, 'Wie es sich länger hält, dazu haben wir nichts Verlässliches gefunden.'),
    !isFruit && warning(NO_JARS.text),
    notes.length > 0 && sourceList([...new Set(notes.flatMap(({ sources }) => sources))], ''),
  );
}

function warning(text: string): HTMLElement {
  return h('p', { class: 'note note-bad' }, h('strong', {}, 'Vorsicht: '), text);
}
