import { button, h } from '../dom';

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
