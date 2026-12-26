import type { Area } from '../domain/types';

type Cell = Pick<Area, 'x' | 'y'>;

interface AreaDragHandlers {
  /** Das Feld, auf dem der Zug beginnt. `undefined`, wenn dort keines ist. */
  readonly cellOf: (target: EventTarget | null) => Cell | undefined;
  readonly cellAt: (event: PointerEvent) => Cell | undefined;
  readonly canStretchTo: (area: Area) => boolean;
  readonly onStretch: (area: Area) => void;
  readonly onPick: (area: Area) => void;
  readonly onCancel: () => void;
}

/** Lässt mit Finger oder Maus eine Fläche aufziehen. Sie wächst nur, solange der Platz frei ist. */
export function connectAreaDragging(
  grid: HTMLElement,
  { cellOf, cellAt, canStretchTo, onStretch, onPick, onCancel }: AreaDragHandlers,
): { readonly isActive: () => boolean } {
  /** Feld, von dem aus gezogen wird, und der bisher größte freie Bereich. */
  let drag: { readonly from: Cell; area: Area } | undefined;

  grid.addEventListener('pointerdown', (event) => {
    const from = cellOf(event.target);
    if (!from || event.button !== 0) return;
    drag = { from, area: spanning(from, from) };
    grid.setPointerCapture(event.pointerId);
    onStretch(drag.area);
  });
  grid.addEventListener('pointermove', (event) => {
    const cell = drag && cellAt(event);
    if (!drag || !cell) return;
    const area = spanning(drag.from, cell);
    if (!canStretchTo(area)) return;
    drag.area = area;
    onStretch(area);
  });
  grid.addEventListener('pointerup', () => {
    const picked = drag?.area;
    drag = undefined;
    if (picked) onPick(picked);
  });
  grid.addEventListener('pointercancel', () => {
    drag = undefined;
    onCancel();
  });
  return { isActive: () => drag !== undefined };
}

/** Kleinste Fläche, in der beide Felder liegen. */
export function spanning(a: Cell, b: Cell): Area {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x) + 1,
    h: Math.abs(a.y - b.y) + 1,
  };
}
