import '@fontsource/figtree/latin-400.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/gabarito/latin-700.css';
import './styles/index.css';
import { bedGroup, bedsShownWith, type BedGroup } from '../domain/bedGroup';
import type { BedYear } from '../domain/bedYear';
import { catchUpFor } from '../domain/catchUp';
import { DAYS_PER_YEAR, formatDay, gardenDay, yearOf } from '../domain/calendar';
import { photoIdsIn } from '../domain/journal';
import { natureSeasonAt } from '../domain/region';
import { regionInYear } from '../domain/seasonReports';
import { occupantsOf } from '../domain/garden';
import { gapAround } from '../domain/schedule';
import { bedSunHours } from '../domain/shade';
import { layoutOf, type GardenLayout } from '../domain/site';
import type { Task } from '../domain/season';
import type { Area, GardenDay } from '../domain/types';
import { openGuideDialog } from '../ui/dialogs/guideDialog';
import { h } from '../ui/dom';
import { createMasthead } from '../ui/masthead';
import { natureColor } from '../ui/natureColors';
import { createPanel } from '../ui/panel/panel';
import { createPlanView } from '../ui/planView';
import { createTimeline } from '../ui/timeline';
import { createToast } from '../ui/toast';
import { SHADOW_HOURS } from '../ui/panel/siteOverview';
import { createViewSwitch } from '../ui/viewSwitch';
import { gardenLabel } from '../ui/wording';
import { createArranging } from './arranging';
import { connectBackupReminder, loadUnsecuredChanges, needsBackup } from './backupReminder';
import { today } from './clock';
import { EXAMPLE_GARDEN } from './exampleGarden';
import { GardenEditor, NOTHING_PICKED } from './gardenEditor';
import { createGardenMenu } from './gardenMenu';
import { createHelping } from './helping';
import { createJournaling } from './journaling';
import { loadShowsLife } from './lifeSetting';
import { createOwnPlanting } from './ownPlanting';
import { PhotoStore } from './photoStore';
import { canPlanYear, createPlanning } from './planning';
import { Playback } from './playback';
import { createReminding } from './reminding';
import { createRepeating, yearToRepeatInto } from './repeating';
import { createPrinting } from './printing';
import { createRegionChoice, loadRegion } from './regionChoice';
import { createReporting, loadReports, questionFor } from './reporting';
import { connectSaving, loadGarden } from './saving';
import { startScene, type ShownBeds } from './sceneHost';
import { Store, currentBed, type AppState } from './state';
import { openingDay } from './openingDay';

const NO_3D_NOTICE = 'Dein Browser kann das Beet nicht in 3D zeigen. Der Plan funktioniert trotzdem.';

const loaded = loadGarden();
const garden = loaded.garden ?? EXAMPLE_GARDEN;
const store = new Store({
  garden,
  undoable: [],
  redoable: [],
  region: loadRegion(),
  reports: loadReports(),
  bedId: garden.beds[0]?.id ?? '',
  day: openingDay(garden),
  view: 'garden',
  ...NOTHING_PICKED,
  isPlaying: false,
  is3DAvailable: true,
  hour: SHADOW_HOURS.usual,
  showsLife: loadShowsLife(),
  unsecuredChanges: loadUnsecuredChanges(garden),
  storageProblem: loaded.problem,
});

const toast = createToast(() => {
  editor.undo();
});
const editor = new GardenEditor(store, toast.show);
const photos = new PhotoStore();
const ownPlanting = createOwnPlanting(store, editor);
const arrangeGarden = createArranging(store, editor);
const menu = createGardenMenu(store, editor, arrangeGarden, ownPlanting, photos, toast.show);
const journaling = createJournaling(store, editor, photos, toast.show);

const helping = createHelping(store);

const playback = new Playback(
  () => store.state.day,
  () => gardenDay(yearOf(store.state.day), DAYS_PER_YEAR),
  (day) => {
    store.update({ day });
  },
  () => {
    store.update({ isPlaying: false });
  },
);

/** Wählt eine Pflanzung samt dem Beet oder Topf, in dem sie steht. */
function select(selectedId: string | undefined, change: Partial<AppState> = {}): void {
  const { garden, bedId } = store.state;
  const planting = garden.plantings.find(({ id }) => id === selectedId);
  store.update({ ...NOTHING_PICKED, selectedId, bedId: planting?.bedId ?? bedId, ...change });
}

/** Geht vom ganzen Garten zu einem Beet. */
function openBed(bedId: string): void {
  store.update({ ...NOTHING_PICKED, bedId, view: 'garden' });
}

