import { LATITUDE } from '../domain/shade';
import type { SceneBeds } from '../scene/bedStands';
import type { Navigation } from './navigating';
import type { TakePicture } from './pictureSaving';
import type { AppState, Store } from './state';

/** Vormittagslicht: hoch genug für den ganzen Sommer, mit sichtbaren Schatten. */
const SHADOW_HOUR = 10;

interface SceneHostOptions {
  readonly store: Store;
  readonly container: HTMLElement;
  readonly viewBeds: (state: AppState) => SceneBeds;
  readonly navigation: Navigation;
}

/** Aus der Nähe steht die Sonne immer gleich, nur im ganzen Garten wandert sie mit dem Regler. */
function hourOf({ view, hour }: AppState): number {
  return view === 'site' ? hour : SHADOW_HOUR;
}

/**
 * Lädt die 3D-Ansicht nach und gibt zurück, wie man sie abfotografiert. Gelingt das nicht, bleibt der Plan als
 * vollwertige Ansicht.
 */
export async function startScene({
  store,
  container,
  viewBeds,
  navigation,
}: SceneHostOptions): Promise<TakePicture | undefined> {
  try {
    const [{ GardenScene }] = await Promise.all([
      import('../scene/gardenScene'),
      // Die Bodenschichten werden mit dieser Schrift bemalt.
      document.fonts.load('700 54px Gabarito'),
    ]);
    const scene = new GardenScene({
      container,
      latitude: LATITUDE,
      beds: viewBeds(store.state),
      day: store.state.day,
      hour: hourOf(store.state),
      onPick: (pick) => {
        if (pick.kind === 'cell') navigation.pickArea({ x: pick.x, y: pick.y, w: 1, h: 1 }, pick.bedId);
        else if (pick.kind === 'bed') navigation.openBed(pick.bedId);
        else navigation.select(pick.kind === 'planting' ? pick.id : undefined);
      },
    });

    let shown: Pick<AppState, 'selectedId' | 'area'> & Partial<SceneBeds> = {
      selectedId: undefined,
      area: undefined,
    };
    const sync = (state: AppState): void => {
      const beds = viewBeds(state);
      const { group, current } = beds;
      const { selectedId, area } = state;
      const isRedrawn = group !== shown.group || current !== shown.current;
      if (isRedrawn) scene.setBeds(beds);
      if (isRedrawn || selectedId !== shown.selectedId || area !== shown.area) {
        scene.select(current.plantings.find((planting) => planting.id === selectedId));
        if (area) scene.mark(area);
      }
      shown = { group, current, selectedId, area };
    };
    sync(store.state);
    const showsLife = (state: AppState): boolean => state.showsLife && state.view !== 'plan';
    scene.setShowsLife(showsLife(store.state));
    store.subscribe((state, previous) => {
      sync(state);
      scene.setHour(hourOf(state));
      if (state.day !== previous.day) scene.setDay(state.day);
      if (showsLife(state) !== showsLife(previous)) scene.setShowsLife(showsLife(state));
      if (state.view !== previous.view && state.view !== 'plan') {
        scene.setView(state.view === 'soil' ? 'soil' : 'garden');
      }
    });
    return () => scene.takePicture();
  } catch (error) {
    console.error('3D-Ansicht nicht verfügbar', error);
    store.update({ view: 'plan', is3DAvailable: false });
    return undefined;
  }
}
