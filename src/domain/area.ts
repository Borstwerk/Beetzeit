import type { Area } from './types';

/** Berühren sich die Rechtecke oder liegen sie höchstens `gap` Felder auseinander? */
export function touches(a: Area, b: Area, gap = 1): boolean {
  return a.x - gap < b.x + b.w && b.x - gap < a.x + a.w && a.y - gap < b.y + b.h && b.y - gap < a.y + a.h;
}

export function overlaps(a: Area, b: Area): boolean {
  return touches(a, b, 0);
}
