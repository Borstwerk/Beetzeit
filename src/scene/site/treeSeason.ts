import { Color } from 'three';
import type { DayOfYear } from '../../domain/types';

export interface Foliage {
  /** Anteil der Blätter, die gerade am Baum hängen, von 0 bis 1. */
  readonly amount: number;
  readonly color: Color;
}

interface Keyframe {
  readonly day: DayOfYear;
  readonly amount: number;
  readonly color: string;
}

const KEYFRAMES: readonly Keyframe[] = [
  { day: 1, amount: 0, color: '#a9cc68' },
  { day: 98, amount: 0, color: '#a9cc68' },
  { day: 122, amount: 1, color: '#96c258' },
  { day: 170, amount: 1, color: '#5f9c40' },
  { day: 250, amount: 1, color: '#6b9440' },
  { day: 285, amount: 0.95, color: '#d19a36' },
  { day: 308, amount: 0.45, color: '#c0702c' },
  { day: 328, amount: 0, color: '#a8602c' },
  { day: 366, amount: 0, color: '#a8602c' },
];

/** Laub eines gewöhnlichen Laubbaums: Austrieb im April, Farbe im Oktober, kahl ab Ende November. */
export function foliageAt(day: DayOfYear): Foliage {
  const nextIndex = KEYFRAMES.findIndex((frame) => frame.day >= day);
  const next = KEYFRAMES.at(nextIndex);
  const previous = KEYFRAMES[nextIndex - 1] ?? next;
  if (!next || !previous) return { amount: 0, color: new Color() };
  const span = next.day - previous.day;
  const progress = span > 0 ? (day - previous.day) / span : 0;
  return {
    amount: previous.amount + (next.amount - previous.amount) * progress,
    color: new Color(previous.color).lerp(new Color(next.color), progress),
  };
}
