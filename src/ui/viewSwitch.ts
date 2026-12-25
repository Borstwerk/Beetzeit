import { button, h } from './dom';

/** Beet und Boden in 3D oder der einfache Plan von oben. */
export type View = 'garden' | 'soil' | 'plan';

const VIEWS: readonly { id: View; label: string }[] = [
  { id: 'garden', label: 'Beet' },
  { id: 'soil', label: 'Boden' },
  { id: 'plan', label: 'Plan' },
];

export interface ViewSwitch {
  readonly element: HTMLElement;
  update(view: View, is3DAvailable: boolean): void;
}

export function createViewSwitch(onChange: (view: View) => void): ViewSwitch {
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
      ...buttons.map(({ element }) => element),
    ),
    update(view, is3DAvailable) {
      for (const { id, element } of buttons) {
        element.setAttribute('aria-pressed', String(id === view));
        element.disabled = id !== 'plan' && !is3DAvailable;
      }
    },
  };
}
