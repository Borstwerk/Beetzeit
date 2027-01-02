import { button, h, withFocusKey } from './dom';

/** Ganzer Garten, Beet und Boden in 3D oder der einfache Plan von oben. */
export type View = 'site' | 'garden' | 'soil' | 'plan';

const VIEWS: readonly { id: View; label: string }[] = [
  { id: 'site', label: 'Garten' },
  { id: 'garden', label: 'Beet' },
  { id: 'soil', label: 'Boden' },
  { id: 'plan', label: 'Plan' },
];

interface ViewSwitch {
  readonly element: HTMLElement;
  /** `gardenLabel` nennt, was in 3D zu sehen ist: ein Beet, ein Topf oder mehrere. */
  update(view: View, is3DAvailable: boolean, gardenLabel: string): void;
}

export function createViewSwitch(onChange: (view: View) => void, onOpenToday: () => void): ViewSwitch {
  const buttons = VIEWS.map(({ id, label }) => ({
    id,
    element: button(label, 'view-button', () => {
      onChange(id);
    }),
  }));
  return {
    element: h(
      'div',
      { class: 'view-switch', attributes: { role: 'group', 'aria-label': 'Ansicht' } },
      withFocusKey(button('Heute', 'view-button', onOpenToday), 'today'),
      ...buttons.map(({ element }) => element),
    ),
    update(view, is3DAvailable, gardenLabel) {
      for (const { id, element } of buttons) {
        if (id === 'garden') element.textContent = gardenLabel;
        element.setAttribute('aria-pressed', String(id === view));
        element.disabled = id !== 'plan' && !is3DAvailable;
      }
    },
  };
}
