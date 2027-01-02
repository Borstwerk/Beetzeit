import { DAYS_PER_YEAR, gardenDay, yearOf } from '../domain/calendar';
import { occupantsOf } from '../domain/garden';
import { gapAround } from '../domain/schedule';
import type { Area, GardenDay } from '../domain/types';
import type { View } from '../ui/viewSwitch';
import type { GardenEditor } from './gardenEditor';
import { NOTHING_PICKED, currentBed, type AppState, type Store } from './state';

export interface Navigation {
  /** Wählt eine Pflanzung samt dem Beet oder Topf, in dem sie steht. Ohne Angabe ist nichts mehr gewählt. */
  readonly select: (plantingId?: string) => void;
  /** Wählt eine Pflanzung und zeigt sie an einem bestimmten Tag. */
  readonly selectOn: (plantingId: string, day: GardenDay) => void;
  /** Geht vom ganzen Garten zu einem Beet. */
  readonly openBed: (bedId: string) => void;
  /** Wechselt das Beet, ohne die Ansicht zu ändern. Nur im ganzen Garten öffnet es sich. */
  readonly switchBed: (bedId: string) => void;
  /** Eine freie Stelle wurde gewählt: Pflanze suchen oder die gewählte Pflanzung dorthin setzen. */
  readonly pickArea: (area: Area, bedId?: string) => void;
  /** Wechselt den Tag. Eine gewählte Stelle bleibt es nur, solange sie frei ist. */
  readonly goToDay: (day: GardenDay) => void;
  readonly changeYear: (step: 1 | -1) => void;
  readonly togglePlay: () => void;
  readonly changeView: (view: View) => void;
  /** Öffnet oder schließt „Heute“. Was darunter zu sehen war, bleibt. */
  readonly showToday: (isOpen: boolean) => void;
  /** Der nächste Tipp in den Plan versetzt die gewählte Pflanzung. */
  readonly setMoving: (isMoving: boolean) => void;
}

/** Was gerade zu sehen und gewählt ist. Am Garten selbst ändert sich dabei nur etwas beim Versetzen. */
export function createNavigation(store: Store, editor: GardenEditor): Navigation {
  const select = (selectedId: string | undefined, change: Partial<AppState> = {}): void => {
    const { garden, bedId } = store.state;
    const planting = garden.plantings.find(({ id }) => id === selectedId);
    store.update({ ...NOTHING_PICKED, selectedId, bedId: planting?.bedId ?? bedId, ...change });
  };
  const openBed = (bedId: string): void => {
    store.update({ ...NOTHING_PICKED, bedId, view: 'garden' });
  };
  const goToDay = (day: GardenDay): void => {
    const { area, garden, bedId } = store.state;
    const isStillFree = area && gapAround(day, occupantsOf(garden, bedId, area));
    store.update({ day, isPlaying: false, area: isStillFree ? area : undefined });
  };
  return {
    select: (plantingId) => {
      select(plantingId);
    },
    selectOn: (plantingId, day) => {
      select(plantingId, { day, isTodayOpen: false });
    },
    openBed,
    switchBed: (bedId) => {
      if (store.state.view === 'site') openBed(bedId);
      else store.update({ ...NOTHING_PICKED, bedId });
    },
    pickArea: (area, bedId = currentBed(store.state).id) => {
      const { isMoving, day } = store.state;
      if (isMoving) editor.moveSelectedTo(area, bedId);
      else store.update({ ...NOTHING_PICKED, bedId, area, isPlaying: false, day: Math.round(day) });
    },
    goToDay,
    changeYear: (step) => {
      goToDay(store.state.day + step * DAYS_PER_YEAR);
    },
    togglePlay: () => {
      store.update(playToggled(store.state));
    },
    changeView: (view) => {
      store.update({ view, ...(view === 'site' ? NOTHING_PICKED : {}) });
    },
    showToday: (isTodayOpen) => {
      store.update({ isTodayOpen, isPlaying: false });
    },
    setMoving: (isMoving) => {
      store.update({ isMoving, isPlaying: false, ...(isMoving ? { view: 'plan' } : {}) });
    },
  };
}

/** Am Jahresende beginnt der Film von vorn. */
function playToggled({ isPlaying, day }: AppState): Partial<AppState> {
  const year = yearOf(day);
  const isAtEnd = day >= gardenDay(year, DAYS_PER_YEAR);
  return {
    isPlaying: !isPlaying,
    day: !isPlaying && isAtEnd ? gardenDay(year, 1) : Math.round(day),
    area: undefined,
    isMoving: false,
  };
}