/** Erklärt eine Aufgabe. Danach geht es auf Wunsch zur Stelle im Beet, oder Verpasstes wird umgeplant. */
async function showGuide(task: Task): Promise<void> {
  store.update({ isPlaying: false });
  const { garden, region, reports } = store.state;
  const now = today();
  const catchUp = catchUpFor(task, {
    garden,
    today: now,
    region: regionInYear(region, reports, yearOf(now)),
  });
  const missed = catchUp && { catchUp, today: now };
  const answer = await openGuideDialog(task, currentBed(store.state), missed);
  if (answer === 'restart') editor.restart(task);
  if (answer === 'remove') editor.removePlantings(task.plantings);
  if (answer === 'show') select(task.plantings[0].id, { day: task.day });
}

/** Eine freie Stelle wurde gewählt: Pflanze suchen oder die gewählte Pflanzung dorthin setzen. */
function pickArea(area: Area, bedId = currentBed(store.state).id): void {
  if (store.state.isMoving) {
    editor.moveSelectedTo(area, bedId);
    return;
  }
  store.update({ ...NOTHING_PICKED, bedId, area, isPlaying: false, day: Math.round(store.state.day) });
}

/** Wechselt den Tag. Eine gewählte Stelle bleibt es nur, solange sie frei ist. */
function goToDay(day: GardenDay): void {
  const { area, garden, bedId } = store.state;
  const isStillFree = area && gapAround(day, occupantsOf(garden, bedId, area));
  store.update({ day, isPlaying: false, area: isStillFree ? area : undefined });
}

function togglePlay(): void {
  const { isPlaying, day } = store.state;
  const year = yearOf(day);
  const isAtEnd = day >= gardenDay(year, DAYS_PER_YEAR);
  store.update({
    isPlaying: !isPlaying,
    day: !isPlaying && isAtEnd ? gardenDay(year, 1) : Math.round(day),
    area: undefined,
    isMoving: false,
  });
}

const masthead = createMasthead({
  onSelectBed: (bedId) => {
    if (store.state.view === 'site') openBed(bedId);
    else store.update({ ...NOTHING_PICKED, bedId });
  },
  onChangeYear: (step) => {
    goToDay(store.state.day + step * DAYS_PER_YEAR);
  },
  onUndo: () => {
    editor.undo();
  },
  onRedo: () => {
    editor.redo();
  },
  onOpenGarden: menu.open,
});
const timeline = createTimeline({ onScrub: goToDay, onTogglePlay: togglePlay });
const reporting = createReporting(store, editor, toast.show);
const panel = createPanel({
  onSelect: (plantingId) => {
    select(plantingId);
  },
  onShowGuide: (task) => void showGuide(task),
  onSetDone: (task, done) => {
    editor.setDone(task, done);
  },
  onShowSoil: () => {
    store.update({ view: 'soil' });
  },
  onArrangeGarden: arrangeGarden,
  onSelectBed: openBed,
  onChangeHour: (hour) => {
    store.update({ hour });
  },
  onNewBed: menu.createBed,
  onBackUp: menu.backUp,
  onPostponeBackup: () => {
    store.update({ unsecuredChanges: 0 });
  },
  onFillBed: createPlanning(store, editor),
  onPrint: createPrinting(store),
  onRemind: createReminding(store, toast.show),
  onWriteEntry: journaling.write,
  onOpenJournal: journaling.open,
  onFindCause: helping.findCause,
  onExplainWatering: helping.explainWatering,
  onRepeatInto: createRepeating(store, editor),
  onChooseRegion: createRegionChoice(store, toast.show),
  onConfirmSeason: reporting.confirm,
  onForgetSeason: reporting.forgetLast,
  onPlant: (planting) => {
    editor.plant(planting);
  },
  onCancelPick: () => {
    select(undefined);
  },
  onCreatePlant: ownPlanting.create,
  onChange: (planting) => editor.changePlanting(planting),
  onRemove: (planting) => {
    editor.removePlanting(planting);
  },
  onMove: (isMoving) => {
    store.update({ isMoving, isPlaying: false, ...(isMoving ? { view: 'plan' } : {}) });
  },
});
const planView = createPlanView({
  onSelect: (plantingId) => {
    select(plantingId);
  },
  onPickArea: (area) => {
    pickArea(area);
  },
});
const viewSwitch = createViewSwitch((view) => {
  store.update({ view, ...(view === 'site' ? NOTHING_PICKED : {}) });
});
const plateDay = h('span');
const plateSeason = h('span', { class: 'plate-season' });
const datePlate = h('p', { class: 'date-plate' }, plateDay, plateSeason);
const canvasHost = h('div', { class: 'canvas-host', attributes: { role: 'img' } });
const stage = h(
  'main',
  { class: 'stage' },
  canvasHost,
  planView.element,
  datePlate,
  viewSwitch.element,
  toast.element,
);

document.querySelector('#app')?.append(masthead.element, stage, timeline.element, panel.element);

