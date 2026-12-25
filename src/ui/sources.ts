import { sourceById } from '../domain/catalog';
import { h } from './dom';

/** Titel einer Quelle, verlinkt, wenn sie im Netz steht. */
export function sourceLink(sourceId: string): HTMLElement | string {
  const { title, url } = sourceById(sourceId);
  return url ? h('a', { attributes: { href: url, target: '_blank', rel: 'noopener' } }, title) : title;
}

/** Alle Quellen als Liste oder der Hinweis, dass es keine gibt. */
export function sourceList(sourceIds: readonly string[], withoutSources: string): HTMLElement[] {
  if (sourceIds.length === 0) return [h('p', { class: 'source' }, withoutSources)];
  return [
    h('p', { class: 'source' }, 'Geprüft, soweit dort genannt, an:'),
    h('ul', { class: 'source source-list' }, ...sourceIds.map((id) => h('li', {}, sourceLink(id)))),
  ];
}
