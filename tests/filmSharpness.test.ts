import { describe, expect, it } from 'vitest';
import { FilmSharpness } from '../src/scene/filmSharpness';

function shareAfter(gaps: readonly number[]): number {
  const sharpness = new FilmSharpness();
  let now = 1000;
  sharpness.measure(now);
  for (const gap of gaps) {
    now += gap;
    sharpness.measure(now);
  }
  return sharpness.share;
}

const frames = (count: number, gap: number): number[] => Array.from({ length: count }, () => gap);

describe('Schärfe im Film', () => {
  it('bleibt voll, solange der Rechner mitkommt', () => {
    expect(shareAfter(frames(200, 17))).toBe(1);
  });

  it('sinkt in Stufen, wenn die Bilder zu lange brauchen, aber nicht endlos', () => {
    expect(shareAfter(frames(6, 200))).toBeLessThan(1);
    expect(shareAfter(frames(12, 200))).toBeLessThan(shareAfter(frames(6, 200)));
    expect(shareAfter(frames(100, 200))).toBe(shareAfter(frames(12, 200)));
  });

  it('sinkt sofort ganz, wenn die Seite fast stillsteht', () => {
    expect(shareAfter(frames(1, 900))).toBe(1);
    expect(shareAfter(frames(2, 900))).toBe(shareAfter(frames(12, 200)));
  });

  it('nimmt eine Pause im Hintergrund nicht für einen langsamen Rechner', () => {
    expect(shareAfter([...frames(5, 17), 60_000, ...frames(5, 17)])).toBe(1);
  });
});
