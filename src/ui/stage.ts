import { formatDay } from '../domain/calendar';
import type { NatureSeason } from '../domain/region';
import type { GardenDay } from '../domain/types';
import { h } from './dom';
import { natureColor } from './natureColors';
import type { View } from './viewSwitch';

interface StageState {
  readonly view: View;
  readonly day: GardenDay;
  readonly season: NatureSeason;
  /** Alles, was im Bild steht. */
  readonly bedNames: readonly string[];
}

interface Stage {
  readonly element: HTMLElement;
  /** Hierhin kommt das 3D-Bild. */
  readonly canvasHost: HTMLElement;
  update(state: StageState): void;
}

/** Bühne mit 3D-Bild, Plan und Datum. Ihre Farbe folgt der Jahreszeit. */
export function createStage(plan: HTMLElement, viewSwitch: HTMLElement, toast: HTMLElement): Stage {
  const day = h('span');
  const season = h('span', { class: 'plate-season' });
  const canvasHost = h('div', { class: 'canvas-host', attributes: { role: 'img' } });
  const element = h(
    'main',
    { class: 'stage' },
    canvasHost,
    plan,
    h('p', { class: 'date-plate' }, day, season),
    viewSwitch,
    toast,
  );
  return {
    element,
    canvasHost,
    update(state) {
      element.dataset.view = state.view;
      day.textContent = formatDay(state.day);
      season.textContent = state.season.name;
      document.documentElement.style.setProperty('--season', natureColor(state.season));
      canvasHost.setAttribute(
        'aria-label',
        `${state.bedNames.join(', ')} in 3D. Die Ansicht „Plan“ lässt sich auch mit der Tastatur bedienen.`,
      );
    },
  };
}
