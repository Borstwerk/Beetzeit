import { soilNeedOf } from '../../domain/catalog/soilNeeds';
import type { Plant } from '../../domain/types';
import { h } from '../dom';
import { sourceLink, sourceList } from '../sources';
import { EVIDENCE_LABEL, calendarText, soilNeedText, spacingText } from '../wording';

/** Anbauzeiten und Platzbedarf mit den Quellen, gegen die sie geprüft sind. */
export function factsSection(plant: Plant): HTMLElement {
  const { sources } = soilNeedOf(plant.id);
  return h(
    'section',
    {},
    h('h2', {}, 'Anbau'),
    ...calendarText(plant.calendar).map((line) => h('p', {}, line)),
    h('p', {}, spacingText(plant.spacing)),
    ...sourceList(plant.sources, 'Ungefähre Werte, noch an keiner Fachquelle geprüft.'),
    h('p', { class: 'spaced' }, soilNeedText(plant)),
    h(
      'p',
      { class: 'source' },
      h('span', { class: 'tag' }, EVIDENCE_LABEL[sources.length > 0 ? 'proven' : 'experience']),
      ...sources.flatMap((id, i) => [i > 0 ? ' · ' : '', sourceLink(id)]),
    ),
  );
}
