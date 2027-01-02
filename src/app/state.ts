import type { Region } from '../domain/region';
import type { SeasonReport } from '../domain/seasonReports';
import type { Area, Bed, Garden, GardenDay, Planting } from '../domain/types';
import type { WeatherReport } from '../domain/weather';
import type { View } from '../ui/viewSwitch';
import { today } from './clock';

interface FilmProgress {
  /** 0 am Anfang, 1 am Ende. */
  readonly progress: number;
  /** Die Pflanzung, mit der er beginnt. */
  readonly opening: Planting;
}

export interface AppState {
  readonly garden: Garden;
  /** Frühere und zurückgenommene Stände für „Rückgängig“ und „Wiederholen“, jüngster zuletzt. */
  readonly undoable: readonly Garden[];
  readonly redoable: readonly Garden[];
  /** Danach richten sich Vorschläge und Jahreszeiten. Ohne Wahl der deutsche Durchschnitt. */
  readonly region: Region;
  /** Was der Nutzer draußen gesehen hat. Stellt die Naturuhr für das jeweilige Jahr nach. */
  readonly reports: readonly SeasonReport[];
  /** Vorhersage für die nächsten Tage. Ab Werk ausgeschaltet. */
  readonly weather: WeatherReport;
  readonly bedId: string;
  readonly day: GardenDay;
  readonly view: View;
  readonly selectedId: string | undefined;
  /** Freie Stelle, für die gerade eine Pflanze gesucht wird. */
  readonly area: Area | undefined;
  /** Der nächste Tipp ins Beet versetzt die gewählte Pflanzung. */
  readonly isMoving: boolean;
  readonly isPlaying: boolean;
  /** Die Ansicht „Heute“ liegt über allem anderen. */
  readonly isTodayOpen: boolean;
  /** Läuft gerade der Film über das Jahr, dann hier, wie weit er ist. */
  readonly film: FilmProgress | undefined;
  /** Falsch, wenn der Browser kein WebGL kann. Dann bleibt nur der Plan. */
  readonly is3DAvailable: boolean;
  /** Uhrzeit für Licht und Schatten im ganzen Garten, nach dem Sonnenstand. */
  readonly hour: number;
  /** Zeigt das 3D-Bild Insekten, fallendes Laub und Schnee? */
  readonly showsLife: boolean;
  /** Neue und geänderte Einträge seit der letzten Sicherungsdatei. */
  readonly unsecuredChanges: number;
  /** Hinweis, wenn der Garten nicht gespeichert oder geladen werden konnte. Sonst leer. */
  readonly storageProblem: string;
}

/** Weder eine Pflanzung noch eine Stelle ist gewählt. */
export const NOTHING_PICKED = { selectedId: undefined, area: undefined, isMoving: false } as const;

type Listener = (state: AppState, previous: AppState) => void;

/** Einziger Ort für veränderlichen Zustand. Alles andere wird daraus gezeichnet. */
export class Store {
  private readonly listeners: Listener[] = [];

  constructor(private current: AppState) {}

  get state(): AppState {
    return this.current;
  }

  update(change: Partial<AppState>): void {
    const previous = this.current;
    this.current = { ...previous, ...change };
    for (const listener of this.listeners) listener(this.current, previous);
  }

  subscribe(listener: Listener): void {
    this.listeners.push(listener);
  }
}

export function currentBed({ garden, bedId }: Pick<AppState, 'garden' | 'bedId'>): Bed {
  const bed = garden.beds.find((candidate) => candidate.id === bedId) ?? garden.beds[0];
  if (!bed) throw new Error('Ein Garten hat immer mindestens ein Beet.');
  return bed;
}

/** „Heute“ gilt immer für den wirklichen Tag, alles andere für den gezeigten. */
export function shownDay({ isTodayOpen, day }: Pick<AppState, 'isTodayOpen' | 'day'>): GardenDay {
  return isTodayOpen ? today() : Math.round(day);
}
