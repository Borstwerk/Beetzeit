import { yearOf } from '../../domain/calendar';
import { familyOf, varietyById } from '../../domain/catalog';
import { isLocal } from '../../domain/region';
import {
  suggestPlants,
  type PickedPlace,
  type Suggestion,
  type SuggestionRating,
} from '../../domain/suggestions';
import { button, h, swatch } from '../dom';
import { countText, periodText, sizeText } from '../wording';
import type { PanelActions } from './panel';

const GROUPS: readonly { rating: SuggestionRating; title: string; isOpen: boolean }[] = [
  { rating: 'good', title: 'Passt gut zu den Nachbarn', isOpen: true },
  { rating: 'possible', title: 'Geht hier', isOpen: true },
  { rating: 'unfavourable', title: 'Eher ungünstig', isOpen: false },
  { rating: 'impossible', title: 'Geht hier nicht', isOpen: false },
];

const NOTHING_FITS =
  'An diesem Tag passt hier nichts mehr: Die freie Zeit ist zu kurz oder die Pflanzzeit vorbei. ' +
  'Zieh den Regler auf einen anderen Tag oder wähle eine andere Stelle.';

export interface PlantPicker {
  render(place: PickedPlace): HTMLElement[];
}

/** Liste aller Pflanzen für eine freie Stelle, nach Eignung sortiert und durchsuchbar. */
export function createPlantPicker(actions: PanelActions): PlantPicker {
  // Bleibt stehen, wenn die Liste für einen anderen Tag neu berechnet wird.
  let query = '';

  return {
    render(place) {
      const { area, day, region } = place;
      const timing = isLocal(region) ? ` · Termine für ${region.name}` : '';
      const suggestions = suggestPlants(place);
      const results = h('div', { class: 'picker-results' });
      const showResults = (): void => {
        results.replaceChildren(...resultGroups(actions, suggestions, query, yearOf(day)));
      };
      const search = h('input', {
        class: 'search',
        attributes: { type: 'search', placeholder: 'Pflanze suchen', 'aria-label': 'Pflanze suchen' },
      });
      search.value = query;
      const create = (): void => {
        actions.onCreatePlant(query.trim(), (name) => {
          query = name;
        });
      };
      search.addEventListener('input', () => {
        query = search.value;
        showResults();
      });
      showResults();
      return [
        h(
          'header',
          { class: 'plant-header' },
          button('Abbrechen', 'plain-button', actions.onCancelPick),
          h('h2', {}, 'Was soll hier wachsen?'),
          h('p', { class: 'quiet' }, `Gewählte Stelle: ${sizeText(area)}${timing}`),
        ),
        h(
          'div',
          {},
          search,
          results,
          h(
            'div',
            { class: 'missing-plant' },
            h('p', { class: 'quiet' }, 'Deine Pflanze oder Sorte ist nicht dabei?'),
            button('Eigene Pflanze anlegen', 'plain-button', create),
          ),
        ),
      ];
    },
  };
}

function resultGroups(
  actions: PanelActions,
  suggestions: readonly Suggestion[],
  query: string,
  year: number,
): HTMLElement[] {
  const wanted = query.trim().toLocaleLowerCase('de');
  // Sorten zeigen sich erst beim Suchen, sonst wäre die Liste doppelt so lang.
  const matches = suggestions.filter(({ plant }) =>
    wanted === '' ? !varietyById(plant.id) : plant.name.toLocaleLowerCase('de').includes(wanted),
  );
  if (matches.length === 0) return [h('p', { class: 'quiet' }, `Keine Pflanze mit „${query.trim()}“.`)];

  const groups = GROUPS.flatMap(({ rating, title, isOpen }) => {
    const members = matches.filter((suggestion) => suggestion.rating === rating);
    if (members.length === 0) return [];
    const group = h(
      'details',
      { class: `picker-group picker-${rating}` },
      h('summary', {}, title, h('span', { class: 'quiet' }, String(members.length))),
      h('ul', {}, ...members.map((suggestion) => h('li', {}, suggestionButton(actions, suggestion, year)))),
    );
    // Wer sucht, will den Treffer sehen, auch wenn er ungünstig ist.
    group.open = isOpen || wanted !== '';
    return [group];
  });
  const isAnyPossible = suggestions.some(({ planting }) => planting);
  return isAnyPossible ? groups : [h('p', {}, NOTHING_FITS), ...groups];
}

function suggestionButton(actions: PanelActions, suggestion: Suggestion, year: number): HTMLElement {
  const { plant, planting, reason } = suggestion;
  const element = button('', 'suggestion', () => {
    if (planting) actions.onPlant(planting);
  });
  element.disabled = !planting;
  element.append(
    swatch(familyOf(plant).color),
    h(
      'span',
      { class: 'suggestion-text' },
      h('strong', {}, plant.name),
      planting && h('span', {}, `${periodText(planting, year)} · ${countText(planting)}`),
      h('span', { class: 'quiet' }, reason),
    ),
  );
  return element;
}
