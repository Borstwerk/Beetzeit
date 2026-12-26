import { familyOf } from '../../domain/catalog';
import type { Plant, PlantCategory } from '../../domain/types';
import { h, swatch } from '../dom';
import { checkbox } from './formParts';

/** Pflanze zum Antippen. */
export interface Chip {
  readonly plant: Plant;
  readonly input: HTMLInputElement;
  readonly element: HTMLElement;
  /** Steht gerade zur Wahl. */
  isOffered: boolean;
}

const POPULAR = [
  'tomate',
  'gurke',
  'zucchini',
  'kopfsalat',
  'moehre',
  'radieschen',
  'buschbohne',
  'kartoffel',
  'zwiebel',
  'erdbeere',
  'basilikum',
  'petersilie',
];
const CATEGORY_TITLE: Readonly<Record<PlantCategory, string>> = {
  vegetable: 'Gemüse',
  fruit: 'Obst',
  herb: 'Kräuter',
  companion: 'Blumen und Pflanzen für den Boden',
};

export function plantChip(plant: Plant, isChosen: boolean): Chip {
  const input = checkbox(isChosen);
  const element = h('label', { class: 'chip' }, input, swatch(familyOf(plant).color), plant.name);
  return { plant, input, element, isOffered: true };
}

/** Blendet aus, was nicht zum Gesuchten passt oder gerade nicht zur Wahl steht. */
export function chipSearch(
  chips: readonly Chip[],
  groups: readonly HTMLElement[],
): { readonly element: HTMLElement; readonly refresh: () => void } {
  const element = h('input', {
    class: 'search',
    attributes: { type: 'search', placeholder: 'Pflanze suchen', 'aria-label': 'Pflanze suchen' },
  });
  const refresh = (): void => {
    const wanted = element.value.trim().toLocaleLowerCase('de');
    for (const chip of chips) {
      chip.element.hidden = !chip.isOffered || !chip.plant.name.toLocaleLowerCase('de').includes(wanted);
    }
    for (const group of groups) group.hidden = !group.querySelector('.chip:not([hidden])');
  };
  element.addEventListener('input', refresh);
  return { element, refresh };
}

/** Eigenes und Beliebtes zuerst, danach alles andere nach Art und Alphabet. */
export function chipGroups(chips: readonly Chip[]): HTMLElement[] {
  const popular = POPULAR.flatMap((id) => chips.filter(({ plant }) => plant.id === id));
  const own = chips.filter(({ plant }) => plant.basedOn !== undefined);
  const others = chips
    .filter((chip) => !popular.includes(chip) && !own.includes(chip))
    .sort((a, b) => a.plant.name.localeCompare(b.plant.name, 'de'));
  const categories = Object.entries(CATEGORY_TITLE).map(
    ([category, title]) => [title, others.filter(({ plant }) => plant.category === category)] as const,
  );
  return [['Von dir angelegt', own] as const, ['Beliebt', popular] as const, ...categories]
    .filter(([, members]) => members.length > 0)
    .map(([title, members]) =>
      h(
        'fieldset',
        { class: 'chip-group' },
        h('legend', {}, title),
        ...members.map(({ element }) => element),
      ),
    );
}
