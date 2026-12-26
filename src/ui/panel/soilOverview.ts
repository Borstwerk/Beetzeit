import { familyOf, plantById } from '../../domain/catalog';
import type { Planting } from '../../domain/types';
import { h, swatch } from '../dom';
import { FRESH_SOIL_IN_POTS, whereText } from '../wording';
import type { PanelActions, PanelState } from './panel';
import { presentSection } from './presentSection';

/** Erklärt die Bodenschichten und die Farben darin. */
export function soilOverview(
  actions: PanelActions,
  { group, bedYear }: PanelState,
  present: readonly Planting[],
): HTMLElement[] {
  const { bed, soilLayers, year } = bedYear;
  if (bed.kind === 'pot') {
    return [
      h('section', {}, h('h2', {}, 'Im Topf ist die Erde jedes Jahr neu'), h('p', {}, FRESH_SOIL_IN_POTS)),
      presentSection(actions, group, present, `Gerade ${whereText(group)}`),
    ];
  }
  if (soilLayers.length === 0) {
    return [
      h(
        'section',
        {},
        h('h2', {}, 'Der Boden kennt noch keine Vorjahre'),
        h(
          'p',
          {},
          `Geh oben auf ${year - 1} zurück und trage ein, was damals in diesem Beet stand. ` +
            'Danach siehst du hier, welche Plätze eine Pause brauchen.',
        ),
      ),
    ];
  }
  const families = new Map(
    soilLayers
      .flatMap((layer) => layer.plantings)
      .map(({ plantId }) => {
        const family = familyOf(plantById(plantId));
        return [family.name, family] as const;
      }),
  );
  return [
    h(
      'section',
      {},
      h('h2', {}, 'Was der Boden noch weiß'),
      h(
        'p',
        {},
        'Jede Schicht ist ein Jahr. Pflanzen einer Familie teilen Krankheiten, die im Boden überdauern. ' +
          'Wähle eine Pflanze und sieh nach, ob ihr Platz frei ist.',
      ),
    ),
    presentSection(actions, group, present, 'Pflanze wählen'),
    h(
      'section',
      {},
      h('h2', {}, 'Farben der Familien'),
      h(
        'ul',
        { class: 'legend' },
        ...[...families.values()].map((family) => h('li', {}, swatch(family.color), family.name)),
      ),
    ),
  ];
}
