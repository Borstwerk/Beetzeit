import { FAMILIES } from '../../domain/catalog';
import type { Plant } from '../../domain/types';
import { h } from '../dom';
import { optionElement } from './formParts';

/** Pflanzen zur Auswahl, nach Familien geordnet. Eine muss gewählt werden. */
export function plantSelect(choice: readonly Plant[], chosen: string | undefined): HTMLSelectElement {
  const byName = choice.toSorted((a, b) => a.name.localeCompare(b.name, 'de'));
  const groups = Object.entries(FAMILIES)
    .map(([id, { name }]) => ({ name, plants: byName.filter(({ family }) => family === id) }))
    .filter(({ plants }) => plants.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const select = h(
    'select',
    {},
    optionElement({ value: '', label: 'Bitte wählen' }),
    ...groups.map(({ name, plants }) =>
      h(
        'optgroup',
        { attributes: { label: name } },
        ...plants.map((plant) => optionElement({ value: plant.id, label: plant.name })),
      ),
    ),
  );
  select.required = true;
  select.value = chosen ?? '';
  return select;
}
