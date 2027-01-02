/** Länger als so darf ein Bild im Film nicht brauchen, sonst ruckelt die Kamerafahrt. */
const TOO_SLOW_MS = 50;
/** Eine längere Lücke heißt nur, dass das Fenster verdeckt war. */
const PAUSE_MS = 4000;
/** So viele Bilder zählen, bevor die Schärfe sinkt. Das erste baut noch alles auf. */
const FRAMES_TO_JUDGE = 6;
const STEPS = [1, 0.6, 0.4] as const;

/** Nimmt dem Film auf langsamen Rechnern Schärfe, damit er flüssig bleibt. */
export class FilmSharpness {
  private step = 0;
  private lastFrame: number | undefined;
  private gaps: number[] = [];

  /** Anteil der vollen Auflösung. */
  get share(): number {
    return STEPS[this.step] ?? 1;
  }

  /** Weniger Schärfe gibt es nicht mehr. */
  get isAtLowest(): boolean {
    return this.step === STEPS.length - 1;
  }

  /** Einmal je gezeichnetem Bild aufrufen. Gibt zurück, ob sich die Schärfe geändert hat. */
  measure(now: number): boolean {
    const gap = now - (this.lastFrame ?? now);
    this.lastFrame = now;
    if (gap <= 0 || gap > PAUSE_MS) return false;
    this.gaps.push(gap);
    if (this.gaps.length < FRAMES_TO_JUDGE) return false;
    const average = this.gaps.reduce((sum, each) => sum + each, 0) / this.gaps.length;
    this.gaps = [];
    if (average <= TOO_SLOW_MS || this.isAtLowest) return false;
    this.step++;
    return true;
  }
}
