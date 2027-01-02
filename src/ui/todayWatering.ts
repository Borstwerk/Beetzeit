import type { Bed, Garden, GardenDay } from '../domain/types';
import { wateringPlan } from '../domain/watering';
import { button, h, withFocusKey } from './dom';
import type { PanelActions } from './panel/panel';
import { wateringAdvice } from './wateringText';
import { rainText } from './weatherText';

type Ground = 'bed' | 'greenhouse' | 'pot';

const GROUND_LABEL: Readonly<Record<Ground, string>> = {
  bed: 'Im Beet',
  greenhouse: 'Im Gewächshaus',
  pot: 'In Töpfen',
};

/** Ob heute Wasser nötig ist. Fehlt, wenn gerade nichts wächst. */
export function wateringSection(
  garden: Garden,
  today: GardenDay,
  rain: number | undefined,
  { onExplainWatering }: Pick<PanelActions, 'onExplainWatering'>,
): HTMLElement | undefined {
  const plans = garden.beds
    .map((bed) => ({ bed, ground: groundOf(bed), plan: wateringPlan(bed, garden.plantings, today) }))
    .filter(({ plan }) => plan.isPlanted);
  const [first] = plans;
  if (!first) return undefined;
  const { season } = first.plan;
  const grounds = [...new Map(plans.map(({ ground, bed }) => [ground, bed]))];
  const advice = grounds.map(([ground, bed]) => {
    const text = ground === 'bed' && rain !== undefined ? rainText(rain) : wateringAdvice(season, bed);
    return h('p', {}, grounds.length > 1 && h('strong', {}, `${GROUND_LABEL[ground]}: `), text);
  });
  // Für Töpfe gibt es keine Menge, da zählt nur, bis unten etwas herausläuft.
  const measured = season === 'winter' ? [] : plans.filter(({ ground }) => ground !== 'pot');
  return h(
    'section',
    {},
    h('h3', {}, 'Muss ich gießen?'),
    ...advice,
    measured.length > 0 &&
      h(
        'div',
        { class: 'button-row' },
        ...measured.map(({ bed }) =>
          withFocusKey(
            button(measured.length > 1 ? `Wie viel? ${bed.name}` : 'Wie viel Wasser?', 'plain-button', () => {
              onExplainWatering(bed);
            }),
            `today-water-${bed.id}`,
          ),
        ),
      ),
  );
}

function groundOf({ kind, cover }: Bed): Ground {
  if (kind === 'pot') return 'pot';
  return cover === 'greenhouse' ? 'greenhouse' : 'bed';
}
