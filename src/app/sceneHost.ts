import type { BedGroup } from '../domain/bedGroup';
import type { BedYear } from '../domain/bedYear';
import type { Area } from '../domain/types';
import type { AppState, Store } from './state';

/** Was die Ansichten zeigen: alles im Bild und das gewählte Beet darin. */
export interface ShownBeds {
  readonly group: BedGroup;
  readonly current: BedYear;
}

interface SceneHostOptions {
  readonly store: Store;
  readonly container: HTMLElement;
  readonly viewBeds: (state: AppState) => ShownBeds;
  readonly onSelect: (plantingId: string | undefined) => void;
  readonly onPickCell: (cell: Pick<Area, 'x' | 'y'>, bedId: string) => void;
}

/** Lädt die 3D-Ansicht nach. Gelingt das nicht, bleibt der Plan als vollwertige Ansicht. */
export async function startScene(options: SceneHostOptions): Promise<void> {
  const { store, container, viewBeds, onSelect, onPickCell } = options;
  try {
    const [{ GardenScene }] = await Promise.all([
      import('../scene/gardenScene'),
      // Die Bodenschichten werden mit dieser Schrift bemalt.
      document.fonts.load('700 54px Gabarito'),
    ]);
    const scene = new GardenScene({
      container,
      // Mitte Deutschlands. Bestimmt den Sonnenstand.
      latitude: 51,
      ...viewBeds(store.state),
      day: store.state.day,
      onPick: (pick) => {
        if (pick.kind === 'cell') onPickCell(pick, pick.bedId);
        else onSelect(pick.kind === 'planting' ? pick.id : undefined);
      },
    });

    let shown: Pick<AppState, 'selectedId' | 'area'> & Partial<ShownBeds> = {
      selectedId: undefined,
      area: undefined,
    };
    const sync = (state: AppState): void => {
      const { group, current } = viewBeds(state);
      const { selectedId, area } = state;
      const isRedrawn = group !== shown.group || current !== shown.current;
      if (isRedrawn) scene.setBeds(group, current);
      if (isRedrawn || selectedId !== shown.selectedId || area !== shown.area) {
        scene.select(current.plantings.find((planting) => planting.id === selectedId));
        if (area) scene.mark(area);
      }
      shown = { group, current, selectedId, area };
    };
    sync(store.state);
    if (store.state.view === 'soil') scene.setView('soil');
    const showsLife = (state: AppState): boolean => state.showsLife && state.view !== 'plan';
    scene.setShowsLife(showsLife(store.state));
    store.subscribe((state, previous) => {
      sync(state);
      if (state.day !== previous.day) scene.setDay(state.day);
      if (showsLife(state) !== showsLife(previous)) scene.setShowsLife(showsLife(state));
      if (state.view !== previous.view && state.view !== 'plan') scene.setView(state.view);
    });
  } catch (error) {
    console.error('3D-Ansicht nicht verfügbar', error);
    store.update({ view: 'plan', is3DAvailable: false });
  }
}
