import type { PanelActions } from '../ui/panel/panel';
import { createArranging } from './arranging';
import { createBackingUp, type BackingUp } from './backingUp';
import { createBedManaging, type BedManaging } from './bedManaging';
import { createBefriending } from './befriending';
import { createCooking } from './cooking';
import type { Announce, GardenEditor } from './gardenEditor';
import { createGardenMenu } from './gardenMenu';
import { createGuiding } from './guiding';
import { createHelping } from './helping';
import { createJournaling, type Journaling } from './journaling';
import { createGoingAway } from './goingAway';
import type { Navigation } from './navigating';
import { createOwnPlanting } from './ownPlanting';
import { createOwnTasks } from './ownTasking';
import type { PhotoStore } from './photoStore';
import { createPassingOn } from './passingOn';
import { createPictureSaving, type TakePicture } from './pictureSaving';
import { createPlanning } from './planning';
import { createPresenting, type Presenting } from './presenting';
import { createPrinting } from './printing';
import { createRegionChoice } from './regionChoice';
import { createReminding } from './reminding';
import { createRepeating } from './repeating';
import { createReporting } from './reporting';
import { createSeedKeeping } from './seedKeeping';
import type { Store } from './state';
import { createTouring } from './touring';
import { createVarietyChoosing } from './varietyChoosing';
import { createWeatherSwitch } from './weatherReporting';

export interface Flows {
  /** „Mein Garten“ im Kopf der Seite. */
  readonly openGarden: () => void;
  /** Beim Start: Ist der Garten ein Geschenk, wird er jetzt ausgepackt. */
  readonly welcome: () => void;
  /** Alles, was sich in der Seitenleiste anstoßen lässt. */
  readonly panelActions: PanelActions;
}

/** Was die Abläufe außer dem Garten brauchen. */
interface Surroundings {
  readonly navigation: Navigation;
  readonly photos: PhotoStore;
  readonly announce: Announce;
  readonly takePicture: TakePicture;
}

/** Stellt alle Abläufe zusammen und verbindet sie mit den Knöpfen, die sie starten. */
export function createFlows(
  store: Store,
  editor: GardenEditor,
  { navigation, photos, announce, takePicture }: Surroundings,
): Flows {
  const { presenting, beds } = createBedFlows(store, editor, announce);
  const backups = createBackingUp(store, editor, photos, announce);
  const passingOn = createPassingOn(store, editor, { photos, presenting, announce });
  const ownPlants = createOwnPlanting(store, editor);
  const arrangeGarden = createArranging(store, editor);
  const helping = createHelping(store);
  const ownTasks = createOwnTasks(store, editor);
  const showGuide = createGuiding(store, editor, navigation);
  const reporting = createReporting(store, editor, announce);

  return {
    openGarden: createGardenMenu(store, editor, {
      beds,
      ownPlants,
      backups,
      arrangeGarden,
      openSeeds: createSeedKeeping(store, editor),
      ...passingOn.menu,
    }),
    welcome: passingOn.welcome,
    panelActions: {
      ...navigating(navigation),
      onChangeHour: (hour) => {
        store.update({ hour });
      },
      onOpenTask: (task) => {
        if (task.kind === 'own') ownTasks.edit(task);
        else showGuide(task);
      },
      onOpenOwnTasks: ownTasks.open,
      ...editing(editor),
      onCreatePlant: ownPlants.create,
      onChooseVariety: createVarietyChoosing(store, editor),
      onNewBed: beds.create,
      onTour: createTouring(store, navigation, beds.create),
      onArrangeGarden: arrangeGarden,
      ...securing(store, backups),
      ...createPlanning(store, editor, presenting),
      onWatchFilm: presenting.watch,
      ...passingOn.panelActions,
      onRepeatInto: createRepeating(store, editor, presenting),
      ...takingAlong(store, takePicture, announce),
      ...remembering(store, editor, createJournaling(store, editor, photos, announce)),
      onFindCause: helping.findCause,
      onExplainWatering: helping.explainWatering,
      onCook: createCooking(store),
      onChooseRegion: createRegionChoice(store, announce),
      ...createWeatherSwitch(store),
      onConfirmSeason: reporting.confirm,
      onForgetSeason: reporting.forgetLast,
    },
  };
}

/** Ein neues Beet endet im Film, und der Film des Beispiels führt zum neuen Beet. */
function createBedFlows(
  store: Store,
  editor: GardenEditor,
  announce: Announce,
): { readonly presenting: Presenting; readonly beds: BedManaging } {
  const createBed = (): void => {
    beds.create();
  };
  const presenting = createPresenting(store, createBed, announce);
  const beds = createBedManaging(store, editor, presenting);
  return { presenting, beds };
}

/** Was nur ändert, was zu sehen ist. */
function navigating(
  navigation: Navigation,
): Pick<PanelActions, 'onSelect' | 'onSelectBed' | 'onMove' | 'onCancelPick' | 'onShowSoil'> {
  return {
    onSelect: navigation.select,
    onSelectBed: navigation.openBed,
    onMove: navigation.setMoving,
    onCancelPick: () => {
      navigation.select();
    },
    onShowSoil: () => {
      navigation.changeView('soil');
    },
  };
}

/** Was Beetzeit zum Mitnehmen ausgibt: auf Papier, als Bild oder für den Kalender. */
function takingAlong(
  store: Store,
  takePicture: TakePicture,
  announce: Announce,
): Pick<PanelActions, 'onPrint' | 'onSavePicture' | 'onRemind' | 'onGoAway'> {
  return {
    onPrint: createPrinting(store),
    onSavePicture: createPictureSaving(store, takePicture, announce),
    onRemind: createReminding(store, announce),
    onGoAway: createGoingAway(store),
  };
}

/** Was man mit einzelnen Pflanzen erlebt. */
function remembering(
  store: Store,
  editor: GardenEditor,
  { write, open }: Journaling,
): Pick<PanelActions, 'onName' | 'onVisit' | 'onWriteEntry' | 'onOpenJournal'> {
  return { ...createBefriending(store, editor, write), onWriteEntry: write, onOpenJournal: open };
}

function securing(store: Store, backups: BackingUp): Pick<PanelActions, 'onBackUp' | 'onPostponeBackup'> {
  return {
    onBackUp: backups.backUp,
    onPostponeBackup: () => {
      store.update({ unsecuredChanges: 0 });
    },
  };
}

/** Was sich an Pflanzungen und Aufgaben direkt ändern lässt, ohne einen Dialog dazwischen. */
function editing(
  editor: GardenEditor,
): Pick<PanelActions, 'onSetDone' | 'onPlant' | 'onChange' | 'onRemove' | 'onLose'> {
  return {
    onSetDone: (task, done) => {
      editor.setDone(task, done);
    },
    onPlant: (planting) => {
      editor.plant(planting);
    },
    onChange: (planting) => editor.changePlanting(planting),
    onLose: (planting) => {
      editor.losePlanting(planting);
    },
    onRemove: (planting) => {
      editor.removePlanting(planting);
    },
  };
}
