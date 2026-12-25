import type { Bed } from '../domain/types';
import { button, h } from './dom';

export interface MastheadActions {
  readonly onSelectBed: (bedId: string) => void;
  readonly onChangeYear: (step: 1 | -1) => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onOpenGarden: () => void;
}

export interface MastheadState {
  readonly beds: readonly Bed[];
  readonly bedId: string;
  readonly year: number;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly notice: string;
}

export interface Masthead {
  readonly element: HTMLElement;
  update(state: MastheadState): void;
}

/** Kopf: welches Beet, welches Jahr, Rückgängig und der Weg zu Beeten und Sicherung. */
export function createMasthead(actions: MastheadActions): Masthead {
  const undo = iconButton('↶', 'Rückgängig', actions.onUndo);
  const redo = iconButton('↷', 'Wiederholen', actions.onRedo);
  const bedSelect = h('select', { class: 'bed-select', attributes: { 'aria-label': 'Beet' } });
  bedSelect.addEventListener('change', () => {
    actions.onSelectBed(bedSelect.value);
  });
  const year = h('output', { class: 'year' });
  const notice = h('p', { class: 'notice', attributes: { role: 'status' } });
  let shownBeds: readonly Bed[] = [];

  return {
    element: h(
      'header',
      { class: 'masthead' },
      h('h1', {}, 'Beetzeit'),
      h(
        'div',
        { class: 'masthead-tools' },
        undo,
        redo,
        button('Mein Garten', 'plain-button', actions.onOpenGarden),
      ),
      bedSelect,
      h(
        'div',
        { class: 'year-stepper', attributes: { role: 'group', 'aria-label': 'Gartenjahr' } },
        iconButton('‹', 'Ein Jahr zurück', () => {
          actions.onChangeYear(-1);
        }),
        year,
        iconButton('›', 'Ein Jahr weiter', () => {
          actions.onChangeYear(1);
        }),
      ),
      notice,
    ),
    update(state) {
      if (state.beds !== shownBeds) {
        shownBeds = state.beds;
        bedSelect.replaceChildren(
          ...state.beds.map((bed) => h('option', { attributes: { value: bed.id } }, bed.name)),
        );
      }
      bedSelect.value = state.bedId;
      year.textContent = String(state.year);
      undo.disabled = !state.canUndo;
      redo.disabled = !state.canRedo;
      if (notice.textContent !== state.notice) notice.textContent = state.notice;
    },
  };
}

function iconButton(symbol: string, label: string, onClick: () => void): HTMLButtonElement {
  const element = button('', 'icon-button', onClick);
  element.setAttribute('aria-label', label);
  element.title = label;
  element.append(h('span', { attributes: { 'aria-hidden': 'true' } }, symbol));
  return element;
}
