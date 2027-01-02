import type { NatureSeason } from '../../domain/region';
import { button, h, withFocusKey } from '../dom';
import type { PanelActions } from './panel';

const NEW_PLACES =
  'Beetzeit übernimmt deine Pflanzen und sucht für jede einen Platz, an dem sich der Boden erholt hat.';

export function invitation(actions: PanelActions, canWatchFilm: boolean): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, 'Das ist ein Beispiel'),
    h(
      'p',
      {},
      'Probier es aus, oder sag gleich, was du gern isst. Dann siehst du dein eigenes Beet durchs Jahr wachsen. Ohne Konto, kostenlos.',
    ),
    button('Eigenes Beet anlegen', 'primary-button', actions.onNewBed),
    h(
      'div',
      { class: 'button-row' },
      canWatchFilm && withFocusKey(button('Film ansehen', 'plain-button', actions.onWatchFilm), 'film'),
      withFocusKey(button('Zeig mir, wie es geht', 'plain-button', actions.onTour), 'tour'),
    ),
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
export function changePlanSection(
  actions: PanelActions,
  {
    year,
    chosen,
    canReplan,
  }: { readonly year: number; readonly chosen?: string | undefined; readonly canReplan: boolean },
): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, `Plan für ${year} ändern`),
    h('p', {}, 'Tippe eine Pflanze an, um sie zu versetzen, zu entfernen oder ihren Termin zu ändern.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button(`${chosen ?? 'Freie Stellen'} füllen lassen`, 'plain-button', actions.onFillBed),
        'fill',
      ),
      canReplan &&
        withFocusKey(button(`${chosen ?? 'Beet'} neu planen`, 'plain-button', actions.onReplanBed), 'replan'),
    ),
  );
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
