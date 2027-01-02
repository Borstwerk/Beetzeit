type Child = Node | string | null | undefined | false;

interface ElementOptions {
  readonly class?: string;
  readonly attributes?: Readonly<Record<string, string>>;
  readonly onClick?: () => void;
}

/** Erzeugt ein Element. Texte landen immer als Text im Dokument, nie als HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: ElementOptions = {},
  ...children: readonly Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (options.class) element.className = options.class;
  for (const [name, value] of Object.entries(options.attributes ?? {})) element.setAttribute(name, value);
  if (options.onClick) element.addEventListener('click', options.onClick);
  element.append(...children.filter((child) => child !== null && child !== undefined && child !== false));
  return element;
}

/** Wie `h`, für Zeichnungen. */
export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string>> = {},
  ...children: readonly SVGElement[]
): SVGElementTagNameMap[K] {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

/** Teile einer Ansicht hintereinander, ohne die gerade nicht gebrauchten. */
export function onlyShown(
  ...parts: readonly (HTMLElement | readonly HTMLElement[] | false | undefined)[]
): HTMLElement[] {
  return parts.flatMap((part) => part || []);
}

/** Setzt den Fokus nach dem Neuzeichnen wieder auf dasselbe Bedienelement. */
export function withFocusKey<T extends HTMLElement>(element: T, key: string): T {
  element.dataset.focusKey = key;
  return element;
}

export function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  return h('button', { class: className, attributes: { type: 'button' }, onClick }, label);
}

/** Farbfleck, z. B. für eine Pflanzenfamilie. */
export function swatch(color: string): HTMLElement {
  const element = h('span', { class: 'swatch', attributes: { 'aria-hidden': 'true' } });
  element.style.backgroundColor = color;
  return element;
}

/** Wartet, bis die letzte Änderung wirklich zu sehen ist, etwa vor langem Rechnen. */
export function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve));
  });
}

/** Nach dem Neuzeichnen landet der Fokus wieder am selben Bedienelement, sonst am Ganzen. */
export function restoreFocus(container: HTMLElement, previous: Element): void {
  const key = previous instanceof HTMLElement ? previous.dataset.focusKey : undefined;
  const same = [...container.querySelectorAll<HTMLElement>('[data-focus-key]')].find(
    (candidate) => candidate.dataset.focusKey === key && !candidate.matches(':disabled'),
  );
  (same ?? container).focus({ preventScroll: same !== undefined });
}
