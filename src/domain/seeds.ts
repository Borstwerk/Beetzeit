import { kindOf, plantById } from './catalog';
import { handlingOf } from './catalog/handling';
import { SEED_LIFE } from './catalog/seedLife';
import { plantsAndVarietiesFor } from './ownPlants';
import type { Garden, Plant, SeedLife, SeedPacket } from './types';

/** `test`: Ein Teil geht wohl noch auf. Vor dem Säen ausprobieren. */
export type SeedState = 'good' | 'test' | 'old';

/** Wird im Haus vorgezogen, aber aus einer Knolle. */
const GROWS_FROM_TUBER = 'suesskartoffel';
/** Ohne Angabe zur Pflanze: Was älter als ein Jahr ist, lieber ausprobieren. */
const KEEPS_AT_LEAST = 1;

export function seedPacketsOf({ seeds }: Garden): readonly SeedPacket[] {
  return seeds ?? [];
}

/** Legt eine Tüte dazu oder ersetzt die mit derselben Kennung. */
export function withSeedPacket(garden: Garden, packet: SeedPacket): Garden {
  const packets = seedPacketsOf(garden);
  const isKnown = packets.some(({ id }) => id === packet.id);
  return {
    ...garden,
    seeds: isKnown ? packets.map((other) => (other.id === packet.id ? packet : other)) : [...packets, packet],
  };
}

export function withoutSeedPacket(garden: Garden, packetId: string): Garden {
  return { ...garden, seeds: seedPacketsOf(garden).filter(({ id }) => id !== packetId) };
}

/** Lässt sich diese Pflanze selbst aus Samen ziehen, im Beet oder im Haus? */
export function growsFromSeed(plant: Plant): boolean {
  const kind = kindOf(plant);
  if (kind === GROWS_FROM_TUBER) return false;
  return handlingOf(kind).start.kind === 'seed' || plant.calendar.indoors !== undefined;
}

/** Alles, wovon es Samen gibt, Eigenes zuerst. */
export function seedPlantsFor(garden: Garden): Plant[] {
  return plantsAndVarietiesFor(garden).filter(growsFromSeed);
}

export function seedLifeOf(plantId: string): SeedLife | undefined {
  return SEED_LIFE.get(kindOf(plantById(plantId)));
}

export function seedState({ plantId, year }: SeedPacket, currentYear: number): SeedState {
  const age = currentYear - year;
  const life = seedLifeOf(plantId);
  if (!life) return age <= KEEPS_AT_LEAST ? 'good' : 'test';
  const [safe, longest] = life.years;
  if (age <= safe) return 'good';
  return age <= longest ? 'test' : 'old';
}

/** Was der Vorrat zu einem Bedarf beiträgt. */
export interface SeedSupply {
  /** Für so viele Pflanzen reichen die Samen, höchstens bis zum Bedarf. */
  readonly covered: number;
  readonly needsTest: boolean;
}

/**
 * Nimmt zuerst frische Samen, dann ältere. Zu alte zählen nicht mehr. Ist im Beet keine Sorte genannt, passt
 * jede.
 */
export function seedSupply(
  packets: readonly SeedPacket[],
  { plantId, count, year }: { readonly plantId: string; readonly count: number; readonly year: number },
): SeedSupply {
  const isFor = (packet: SeedPacket): boolean =>
    packet.plantId === plantId || kindOf(plantById(packet.plantId)) === plantId;
  const amountIn = (state: SeedState): number =>
    packets
      .filter((packet) => isFor(packet) && seedState(packet, year) === state)
      .reduce((sum, { plants = Infinity }) => sum + plants, 0);
  const fresh = Math.min(count, amountIn('good'));
  const covered = Math.min(count, fresh + amountIn('test'));
  return { covered, needsTest: covered > fresh };
}
