import type { GardenDay } from '../domain/types';

const DAYS_PER_SECOND = 14;

/** Lässt das Gartenjahr ablaufen: ruft `onDay` mit dem jeweils nächsten Tag auf. */
export class Playback {
  private frame = 0;
  private lastTime: number | undefined;

  constructor(
    private readonly getDay: () => GardenDay,
    private readonly getLastDay: () => GardenDay,
    private readonly onDay: (day: GardenDay) => void,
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
    const lastDay = this.getLastDay();
    const day = Math.min(lastDay, this.getDay() + seconds * DAYS_PER_SECOND);
    this.onDay(day);
    if (day >= lastDay) this.onEnd();
    else this.frame = requestAnimationFrame(this.tick);
  };
}
