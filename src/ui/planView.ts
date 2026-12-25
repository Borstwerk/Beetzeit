import { familyOf, plantById } from '../domain/catalog';
import { growthAt } from '../domain/growth';
import type { Bed, DayOfYear, Planting } from '../domain/types';
import { button, h } from './dom';
import { plantingLabel } from './wording';

export interface PlanView {
  readonly element: HTMLElement;
  update(day: DayOfYear, selectedId: string | undefined): void;
}

/** Das Beet von oben als einfacher Plan. Funktioniert auch ohne 3D und mit der Tastatur. */
export function createPlanView(
  bed: Bed,
  plantings: readonly Planting[],
  onSelect: (id: string) => void,
): PlanView {
  const tiles = plantings.map((planting) => {
    const tile = button(plantingLabel(planting, plantings), 'plan-tile', () => {
      onSelect(planting.id);
    });
    const { x, y, w, h: height } = planting.area;
    tile.style.gridArea = `${y + 1} / ${x + 1} / span ${height} / span ${w}`;
    tile.style.setProperty('--family', familyOf(plantById(planting.plantId)).color);
    return { planting, tile };
  });
  const grid = h(
    'div',
    {
      class: 'plan-grid',
      attributes: { role: 'group', 'aria-label': `${bed.name}, von oben. Norden ist oben.` },
    },
    ...tiles.map(({ tile }) => tile),
  );
  grid.style.setProperty('--cols', String(bed.cols));
  grid.style.setProperty('--rows', String(bed.rows));

  return {
    element: h('div', { class: 'plan' }, grid),
    update(day, selectedId) {
      for (const { planting, tile } of tiles) {
        tile.hidden = growthAt(plantById(planting.plantId), planting, day) === undefined;
        tile.setAttribute('aria-pressed', String(planting.id === selectedId));
      }
    },
  };
}
