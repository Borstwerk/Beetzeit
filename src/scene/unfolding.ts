import { MathUtils } from 'three';

const UNFOLD_MS = 1100;

/** Wie weit die Bodenschichten aufgefächert sind: 0 verborgen, 1 ganz offen. Dazwischen läuft es sanft. */
export class Unfolding {
  private current = 0;
  private motion: { readonly from: number; readonly to: number; readonly startedAt: number } | undefined;

  get amount(): number {
    return this.current;
  }

  get isMoving(): boolean {
    return this.motion !== undefined;
  }

  moveTo(to: number, now: number): void {
    this.motion = { from: this.current, to, startedAt: now };
  }

  jumpTo(to: number): void {
    this.motion = undefined;
    this.current = to;
  }

  /** Führt eine laufende Bewegung fort. Gibt zurück, ob noch weitere Bilder nötig sind. */
  update(now: number): boolean {
    if (!this.motion) return false;
    const { from, to, startedAt } = this.motion;
    const progress = MathUtils.clamp((now - startedAt) / UNFOLD_MS, 0, 1);
    this.current = MathUtils.lerp(from, to, MathUtils.smootherstep(progress, 0, 1));
    if (progress === 1) this.motion = undefined;
    return progress < 1;
  }
}
