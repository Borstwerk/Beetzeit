import { BoxGeometry, Mesh, Raycaster, Vector2, type Camera, type Object3D } from 'three';
import type { Place } from './arrangement';
import type { BedStand } from './bedStand';
import type { BedStands } from './bedStands';
import { CELL, soilLevel } from './layout';

/** Was unter dem Finger liegt. Ganze Beete nur, wenn der ganze Garten zu sehen ist. */
export type ScenePick =
  | { readonly kind: 'planting'; readonly id: string }
  | { readonly kind: 'bed'; readonly bedId: string }
  | { readonly kind: 'cell'; readonly bedId: string; readonly x: number; readonly y: number }
  | { readonly kind: 'nothing' };

const NOTHING: ScenePick = { kind: 'nothing' };
/** Weiter als so viele Pixel bewegt: Die Kamera wurde gedreht, nichts angetippt. */
const CLICK_TOLERANCE = 6;
/** Auch ein flaches Beet lässt sich im ganzen Garten gut treffen. */
const LOWEST_HIT_BOX = 0.6;

/** Ruft `onTap` auf, wenn jemand tippt oder klickt, ohne dabei die Kamera zu drehen. */
export function connectTaps(canvas: HTMLElement, onTap: (event: PointerEvent) => void): void {
  let start: Vector2 | undefined;
  canvas.addEventListener('pointerdown', (event) => {
    start = new Vector2(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerup', (event) => {
    const moved = start?.distanceTo(new Vector2(event.clientX, event.clientY)) ?? Infinity;
    if (moved <= CLICK_TOLERANCE) onTap(event);
  });
}

/** Blick von der Kamera durch die angetippte Stelle. */
export function rayThrough(event: PointerEvent, canvas: HTMLElement, camera: Camera): Raycaster {
  const bounds = canvas.getBoundingClientRect();
  const pointer = new Vector2(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    1 - ((event.clientY - bounds.top) / bounds.height) * 2,
  );
  const raycaster = new Raycaster();
  raycaster.setFromCamera(pointer, camera);
  return raycaster;
}

/** Aus der Nähe eine Pflanzung oder ein Feld, im ganzen Garten ein Beet. */
export function pick(raycaster: Raycaster, stands: BedStands, canPickCells: boolean): ScenePick {
  if (stands.site) return bedUnder(raycaster, stands.arrangement.places, stands.site.signObjects);
  const hitBoxes = stands.all.flatMap((stand) => stand.createHitBoxes());
  const [hit] = raycaster.intersectObjects(hitBoxes, false);
  if (hit) return { kind: 'planting', id: hit.object.name };
  return canPickCells ? cellUnder(raycaster, stands.all) : NOTHING;
}

/** Schilder liegen vor allem anderen, darum zählen sie zuerst. */
function bedUnder(raycaster: Raycaster, places: readonly Place[], signs: readonly Object3D[]): ScenePick {
  const [hit] = [
    ...raycaster.intersectObjects([...signs], false),
    ...raycaster.intersectObjects(places.map(createBedBox), false),
  ];
  return hit ? { kind: 'bed', bedId: hit.object.name } : NOTHING;
}

function createBedBox({ bed, x, z }: Place): Mesh {
  const height = Math.max(LOWEST_HIT_BOX, soilLevel(bed));
  const box = new Mesh(new BoxGeometry(bed.cols * CELL, height, bed.rows * CELL));
  box.name = bed.id;
  box.position.set(x, height / 2, z);
  box.updateMatrixWorld();
  return box;
}

/** Das vorderste Feld, falls der Blick mehrere Töpfe streift. */
function cellUnder({ ray }: Raycaster, stands: readonly BedStand[]): ScenePick {
  const [nearest] = stands
    .flatMap((stand) => {
      const hit = stand.cellUnder(ray);
      return hit ? [{ ...hit, bedId: stand.bed.id }] : [];
    })
    .sort((a, b) => a.distance - b.distance);
  if (!nearest) return NOTHING;
  const { bedId, x, y } = nearest;
  return { kind: 'cell', bedId, x, y };
}
