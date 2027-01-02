import type { BedGroup } from '../domain/bedGroup';
import { CHAPTER_SECONDS, yearFilm, type YearFilm } from '../domain/yearFilm';
import { openFilmScreen } from '../ui/film';
import { EXAMPLE_CLOSING, captionsFor, closingFor, type Closing } from '../ui/filmText';
import { createBedsView } from './bedsView';
import { today } from './clock';
import { showsOnlyExample } from './exampleGarden';
import type { Announce } from './gardenEditor';
import { NOTHING_PICKED, currentBed, type Store } from './state';

/**
 * Nach einer Pause im Hintergrund läuft der Film fast dort weiter, statt zu springen. Kürzer darf der Schritt nicht sein:
 * Wo jedes Bild lange braucht, würde der Film sonst Minuten dauern.
 */
const LONGEST_STEP = 1;

export interface Presenting {
  /** Zeigt den Film und danach wieder, was vorher zu sehen war. */
  readonly watch: () => void;
  /** Der große Auftritt für einen neuen Plan. Danach bleibt das Beet an seinem schönsten Tag stehen. */
  readonly celebratePlan: (year: number) => void;
  /** Der Auftritt eines geschenkten Gartens. */
  readonly unveil: (ending: Pick<Ending, 'closing' | 'next'>) => void;
}

/** Was nach dem letzten Bild da steht und wie es weitergeht. */
interface Ending {
  readonly closing: Closing;
  /** Beschriftung des Knopfs, der den Film schließt. */
  readonly back: string;
  readonly next: { readonly label: string; readonly run: () => void } | undefined;
}

/** Lässt das gezeigte Beet einmal durchs Jahr wachsen, ohne Bedienfelder, mit Kamerafahrt und warmem Licht. */
export function createPresenting(store: Store, createBed: () => void, announce: Announce): Presenting {
  return {
    watch: () => {
      const { day, view } = store.state;
      present(store, usualEnding(store, createBed), () => {
        store.update({ day, view });
      });
    },
    celebratePlan: (year) => {
      present(store, usualEnding(store, createBed), () => {
        announce(`Plan für ${year} angelegt.`, { undo: true });
      });
    },
    unveil: (ending) => {
      present(store, { ...ending, back: 'Zum Garten' });
    },
  };
}

function usualEnding(store: Store, createBed: () => void): Ending {
  if (showsOnlyExample(store.state.garden)) {
    const next = { label: 'Eigenes Beet anlegen', run: createBed };
    return { closing: EXAMPLE_CLOSING, back: 'Schließen', next };
  }
  return {
    closing: closingFor(shownUpClose(store), today()),
    back: `Zu meinem ${currentBed(store.state).kind === 'pot' ? 'Topf' : 'Beet'}`,
    next: undefined,
  };
}

/** Ohne 3D und ohne Pflanzen gibt es nichts zu zeigen, dann ändert sich nichts. */
function present(store: Store, { closing, back, next }: Ending, onClose?: () => void): void {
  const group = shownUpClose(store);
  const film = yearFilm(group);
  if (!film || !store.state.is3DAvailable) return;
  store.update({ ...NOTHING_PICKED, view: 'garden', isPlaying: false });
  const reel = new Reel(film.seconds, (seconds) => {
    showFrame(seconds);
  });
  const bed = currentBed(store.state);
  const screen = openFilmScreen({
    label: 'Film: So wächst alles durchs Jahr',
    onSkip: () => {
      reel.stop();
      showFrame(film.seconds);
    },
    onReplay: () => {
      reel.start();
    },
    onClose: () => {
      reel.stop();
      store.update({ film: undefined, day: film.finale });
      onClose?.();
    },
    back,
    next,
  });
  const captions = captionsFor(film, { kicker: String(group.year), text: bed.name });
  const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shownChapter: number | undefined;
  const showFrame = (seconds: number): void => {
    const chapter = Math.floor(seconds / CHAPTER_SECONDS);
    // Zwischen zwei ruhigen Bildern ändert sich nichts. Neu zu zeichnen kostet nur Strom.
    if (isStill && chapter === shownChapter && seconds < film.seconds) return;
    shownChapter = chapter;
    store.update({
      day: isStill ? stillDay(film, chapter) : film.dayAt(seconds),
      film: { progress: seconds / film.seconds, opening: film.opening },
    });
    if (seconds < film.seconds) screen.say(captions[chapter]);
    else screen.end(closing);
  };
  reel.start();
}

/** Aus der Nähe steht das Beet für sich, auch wenn gerade der ganze Garten zu sehen ist. */
function shownUpClose(store: Store): BedGroup {
  return createBedsView()({ ...store.state, view: 'garden' }).group;
}

/** Ruhige Bilder statt Bewegung: je Abschnitt eines, am Ende der schönste Tag. */
function stillDay({ chapters, finale }: YearFilm, chapter: number): number {
  return chapters[chapter]?.day ?? finale;
}

/** Spult von 0 bis zum Ende und meldet für jedes Bild, wie viele Sekunden vergangen sind. */
class Reel {
  private frame = 0;
  private lastTime: number | undefined;
  private seconds = 0;

  constructor(
    private readonly length: number,
    private readonly onFrame: (seconds: number) => void,
  ) {}

  start(): void {
    this.stop();
    this.seconds = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.lastTime = undefined;
  }

  private readonly tick = (now: number): void => {
    this.seconds += Math.min(LONGEST_STEP, (now - (this.lastTime ?? now)) / 1000);
    this.lastTime = now;
    if (this.seconds < this.length) this.frame = requestAnimationFrame(this.tick);
    this.onFrame(Math.min(this.length, this.seconds));
  };
}
