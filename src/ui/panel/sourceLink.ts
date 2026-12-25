import { sourceById } from '../../domain/catalog';
import { h } from '../dom';

/** Titel einer Quelle, verlinkt, wenn sie im Netz steht. */
export function sourceLink(sourceId: string): HTMLElement | string {
  const { title, url } = sourceById(sourceId);
  return url ? h('a', { attributes: { href: url, target: '_blank', rel: 'noopener' } }, title) : title;
}
