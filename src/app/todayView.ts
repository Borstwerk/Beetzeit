import { bedGroup } from '../domain/bedGroup';
import { yearOf } from '../domain/calendar';
import { regionInYear } from '../domain/seasonReports';
import { todayChores } from '../domain/today';
import type { PanelActions } from '../ui/panel/panel';
import { createTodayScreen, type TodayState } from '../ui/today';
import { today } from './clock';
import { showsOnlyExample } from './exampleGarden';
import type { Navigation } from './navigating';
import type { AppState } from './state';

interface TodayView {
  readonly element: HTMLElement;
  readonly render: (state: AppState) => void;
}

/** „Heute“ liegt über `covered`. Was darunter liegt, ist solange weder zu sehen noch zu bedienen. */
export function createTodayView(
  actions: PanelActions,
  navigation: Navigation,
  covered: readonly HTMLElement[],
): TodayView {
  const close = (): void => {
    navigation.showToday(false);
  };
  const screen = createTodayScreen({
    ...actions,
    onClose: close,
    onNewBed: () => {
      close();
      actions.onNewBed();
    },
  });
  return {
    element: screen.element,
    render: (state) => {
      for (const element of covered) element.inert = state.isTodayOpen;
      screen.update(state.isTodayOpen ? todayState(state) : undefined);
    },
  };
}

function todayState({ garden, region, reports, weather }: AppState): TodayState {
  const now = today();
  const year = yearOf(now);
  const localRegion = regionInYear(region, reports, year);
  const hasOwnBed = !showsOnlyExample(garden);
  return {
    ...todayChores({ garden, today: now, region: localRegion }),
    garden,
    today: now,
    group: bedGroup(garden, garden.beds, year, localRegion),
    weather: hasOwnBed && weather.kind === 'forecast' ? weather.days : [],
    hasOwnBed,
  };
}
