import { SITE_LIMITS, THING_KINDS } from '../../domain/site';
import type { Bed, SiteThing } from '../../domain/types';
import { button, h } from '../dom';
import { THING_LABEL, sunText } from '../wording';
import { cellsIn, metres, metresInput } from './metresInput';

export interface ThingActions {
  /** Gibt zurück, ob die neue Größe möglich war. */
  readonly onResize: (size: Partial<Pick<SiteThing['area'], 'w' | 'h'>>) => boolean;
  readonly onChangeHeight: (heightM: number) => void;
  readonly onTurn: () => void;
  readonly onRemove: () => void;
}

export function nothingSelected(): HTMLElement[] {
  return [
    h('p', { class: 'quiet' }, 'Tippe etwas an, um es zu ändern, oder zieh es an einen anderen Platz.'),
  ];
}

export function bedDetails(bed: Bed, sunHours: number): HTMLElement[] {
  return [
    h('h3', {}, bed.name),
    h('p', {}, sunText(Math.round(sunHours))),
    h('p', { class: 'quiet' }, 'Größe und Form änderst du unter „Mein Garten“.'),
  ];
}

/** Größe und Höhe von Haus, Baum oder Weg. */
export function thingDetails(thing: SiteThing, actions: ThingActions): HTMLElement[] {
  return [
    h('h3', {}, THING_LABEL[thing.kind]),
    h(
      'div',
      { class: 'field-row' },
      sideField('Breite in m (West–Ost)', thing, 'w', actions),
      sideField('Länge in m (Nord–Süd)', thing, 'h', actions),
    ),
    ...heightField(thing, actions),
    h(
      'div',
      { class: 'button-row' },
      thing.kind !== 'tree' && button('Drehen', 'plain-button', actions.onTurn),
      button('Entfernen', 'plain-button danger', actions.onRemove),
    ),
  ];
}

function sideField(
  label: string,
  { area }: SiteThing,
  side: 'w' | 'h',
  { onResize }: ThingActions,
): HTMLElement {
  const input = metresInput(area[side], 1, SITE_LIMITS.max);
  let accepted = area[side];
  input.addEventListener('change', () => {
    const wanted = cellsIn(input);
    if (wanted !== undefined && onResize({ [side]: wanted })) accepted = wanted;
    else input.value = metres(accepted);
  });
  return h('label', { class: 'field' }, label, input);
}

function heightField({ kind, heightM }: SiteThing, { onChangeHeight }: ThingActions): HTMLElement[] {
  const heights = [...THING_KINDS[kind].heights].sort((a, b) => a - b);
  if (heights.length === 0) return [];
  const options = heights.map((height) =>
    h('option', { attributes: { value: String(height) } }, `etwa ${height.toLocaleString('de-DE')} m`),
  );
  const choice = h('select', {}, ...options);
  choice.value = String(heightM);
  choice.addEventListener('change', () => {
    onChangeHeight(Number(choice.value));
  });
  return [h('label', { class: 'field' }, 'Höhe', choice)];
}
