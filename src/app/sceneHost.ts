import { LATITUDE } from '../domain/shade';
import type { SceneBeds } from '../scene/bedStands';
import type { GardenScene } from '../scene/gardenScene';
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
    const [sceneModule] = await Promise.all([
      import('../scene/gardenScene'),
      // Die Bodenschichten werden mit dieser Schrift bemalt.
      document.fonts.load('700 54px Gabarito'),
    ]);
    const scene = new sceneModule.GardenScene({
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

    const sync = createSync(scene, viewBeds);
    sync(store.state);
    // Was niemand sieht, soll keinen Strom kosten.
    const showsLife = (state: AppState): boolean =>
      state.showsLife && state.view !== 'plan' && !state.isTodayOpen;
    scene.setShowsLife(showsLife(store.state));
    store.subscribe((state, previous) => {
      sync(state);
      scene.setHour(hourOf(state));
      if (state.day !== previous.day) scene.setDay(state.day);
      if (showsLife(state) !== showsLife(previous)) scene.setShowsLife(showsLife(state));
      if (state.view !== previous.view && state.view !== 'plan') {
        scene.setView(state.view === 'soil' ? 'soil' : 'garden');
      }
      // Zuletzt, denn im Film gehört ihm die Kamera.
      scene.setFilm(state.film);
    });
    return () => scene.takePicture();
  } catch (error) {
    console.error('3D-Ansicht nicht verfügbar', error);
    store.update({ view: 'plan', is3DAvailable: false });
    return undefined;
  }
}

/** Gibt Beete und Auswahl an die Szene weiter, aber nur, wenn sich daran etwas geändert hat. */
function createSync(scene: GardenScene, viewBeds: SceneHostOptions['viewBeds']): (state: AppState) => void {
  let shown: Pick<AppState, 'selectedId' | 'area'> & Partial<SceneBeds> = {
    selectedId: undefined,
    area: undefined,
  };
  return (state) => {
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
}
