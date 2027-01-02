import { bedsShownWith } from '../domain/bedGroup';
import { plantById } from '../domain/catalog';
import { yearOf } from '../domain/calendar';
import { standsIn } from '../domain/season';
import type { Bed, GardenDay, Plant, Planting } from '../domain/types';
import { wateringPlan } from '../domain/watering';
import { openHelpDialog } from '../ui/dialogs/helpDialog';
import { openWateringDialog } from '../ui/dialogs/wateringDialog';
import { today } from './clock';
import { currentBed, type Store } from './state';

interface Helping {
  /** Einer Pflanze geht es nicht gut. Ohne Angabe geht es um alles, was im Bild wächst. */
  readonly findCause: (planting?: Planting) => void;
  /** Ohne Angabe für das gewählte Beet. */
  readonly explainWatering: (bed?: Bed) => void;
}

export function createHelping(store: Store): Helping {
  /** „Heute“ gilt immer für den wirklichen Tag, alles andere für den gezeigten. */
  const shownDay = (): GardenDay => (store.state.isTodayOpen ? today() : Math.round(store.state.day));
  const grownPlants = (): Plant[] => {
    const { garden, isTodayOpen } = store.state;
    const beds = isTodayOpen ? garden.beds : bedsShownWith(garden, currentBed(store.state));
    const shown = new Set(beds.map(({ id }) => id));
    const grown = garden.plantings.filter(
      (planting) => shown.has(planting.bedId) && standsIn(planting, yearOf(shownDay())),
    );
    return [...new Set(grown.map(({ plantId }) => plantId))].map(plantById);
  };
  return {
    findCause: (planting) => {
      store.update({ isPlaying: false });
      void openHelpDialog({
        ...(planting ? { plant: plantById(planting.plantId) } : {}),
        grown: grownPlants(),
      });
    },
    explainWatering: (bed = currentBed(store.state)) => {
      store.update({ isPlaying: false });
      void openWateringDialog(bed, wateringPlan(bed, store.state.garden.plantings, shownDay()));
    },
  };
}
