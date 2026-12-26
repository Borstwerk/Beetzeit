import type { BedGroup } from '../domain/bedGroup';
import type { BedYear } from '../domain/bedYear';
import type { GardenLayout } from '../domain/site';
import { LATITUDE } from '../domain/shade';
import type { Area } from '../domain/types';
import type { AppState, Store } from './state';

/** Was die Ansichten zeigen: alles im Bild und das gewählte Beet darin. */
export interface ShownBeds {
  readonly group: BedGroup;
  readonly current: BedYear;
  /** Wo alles steht. Nur, wenn der ganze Garten zu sehen ist. */
  readonly layout: GardenLayout | undefined;
}

/** Vormittagslicht: hoch genug für den ganzen Sommer, mit sichtbaren Schatten. */
const SHADOW_HOUR = 10;

interface SceneHostOptions {
  readonly store: Store;
  readonly container: HTMLElement;
  readonly viewBeds: (state: AppState) => ShownBeds;
  readonly onSelect: (plantingId: string | undefined) => void;
  readonly onOpenBed: (bedId: string) => void;
  readonly onPickCell: (cell: Pick<Area, 'x' | 'y'>, bedId: string) => void;
}

/** Aus der Nähe steht die Sonne immer gleich, nur im ganzen Garten wandert sie mit dem Regler. */
function hourOf({ view, hour }: AppState): number {
  return view === 'site' ? hour : SHADOW_HOUR;
}

/** Lädt die 3D-Ansicht nach. Gelingt das nicht, bleibt der Plan als vollwertige Ansicht. */
export async function startScene(options: SceneHostOptions): Promise<void> {
  const { store, container, viewBeds, onSelect, onOpenBed, onPickCell } = options;
  try {
    const [{ GardenScene }] = await Promise.all([
      import('../scene/gardenScene'),
      // Die Bodenschichten werden mit dieser Schrift bemalt.
      document.fonts.load('700 54px Gabarito'),
    ]);
    const scene = new GardenScene({
      container,
      latitude: LATITUDE,
      ...viewBeds(store.state),
      day: store.state.day,
      hour: hourOf(store.state),
      onPick: (pick) => {
        if (pick.kind === 'cell') onPickCell(pick, pick.bedId);
        else if (pick.kind === 'bed') onOpenBed(pick.bedId);
        else onSelect(pick.kind === 'planting' ? pick.id : undefined);
      },
    });

    let shown: Pick<AppState, 'selectedId' | 'area'> & Partial<ShownBeds> = {
      selectedId: undefined,
      area: undefined,
    };
    const sync = (state: AppState): void => {
      const { group, current, layout } = viewBeds(state);
      const { selectedId, area } = state;
      const isRedrawn = group !== shown.group || current !== shown.current;
      if (isRedrawn) scene.setBeds(group, current, layout);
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
  } catch (error) {
    console.error('3D-Ansicht nicht verfügbar', error);
    store.update({ view: 'plan', is3DAvailable: false });
  }
}
