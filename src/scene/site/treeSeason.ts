import { Color } from 'three';
import type { DayOfYear } from '../../domain/types';

interface Foliage {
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

const OPENING_DAYS = 4;
/** So lange vor der Ernte sind die Früchte schon zu sehen, erst grün, dann farbig. */
const RIPENING_DAYS = 50;

/** Zeitspanne im Jahr. */
interface Span {
  readonly start: DayOfYear;
  readonly days: number;
}

/** Anteil der offenen Blüten, von 0 bis 1. Sie gehen rasch auf und fallen ebenso rasch ab. */
export function blossomAt(day: DayOfYear, { start, days }: Span): number {
  const opened = (day - start) / OPENING_DAYS;
  const left = (start + days + OPENING_DAYS - day) / OPENING_DAYS;
  return Math.max(0, Math.min(1, opened, left));
}

/** Wie reif die Früchte sind, von 0 bis 1 – oder `undefined`, wenn keine am Baum hängen. */
export function ripenessAt(day: DayOfYear, { start, days }: Span): number | undefined {
  if (day < start - RIPENING_DAYS || day > start + days) return undefined;
  return Math.min(1, (day - start + RIPENING_DAYS) / RIPENING_DAYS);
}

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
