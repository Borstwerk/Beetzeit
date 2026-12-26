import type { Area } from '../../domain/types';

type Spot = Pick<Area, 'x' | 'y'>;

interface DragHandlers {
  /** Das Angetippte auswählen, oder nichts. */
  readonly onGrab: (id: string | undefined) => void;
  readonly areaOf: (id: string) => Area | undefined;
  /** Größe der Karte in Feldern, ohne den Rand von einem halben Feld. */
  readonly size: () => { readonly cols: number; readonly rows: number };
  readonly onMove: (id: string, spot: Spot) => void;
  readonly onDrop: (id: string, start: Area) => void;
}

/** Lässt alles mit einer `data-id` in der Karte mit Maus oder Finger verschieben. */
export function connectDragging(map: SVGElement, handlers: DragHandlers): void {
  const { onGrab, areaOf, size, onMove, onDrop } = handlers;
  /** Was gerade gezogen wird, und wo der Zeiger es gefasst hat. */
  let drag: { readonly id: string; readonly start: Area; readonly grip: Spot } | undefined;

  const cellAt = (event: PointerEvent): Spot => {
    const { cols, rows } = size();
    const bounds = map.getBoundingClientRect();
    const scale = Math.min(bounds.width / (cols + 1), bounds.height / (rows + 1));
    return {
      x: (event.clientX - bounds.left - bounds.width / 2) / scale + cols / 2,
      y: (event.clientY - bounds.top - bounds.height / 2) / scale + rows / 2,
    };
  };
  map.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    // Sonst nähme der Browser dem Angetippten beim Neuzeichnen den Fokus wieder weg.
    event.preventDefault();
    const id = (event.target as Element).closest<SVGElement>('[data-id]')?.dataset.id;
    onGrab(id);
    const start = id === undefined ? undefined : areaOf(id);
    if (id === undefined || !start) return;
    const { x, y } = cellAt(event);
    drag = { id, start, grip: { x: x - start.x, y: y - start.y } };
    map.setPointerCapture(event.pointerId);
  });
  map.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const { x, y } = cellAt(event);
    onMove(drag.id, { x: Math.round(x - drag.grip.x), y: Math.round(y - drag.grip.y) });
  });
  const drop = (): void => {
    if (drag) onDrop(drag.id, drag.start);
    drag = undefined;
  };
  map.addEventListener('pointerup', drop);
  map.addEventListener('pointercancel', drop);
}
