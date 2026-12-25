import { bedsShownWith } from '../domain/bedGroup';
import { plantById } from '../domain/catalog';
import { yearOf } from '../domain/calendar';
import { standsIn } from '../domain/season';
import type { Plant, Planting } from '../domain/types';
import { wateringPlan } from '../domain/watering';
import { openHelpDialog } from '../ui/dialogs/helpDialog';
import { openWateringDialog } from '../ui/dialogs/wateringDialog';
import { currentBed, type Store } from './state';

export interface Helping {
  /** Einer Pflanze geht es nicht gut. Ohne Angabe geht es um alles, was im Bild wächst. */
  readonly findCause: (planting?: Planting) => void;
  readonly explainWatering: () => void;
}

export function createHelping(store: Store): Helping {
  const grownPlants = (): Plant[] => {
    const { garden, day } = store.state;
    const shown = new Set(bedsShownWith(garden, currentBed(store.state)).map(({ id }) => id));
    const grown = garden.plantings.filter(
      (planting) => shown.has(planting.bedId) && standsIn(planting, yearOf(day)),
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
    explainWatering: () => {
      store.update({ isPlaying: false });
      const { garden, day } = store.state;
      const bed = currentBed(store.state);
      void openWateringDialog(bed.name, bed.kind, wateringPlan(bed, garden.plantings, Math.round(day)));
    },
  };
}
