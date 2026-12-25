import type { DayOfYear } from '../domain/types';

const DAYS_PER_SECOND = 11;

/** Lässt das Gartenjahr ablaufen: ruft `onDay` mit dem jeweils nächsten Tag auf. */
export class Playback {
  private frame = 0;
  private lastTime: number | undefined;

  constructor(
    private readonly getDay: () => DayOfYear,
    private readonly lastDay: DayOfYear,
    private readonly onDay: (day: DayOfYear) => void,
    private readonly onEnd: () => void,
  ) {}

  start(): void {
    this.stop();
    this.frame = requestAnimationFrame(this.tick);
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.lastTime = undefined;
  }

  private readonly tick = (now: number): void => {
    // Nach einer Pause im Hintergrund nicht springen, sondern dort weiterlaufen.
    const seconds = Math.min(0.1, (now - (this.lastTime ?? now)) / 1000);
    this.lastTime = now;
    const day = Math.min(this.lastDay, this.getDay() + seconds * DAYS_PER_SECOND);
    this.onDay(day);
    if (day >= this.lastDay) this.onEnd();
    else this.frame = requestAnimationFrame(this.tick);
  };
}