/** Beete und Jahr aus dem Zustand. Die Gruppe bleibt dasselbe Objekt, solange sich daran nichts ändert. */
function createBedsView(): (state: AppState) => ShownBeds {
  let shown:
    | (Pick<AppState, 'garden' | 'region' | 'reports'> & {
        group: BedGroup;
        layout: GardenLayout | undefined;
      })
    | undefined;
  return (state) => {
    const bed = currentBed(state);
    const { garden, region, reports } = state;
    const year = yearOf(state.day);
    const isWholeGarden = state.view === 'site';
    const findCurrent = (group: BedGroup): BedYear | undefined =>
      group.members.find((member) => member.bed === bed);
    const isSame =
      shown?.garden === garden &&
      shown.group.year === year &&
      shown.region === region &&
      shown.reports === reports &&
      (shown.layout !== undefined) === isWholeGarden &&
      findCurrent(shown.group) !== undefined;
    if (!shown || !isSame) {
      const beds = isWholeGarden ? garden.beds : bedsShownWith(garden, bed);
      const group = bedGroup(garden, beds, year, regionInYear(region, reports, year));
      shown = { garden, region, reports, group, layout: isWholeGarden ? layoutOf(garden) : undefined };
    }
    const current = findCurrent(shown.group);
    if (!current) throw new Error('Das gewählte Beet steht immer mit im Bild.');
    return { group: shown.group, current, layout: shown.layout };
  };
}
const viewBeds = createBedsView();

function render(state: AppState): void {
  const { group, current } = viewBeds(state);
  const { day, view, selectedId, area, isMoving, isPlaying, is3DAvailable } = state;
  plateDay.textContent = formatDay(day);
  const { season } = natureSeasonAt(current.region, day);
  plateSeason.textContent = season.name;
  document.documentElement.style.setProperty('--season', natureColor(season));
  canvasHost.setAttribute(
    'aria-label',
    `${group.members.map(({ bed }) => bed.name).join(', ')} in 3D. Die Ansicht „Plan“ lässt sich auch mit der Tastatur bedienen.`,
  );
  stage.dataset.view = view;
  masthead.update({
    beds: state.garden.beds,
    bedId: current.bed.id,
    year: current.year,
    canUndo: state.undoable.length > 0,
    canRedo: state.redoable.length > 0,
    notice: [is3DAvailable ? '' : NO_3D_NOTICE, state.storageProblem].filter(Boolean).join(' '),
  });
  timeline.update({ group, day, isPlaying, selectedId });
  planView.update({ bedYear: current, day, selectedId, area, isMoving });
  panel.update({
    garden: state.garden,
    group,
    bedYear: current,
    day,
    today: today(),
    selectedId,
    area,
    isMoving,
    isSoilView: view === 'soil',
    site:
      view === 'site'
        ? {
            beds: state.garden.beds.map((bed) => ({ bed, sunHours: bedSunHours(state.garden, bed) })),
            hour: state.hour,
          }
        : undefined,
    canShowSoil: is3DAvailable && view !== 'soil' && current.soilLayers.length > 0,
    isExample: state.garden === EXAMPLE_GARDEN,
    needsBackup: needsBackup(state),
    question: questionFor(state, current.year),
    repeatInto: yearToRepeatInto(state.garden, current.year),
    canFillBed: state.garden !== EXAMPLE_GARDEN && canPlanYear(current.year),
  });
  viewSwitch.update(view, is3DAvailable, gardenLabel(current.bed, state.garden));
}

store.subscribe((state, previous) => {
  render(state);
  if (state.isPlaying === previous.isPlaying) return;
  if (state.isPlaying) playback.start();
  else playback.stop();
});
connectSaving(store);
connectBackupReminder(store);
// Beim Start gibt es nichts mehr rückgängig zu machen. Fotos gelöschter Einträge können jetzt weg.
if (loaded.garden) {
  photos.keepOnly(photoIdsIn(loaded.garden)).catch((error: unknown) => {
    console.error('Fotos nicht aufgeräumt', error);
  });
}
render(store.state);
void startScene({
  store,
  container: canvasHost,
  viewBeds,
  onSelect: (plantingId) => {
    select(plantingId);
  },
  onOpenBed: openBed,
  onPickCell: ({ x, y }, bedId) => {
    pickArea({ x, y, w: 1, h: 1 }, bedId);
  },
});

document.addEventListener('keydown', (event) => {
  const isTyping = event.target instanceof HTMLInputElement && event.target.type !== 'range';
  if (!(event.ctrlKey || event.metaKey) || isTyping || document.querySelector('dialog[open]')) return;
  const key = event.key.toLowerCase();
  if (key !== 'z' && key !== 'y') return;
  event.preventDefault();
  if (key === 'y' || event.shiftKey) editor.redo();
  else editor.undo();
});
