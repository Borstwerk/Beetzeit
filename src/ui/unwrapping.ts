import type { Gift } from '../domain/gift';
import { button, h } from './dom';

type GiftCard = Pick<Gift, 'to' | 'from' | 'words'>;

/**
 * Das Erste, was Beschenkte sehen: eine Samentüte mit ihrem Namen. Gibt zurück, ob ausgepackt wurde. Mit Escape bleibt
 * das Geschenk fürs nächste Mal verpackt.
 */
export function openGiftCard({ to, from, words }: GiftCard): Promise<boolean> {
  return new Promise((resolve) => {
    let isUnwrapped = false;
    const heading = h('h2', { attributes: { id: 'gift-title' } }, to ? `Für ${to}` : 'Für dich');
    const unwrap = button('Auspacken', 'primary-button', () => {
      isUnwrapped = true;
      dialog.close();
    });
    const packet = h(
      'div',
      { class: 'packet' },
      h('p', { class: 'packet-kicker' }, 'Ein Garten zum Weiterwachsen'),
      heading,
      words && h('p', { class: 'packet-words' }, words),
      from && h('p', { class: 'packet-from' }, `Von ${from}`),
      unwrap,
    );
    const dialog = h('dialog', { class: 'gift-card', attributes: { 'aria-labelledby': heading.id } }, packet);
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(isUnwrapped);
    });
    document.body.append(dialog);
    dialog.showModal();
    dialog.scrollTop = 0;
  });
}
