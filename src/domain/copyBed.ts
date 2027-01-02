import { yearOf } from './calendar';
import { withNickname } from './plantFriend';
import { withPastDone } from './progress';
import type { Region } from './region';
import type { Bed, Garden, GardenDay, Planting } from './types';

interface CopyRequest {
  readonly garden: Garden;
  readonly bed: Bed;
  /** Das neue Beet, gleich groß wie das alte. */
  readonly copy: Bed;
  readonly today: GardenDay;
  readonly region: Region;
  readonly createId: () => string;
}

/**
 * Stellt ein Beet samt Bepflanzung noch einmal in den Garten. Frühere Jahre bleiben weg: In der Erde des neuen
 * Beets ist das alles nie gewachsen.
 */
export function withCopiedBed({ garden, bed, copy, today, region, createId }: CopyRequest): Garden {
  const copied = garden.plantings
    .filter(({ bedId, to }) => bedId === bed.id && yearOf(to) >= yearOf(today))
    .map((planting): Planting => {
      const moved = { ...planting, id: createId(), bedId: copy.id, done: [] };
      // Karl gibt es nur einmal.
      return withPastDone(withNickname(moved, ''), today, region);
    });
  return { ...garden, beds: [...garden.beds, copy], plantings: [...garden.plantings, ...copied] };
}
