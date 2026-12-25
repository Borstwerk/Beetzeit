import type { BedYear } from '../domain/bedYear';
import type { Area } from '../domain/types';
import type { AppState, Store } from './state';

interface SceneHostOptions {
  readonly store: Store;
  readonly container: HTMLElement;
  readonly viewBedYear: (state: AppState) => BedYear;
  readonly onSelect: (plantingId: string | undefined) => void;
  readonly onPickCell: (cell: Pick<Area, 'x' | 'y'>) => void;
}

/** Lädt die 3D-Ansicht nach. Gelingt das nicht, bleibt der Plan als vollwertige Ansicht. */
export async function startScene(options: SceneHostOptions): Promise<void> {
  const { store, container, viewBedYear, onSelect, onPickCell } = options;
  try {
    const [{ GardenScene }] = await Promise.all([
      import('../scene/gardenScene'),
      // Die Bodenschichten werden mit dieser Schrift bemalt.
      document.fonts.load('600 54px "Barlow Semi Condensed"'),
    ]);
    const scene = new GardenScene({
      container,
      // Mitte Deutschlands. Bestimmt den Sonnenstand.
      latitude: 51,
      bedYear: viewBedYear(store.state),
      day: store.state.day,
      onPick: (pick) => {
        if (pick.kind === 'cell') onPickCell(pick);
        else onSelect(pick.kind === 'planting' ? pick.id : undefined);
      },
    });

    let shown: Pick<AppState, 'selectedId' | 'area'> & { bedYear?: BedYear } = {
      selectedId: undefined,
      area: undefined,
    };
    const sync = (state: AppState): void => {
      const bedYear = viewBedYear(state);
      const { selectedId, area } = state;
      const isRedrawn = bedYear !== shown.bedYear;
      if (isRedrawn) scene.setBedYear(bedYear);
      if (isRedrawn || selectedId !== shown.selectedId || area !== shown.area) {
        scene.select(bedYear.plantings.find((planting) => planting.id === selectedId));
        if (area) scene.mark(area);
      }
      shown = { bedYear, selectedId, area };
    };
    sync(store.state);
    if (store.state.view === 'soil') scene.setView('soil');
    store.subscribe((state, previous) => {
      sync(state);
      if (state.day !== previous.day) scene.setDay(state.day);
      if (state.view !== previous.view && state.view !== 'plan') scene.setView(state.view);
    });
  } catch (error) {
    console.error('3D-Ansicht nicht verfügbar', error);
    store.update({ view: 'plan', is3DAvailable: false });
  }
}
