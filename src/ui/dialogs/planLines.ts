import { formatDay } from '../../domain/calendar';
import { familyOf, plantById } from '../../domain/catalog';
import { plantCount } from '../../domain/garden';
import type { Planting } from '../../domain/types';
import { h, swatch } from '../dom';

/** Pflanzungen je Pflanze, in der Reihenfolge des ersten Auftretens und nach Datum sortiert. */
export function byPlant(plantings: readonly Planting[]): Planting[][] {
  const byDate = [...plantings].sort((a, b) => a.from - b.from);
  const ids = new Set(plantings.map(({ plantId }) => plantId));
  return [...ids].map((id) => byDate.filter(({ plantId }) => plantId === id));
}

export function plantLine(plantings: readonly Planting[], extra = ''): HTMLElement {
  const plant = plantById(plantings[0]?.plantId ?? '');
  const count = plantings.reduce((sum, { area }) => sum + plantCount(plant, area), 0);
  const days = [...new Set(plantings.map(({ from }) => formatDay(from)))];
  const when =
    days.length > 3
      ? `${days.length}-mal nacheinander ab ${days[0] ?? ''} ins Beet`
      : `am ${listText(days)} ins Beet`;
  return h(
    'li',
    {},
    swatch(familyOf(plant).color),
    h(
      'span',
      {},
      h('strong', {}, plant.name),
      h('span', { class: 'quiet' }, `${countOf(count)}, ${when}${extra}`),
    ),
  );
}

export function countOf(count: number): string {
  return count === 1 ? '1 Pflanze' : `${count} Pflanzen`;
}

export function listText(items: readonly string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} und ${items.at(-1) ?? ''}` : items.join('');
}
