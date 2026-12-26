import type { NatureSeason } from '../../domain/region';
import { button, h, withFocusKey } from '../dom';
import type { PanelActions } from './panel';

const NEW_PLACES =
  'Beetzeit übernimmt deine Pflanzen und sucht für jede einen Platz, an dem sich der Boden erholt hat.';

export function invitation(actions: PanelActions): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, 'Das ist ein Beispiel'),
    h(
      'p',
      {},
      'Probier es aus, oder leg gleich dein eigenes Beet an. Beetzeit füllt es auf Wunsch fürs ganze Jahr. Ohne Konto, kostenlos.',
    ),
    button('Eigenes Beet anlegen', 'primary-button', actions.onNewBed),
    withFocusKey(button('Zeig mir, wie es geht', 'plain-button', actions.onTour), 'tour'),
  );
}

export function planOffer(actions: PanelActions, chosen: string | undefined): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, 'Was isst du gern?'),
    h(
      'p',
      {},
      `Wähle deine Lieblinge, und Beetzeit plant damit ${chosen ? `${chosen} für ` : ''}das ganze Jahr.`,
    ),
    button('Plan vorschlagen lassen', 'primary-button', actions.onFillBed),
  );
}

/** Für ein Beet, in dem schon etwas geplant ist. */
export function fillSection(actions: PanelActions, chosen = 'Freie Stellen'): HTMLElement {
  return h('div', {}, button(`${chosen} füllen lassen`, 'plain-button', actions.onFillBed));
}

export function repeatOffer(actions: PanelActions, year: number): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, `Wieder wie ${year - 1}?`),
    h('p', {}, NEW_PLACES),
    button(`${year} planen lassen`, 'primary-button', () => {
      actions.onRepeatInto(year);
    }),
  );
}

export function nextYearSection(actions: PanelActions, year: number): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, `Schon an ${year} denken`),
    h('p', {}, NEW_PLACES),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button(`${year} planen lassen`, 'plain-button', () => {
          actions.onRepeatInto(year);
        }),
        'next-year',
      ),
    ),
  );
}

export function backupSection(actions: PanelActions): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, 'Sichere deinen Garten'),
    h(
      'p',
      {},
      'Du hast viel eingetragen. Das liegt bisher nur in diesem Browser. Als Datei geht es nicht verloren.',
    ),
    h(
      'div',
      { class: 'button-row' },
      button('Als Datei sichern', 'plain-button', actions.onBackUp),
      button('Später', 'plain-button', actions.onPostponeBackup),
    ),
  );
}

/** Freiwillig und ohne Fachwissen: Wer nichts sieht oder nicht hinschaut, lässt die Frage einfach stehen. */
export function questionSection(actions: PanelActions, season: NatureSeason): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, season.question ?? ''),
    h(
      'p',
      {},
      'Wenn ja, passt Beetzeit deine nächsten Termine an dieses Jahr an. Wenn nicht, lass die Frage einfach stehen.',
    ),
    button('Ja, seit dieser Woche', 'plain-button', () => {
      actions.onConfirmSeason(season);
    }),
  );
}
