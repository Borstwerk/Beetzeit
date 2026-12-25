import type { Plant } from '../../domain/types';
import { h } from '../dom';
import { sourceList } from '../sources';
import { calendarText, spacingText } from '../wording';

/** Anbauzeiten und Platzbedarf mit den Quellen, gegen die sie geprüft sind. */
export function factsSection(plant: Plant): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, 'Anbau'),
    ...calendarText(plant.calendar).map((line) => h('p', {}, line)),
    h('p', {}, spacingText(plant.spacing)),
    ...sourceList(plant.sources, 'Ungefähre Werte, noch an keiner Fachquelle geprüft.'),
  );
}
