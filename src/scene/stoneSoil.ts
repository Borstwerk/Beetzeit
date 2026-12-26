import { isInside, type Corner, type Loop } from '../domain/bedOutline';
import { areStonesRound, stoneBlocks, type StoneBlock } from '../domain/plantingStones';
import type { Bed } from '../domain/types';
import { CELL } from './layout';

/** So weit bleibt die Erde hinter der Außenseite von Pflanzsteinen zurück, in Feldern. */
const STONE_MARGIN = 0.12;
/** So viel vom halben Durchmesser eines runden Steins bleibt den Pflanzen neben der Wand. */
const ROOM_IN_RING = 0.72;

/** Punkt auf dem Boden in Metern, ab der Beetmitte. */
interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Sagt für Punkte in Feldern, ob dort Erde zu sehen ist: im Umriss und in den Steinen, aber nie außen daneben. */
export function soilTest(bed: Bed, outline: readonly Loop[]): (x: number, y: number) => boolean {
  if (areStonesRound(bed)) {
    const stones = stoneBlocks(bed);
    return (x, y) => isInside(outline, x, y) || stones.some((stone) => isInRing(bed, stone, { x, y }));
  }
  const margin = bed.stoneFields ? STONE_MARGIN : 0;
  const reach = [-margin, margin];
  return (x, y) => reach.every((dx) => reach.every((dy) => isInside(outline, x + dx, y + dy)));
}

/** Felder sind eckig. In runden Steinen rücken die Pflanzen aus den Ecken in den Ring. */
export function keepInRings(bed: Bed): (spot: Spot) => Spot {
  if (!areStonesRound(bed)) return (spot) => spot;
  const stones = stoneBlocks(bed);
  return (spot) => {
    const x = spot.x / CELL + bed.cols / 2;
    const y = spot.z / CELL + bed.rows / 2;
    const stone = stones.find(
      (area) => x > area.x && x < area.x + area.w && y > area.y && y < area.y + area.h,
    );
    if (!stone) return spot;
    const radius = stone.w / 2;
    const [u, v] = [(x - stone.x) / radius - 1, (y - stone.y) / radius - 1];
    // Bildet das Quadrat auf den Kreis ab, ohne dass sich Abstände überschneiden.
    const inCircle = { x: u * Math.sqrt(1 - v ** 2 / 2), y: v * Math.sqrt(1 - u ** 2 / 2) };
    return {
      x: (stone.x + radius + inCircle.x * radius * ROOM_IN_RING - bed.cols / 2) * CELL,
      z: (stone.y + radius + inCircle.y * radius * ROOM_IN_RING - bed.rows / 2) * CELL,
    };
  };
}

function isInRing({ stoneKind }: Bed, { x, y, w, outerSides }: StoneBlock, point: Corner): boolean {
  const radius = w / 2;
  let local = { x: point.x - x - radius, y: point.y - y - radius };
  const reach = radius - STONE_MARGIN;
  if (stoneKind === 'round') return Math.hypot(local.x, local.y) < reach;
  // Zurückgedreht, bis die runde Seite im Norden liegt.
  for (let turn = 0; turn < (outerSides[0] ?? 0); turn++) local = { x: local.y, y: -local.x };
  return local.y > 0 ? Math.max(Math.abs(local.x), local.y) < reach : Math.hypot(local.x, local.y) < reach;
}
