import type { GardenNote } from '../domain/types';
import { h } from './dom';

/** Der Text und von wem er stammt. */
export function noteElement({ text, by }: GardenNote): HTMLElement {
  return h(
    'p',
    { class: 'journal-text' },
    text,
    by !== undefined && h('span', { class: 'note-author' }, `Von ${by}`),
  );
}
