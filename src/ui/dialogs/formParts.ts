import { toIsoDate } from '../../domain/calendar';
import type { GardenDay } from '../../domain/types';
import { button, h, nextPaint } from '../dom';

type Child = Parameters<typeof h>[2];

/** Knöpfe am unteren Ende eines Dialogs. */
export function dialogActions(...children: readonly Child[]): HTMLElement {
  return h('div', { class: 'dialog-actions' }, ...children);
}

/** Schließt den Dialog ohne Ergebnis. */
export function closeButton(label: 'Abbrechen' | 'Schließen', close: () => void): HTMLButtonElement {
  return button(label, 'plain-button', () => {
    close();
  });
}

export function submitButton(label: string): HTMLButtonElement {
  return h('button', { class: 'primary-button', attributes: { type: 'submit' } }, label);
}

/** Formular, das seine Eingaben an `onSubmit` gibt, statt die Seite neu zu laden. */
export function dialogForm(onSubmit: () => void, ...children: readonly Child[]): HTMLFormElement {
  const form = h('form', { class: 'form', attributes: { method: 'dialog' } }, ...children);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onSubmit();
  });
  return form;
}

/** Bedienelement mit Beschriftung darüber und auf Wunsch einem Hinweis darunter. */
export function field(label: string, control: HTMLElement, hint?: HTMLElement): HTMLLabelElement {
  return h('label', { class: 'field' }, label, control, hint);
}

/** Was die meisten nicht brauchen, steht zugeklappt darunter. */
export function moreFields(summary: string, ...children: readonly Child[]): HTMLElement {
  return h(
    'details',
    { class: 'more-fields' },
    h('summary', {}, summary),
    h('div', { class: 'form' }, ...children),
  );
}

/** Hier steht, warum es so nicht geht. Vorlesehilfen sagen es sofort an. */
export function problemLine(): HTMLElement {
  return h('p', { class: 'form-problem', attributes: { role: 'alert' } });
}

interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export function selectOf(options: readonly SelectOption[], chosen: string): HTMLSelectElement {
  const select = h('select', {}, ...options.map(optionElement));
  select.value = chosen;
  return select;
}

interface OptionGroup {
  readonly label: string;
  readonly options: readonly SelectOption[];
}

/** Auswahl mit Zwischenüberschriften. `first` steht darüber und gehört zu keiner Gruppe. */
export function groupedSelectOf(
  first: SelectOption,
  groups: readonly OptionGroup[],
  chosen: string,
): HTMLSelectElement {
  const select = h(
    'select',
    {},
    optionElement(first),
    ...groups.map(({ label, options }) =>
      h('optgroup', { attributes: { label } }, ...options.map(optionElement)),
    ),
  );
  select.value = chosen;
  return select;
}

export function optionElement({ value, label }: SelectOption): HTMLOptionElement {
  return h('option', { attributes: { value } }, label);
}

export function dateInput(day: GardenDay | undefined): HTMLInputElement {
  // Die Grenzen halten halb getippte Jahreszahlen wie 0002 heraus.
  return h('input', {
    attributes: {
      type: 'date',
      value: day === undefined ? '' : toIsoDate(day),
      min: '1990-01-01',
      max: '2199-12-31',
    },
  });
}

export function checkbox(isChecked: boolean): HTMLInputElement {
  const input = h('input', { attributes: { type: 'checkbox' } });
  input.checked = isChecked;
  return input;
}

/** Gruppe von Kästchen oder Punkten zum Ankreuzen. */
export function choices(
  legend: string,
  members: readonly { readonly label: string; readonly input: HTMLInputElement }[],
): HTMLElement {
  return h(
    'fieldset',
    { class: 'choices' },
    h('legend', {}, legend),
    ...members.map(({ label, input }) => h('label', {}, input, label)),
  );
}

interface Steps {
  readonly element: HTMLElement;
  readonly show: (elements: readonly HTMLElement[]) => void;
}

/** Platz für Fragen, die nacheinander im selben Fenster kommen. */
export function createSteps(): Steps {
  const element = h('div', { class: 'plan-step', attributes: { tabindex: '-1' } });
  return {
    element,
    show: (elements) => {
      element.replaceChildren(...elements);
      element.focus({ preventScroll: true });
      element.closest('dialog')?.scrollTo(0, 0);
    },
  };
}

/** Große Beete brauchen auf langsamen Rechnern einige Sekunden, und so lange steht die Seite still. */
export async function planPatiently(submit: HTMLButtonElement, plan: () => void): Promise<void> {
  submit.disabled = true;
  submit.textContent = 'Beetzeit plant …';
  await nextPaint();
  if (submit.isConnected) plan();
}
