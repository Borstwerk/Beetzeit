import { removePlanting, replacePlanting } from './garden';
import { withNewDates } from './progress';
import type { Garden, GardenDay, Planting } from './types';

/**
 * Nimmt eine eingegangene Pflanzung ab heute aus dem Beet. Was schon wuchs, bleibt im Plan stehen, denn der Boden
 * braucht danach trotzdem eine Pause. Erst heute Gesetztes hat dort noch nichts hinterlassen.
 */
export function withLoss(garden: Garden, planting: Planting, today: GardenDay): Garden {
  if (planting.from >= today) return removePlanting(garden, planting.id);
  return replacePlanting(garden, withNewDates(planting, { ...planting, to: today - 1 }, today));
}
