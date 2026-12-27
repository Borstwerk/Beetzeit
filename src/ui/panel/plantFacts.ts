import { kindOf, plantById, varietyById } from '../../domain/catalog';
import { nutrientSourcesOf } from '../../domain/catalog/nutrientSources';
import { soilNeedOf } from '../../domain/catalog/soilNeeds';
import type { Plant } from '../../domain/types';
import { h } from '../dom';
import { sourceLink, sourceList } from '../sources';
import { EVIDENCE_LABEL, HUNGER_TEXT, calendarText, soilNeedText, spacingText } from '../wording';

/** Anbauzeiten und Platzbedarf mit den Quellen, gegen die sie geprüft sind. */
export function factsSection(plant: Plant): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, 'Anbau'),
    plant.basedOn !== undefined &&
      !varietyById(plant.id) &&
      h(
        'p',
        { class: 'quiet' },
        `Von dir angelegt. Was du nicht selbst eingetragen hast, gilt wie bei ${plantById(plant.basedOn).name}. ` +
          'Ändern kannst du sie unter „Mein Garten“.',
      ),
    ...calendarText(plant.calendar).map((line) => h('p', {}, line)),
    h('p', {}, spacingText(plant.spacing)),
    ...sourceList(plant.sources, 'Ungefähre Werte, noch an keiner Fachquelle geprüft.'),
    h('p', { class: 'spaced' }, soilNeedText(plant)),
    evidenceLine(soilNeedOf(kindOf(plant)).sources),
    h('p', { class: 'spaced' }, HUNGER_TEXT[plant.demand]),
    evidenceLine(nutrientSourcesOf(kindOf(plant))),
  );
}

function evidenceLine(sources: readonly string[]): HTMLElement {
  return h(
    'p',
    { class: 'source' },
    h('span', { class: 'tag' }, EVIDENCE_LABEL[sources.length > 0 ? 'proven' : 'experience']),
    ...sources.flatMap((id, i) => [i > 0 ? ' · ' : '', sourceLink(id)]),
  );
}
