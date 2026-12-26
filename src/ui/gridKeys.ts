/** Feld in einem Raster aus Knöpfen, das sich mit den Pfeiltasten bedienen lässt. */
export interface GridCell {
  readonly x: number;
  readonly y: number;
  readonly element: HTMLButtonElement;
}

/** Um wie viele Felder jede Pfeiltaste rückt. */
export const DIRECTIONS: Readonly<Record<string, readonly [dx: number, dy: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Setzt den Fokus auf das nächste sichtbare Feld in Pfeilrichtung. Verdeckte Felder werden übersprungen. */
export function handleArrowKeys(event: KeyboardEvent, cells: readonly GridCell[]): void {
  const current = cells.find((cell) => cell.element === event.target);
  const next = current && nextCell(cells, current, event.key);
  if (!next) return;
  event.preventDefault();
  for (const other of cells) other.element.tabIndex = -1;
  next.element.tabIndex = 0;
  next.element.focus();
}

/** Mit Tab erreicht man genau ein Feld, die übrigen mit den Pfeiltasten. */
export function keepOneCellReachable(cells: readonly GridCell[]): void {
  const free = cells.filter((cell) => !cell.element.hidden);
  const [reachable = free[0]] = free.filter((cell) => cell.element.tabIndex === 0);
  for (const cell of cells) cell.element.tabIndex = cell === reachable ? 0 : -1;
}

/** Das Feld unter dem Zeiger, am Rand das nächstgelegene. */
export function cellUnder(
  grid: HTMLElement,
  { cols, rows }: { readonly cols: number; readonly rows: number },
  event: PointerEvent,
): { x: number; y: number } {
  const bounds = grid.getBoundingClientRect();
  const left = bounds.left + grid.clientLeft;
  const top = bounds.top + grid.clientTop;
  const clamp = (value: number, count: number): number => Math.min(count - 1, Math.max(0, Math.floor(value)));
  return {
    x: clamp(((event.clientX - left) / grid.clientWidth) * cols, cols),
    y: clamp(((event.clientY - top) / grid.clientHeight) * rows, rows),
  };
}

function nextCell(cells: readonly GridCell[], from: GridCell, key: string): GridCell | undefined {
  const [dx, dy] = DIRECTIONS[key] ?? [0, 0];
  if (dx === 0 && dy === 0) return undefined;
  const distance = (cell: GridCell): number => (cell.x - from.x) * dx + (cell.y - from.y) * dy;
  return cells
    .filter((cell) => !cell.element.hidden && distance(cell) > 0)
    .filter((cell) => (dx === 0 ? cell.x === from.x : cell.y === from.y))
    .sort((a, b) => distance(a) - distance(b))[0];
}
