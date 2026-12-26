import type { BedGroup } from '../../domain/bedGroup';
import { familyOf, plantById } from '../../domain/catalog';
import { soilIssues } from '../../domain/rotation';
import { groundProblem } from '../../domain/soilDepth';
import type { Planting } from '../../domain/types';
import { button, h, swatch } from '../dom';
import { placeText, plantingLabel, whereText } from '../wording';
import type { PanelActions } from './panel';

/** Was an diesem Tag wächst, zum Antippen. */
export function presentSection(
  actions: PanelActions,
  group: BedGroup,
  present: readonly Planting[],
  title: string,
): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, title),
    present.length > 0 &&
      h(
        'ul',
        { class: 'plant-list' },
        ...present.map((planting) => h('li', {}, plantButton(actions, group, planting))),
      ),
    present.length === 0 &&
      h(
        'p',
        {},
        group.plantings.length ? 'An diesem Tag nichts. ' : 'Noch nichts. ',
        `Tippe ${whereText(group)} auf eine freie Stelle, um etwas zu pflanzen.`,
      ),
  );
}

function plantButton(actions: PanelActions, group: BedGroup, planting: Planting): HTMLElement {
  const home = group.members.find(({ bed }) => bed.id === planting.bedId);
  const hasIssue =
    home !== undefined &&
    (soilIssues(home.bed, planting, home.allPlantings).length > 0 ||
      groundProblem(home.bed, plantById(planting.plantId), planting.area) !== undefined);
  const place = placeText([planting.bedId], group);
  const element = button('', 'plant-button', () => {
    actions.onSelect(planting.id);
  });
  element.append(
    swatch(familyOf(plantById(planting.plantId)).color),
    plantingLabel(planting, home?.plantings ?? []),
    ...(place ? [h('span', { class: 'quiet' }, place)] : []),
    ...(hasIssue ? [h('span', { class: 'tag tag-bad' }, 'Boden prüfen')] : []),
  );
  return element;
}
