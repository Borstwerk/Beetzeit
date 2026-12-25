import type { DayOfYear } from '../domain/types';
import type { View } from '../ui/viewSwitch';

export interface AppState {
  readonly day: DayOfYear;
  readonly view: View;
  readonly selectedId: string | undefined;
  readonly isPlaying: boolean;
  /** Falsch, wenn der Browser kein WebGL kann. Dann bleibt nur der Plan. */
  readonly is3DAvailable: boolean;
}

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
