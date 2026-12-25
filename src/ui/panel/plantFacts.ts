import type { Plant } from '../../domain/types';
import { h } from '../dom';
import { calendarText, spacingText } from '../wording';
import { sourceLink } from './sourceLink';

/** Anbauzeiten und Platzbedarf mit den Quellen, gegen die sie geprüft sind. */
export function factsSection(plant: Plant): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, 'Anbau'),
    ...calendarText(plant.calendar).map((line) => h('p', {}, line)),
    h('p', {}, spacingText(plant.spacing)),
    ...plantSources(plant),
  );
}

function plantSources({ sources }: Plant): HTMLElement[] {
  if (sources.length === 0) {
    return [h('p', { class: 'source' }, 'Richtwerte, noch an keiner Fachquelle geprüft.')];
  }
  return [
    h('p', { class: 'source' }, 'Geprüft, soweit dort genannt, an:'),
    h('ul', { class: 'source source-list' }, ...sources.map((id) => h('li', {}, sourceLink(id)))),
  ];
}
