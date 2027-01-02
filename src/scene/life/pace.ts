/** 30 Bilder je Sekunde genügen für Insekten und Laub und schonen den Akku. */
const FRAME_MS = 30;
/** Ab hier ruckelt es sichtbar, und der Rechner hat Besseres zu tun. */
const TOO_SLOW_MS = 90;
/** Eine längere Lücke heißt nur, dass das Fenster verdeckt war. */
const PAUSE_MS = 4000;
const FRAMES_TO_JUDGE = 40;
/** Dauert jedes Bild so lange, steht die Seite fast still. Dann wartet niemand auf ein sicheres Urteil. */
const STALLED_MS = 300;
const FRAMES_TO_GIVE_UP = 6;

/** Taktet die Bewegung und merkt, wenn sie den Rechner überfordert. */
export class Pace {
  isTooSlow = false;
  private lastDrawn = 0;
  private lastFrame = 0;
  private average = 0;
  private frames = 0;

  /** Ist es Zeit für das nächste Bild? */
  isDue(now: number): boolean {
    return now - this.lastDrawn >= FRAME_MS;
  }

  markDrawn(now: number): void {
    this.lastDrawn = now;
  }

  /** Misst den Abstand zum vorigen Aufruf. Einmal je Bildschirmbild aufrufen. */
  measure(now: number): void {
    const gap = now - this.lastFrame;
    this.lastFrame = now;
    if (gap <= 0 || gap > PAUSE_MS) return;
    this.frames++;
    this.average += (gap - this.average) / Math.min(this.frames, FRAMES_TO_JUDGE);
    const isSlow = this.frames >= FRAMES_TO_JUDGE && this.average > TOO_SLOW_MS;
    const isStalled = this.frames >= FRAMES_TO_GIVE_UP && this.average > STALLED_MS;
    if (isSlow || isStalled) this.isTooSlow = true;
  }
}
