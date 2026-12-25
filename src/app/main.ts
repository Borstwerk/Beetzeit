import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import './styles.css';
import { bedYear, type BedYear } from '../domain/bedYear';
import { catchUpFor } from '../domain/catchUp';
import { DAYS_PER_YEAR, formatDay, gardenDay, yearOf } from '../domain/calendar';
import { natureSeasonAt } from '../domain/region';
import { regionInYear } from '../domain/seasonReports';
import { occupantsOf } from '../domain/garden';
import { gapAround } from '../domain/schedule';
import type { Task } from '../domain/season';
import type { Area, GardenDay } from '../domain/types';
import { openGuideDialog } from '../ui/dialogs/guideDialog';
import { h } from '../ui/dom';
import { createMasthead } from '../ui/masthead';
import { createPanel } from '../ui/panel/panel';
import { createPlanView } from '../ui/planView';
import { createTimeline } from '../ui/timeline';
import { createToast } from '../ui/toast';
import { createViewSwitch } from '../ui/viewSwitch';
import { connectBackupReminder, loadUnsecuredChanges, needsBackup } from './backupReminder';
import { today } from './clock';
import { EXAMPLE_GARDEN } from './exampleGarden';
import { GardenEditor, NOTHING_PICKED } from './gardenEditor';
import { createGardenMenu } from './gardenMenu';
import { canPlanYear, createPlanning } from './planning';
import { Playback } from './playback';
import { createRegionChoice, loadRegion } from './regionChoice';
import { createReporting, loadReports, questionFor } from './reporting';
import { connectSaving, loadGarden } from './saving';
import { startScene } from './sceneHost';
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
  unsecuredChanges: loadUnsecuredChanges(garden),
  storageProblem: loaded.problem,
});

const toast = createToast(() => {
  editor.undo();
});
const editor = new GardenEditor(store, toast.show);
const menu = createGardenMenu(store, editor, toast.show);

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

function select(selectedId: string | undefined): void {
  store.update({ ...NOTHING_PICKED, selectedId });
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
  const answer = await openGuideDialog(task, currentBed(store.state).kind, missed);
  if (answer === 'restart') editor.restart(task);
  if (answer === 'remove') editor.removePlantings(task.plantings);
  if (answer === 'show') store.update({ ...NOTHING_PICKED, selectedId: task.plantings[0].id, day: task.day });
}

/** Eine freie Stelle wurde gewählt: Pflanze suchen oder die gewählte Pflanzung dorthin setzen. */
function pickArea(area: Area): void {
  if (store.state.isMoving) {
    editor.moveSelectedTo(area);
    return;
  }
  store.update({ ...NOTHING_PICKED, area, isPlaying: false, day: Math.round(store.state.day) });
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
    store.update({ ...NOTHING_PICKED, bedId });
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
  onSelect: select,
  onShowGuide: (task) => void showGuide(task),
  onSetDone: (task, done) => {
    editor.setDone(task, done);
  },
  onShowSoil: () => {
    store.update({ view: 'soil' });
  },
  onNewBed: menu.createBed,
  onBackUp: menu.backUp,
  onPostponeBackup: () => {
    store.update({ unsecuredChanges: 0 });
  },
  onFillBed: createPlanning(store, editor),
  onChooseRegion: createRegionChoice(store, toast.show),
  onConfirmSeason: reporting.confirm,
  onForgetSeason: reporting.forgetLast,
  onPlant: (planting) => {
    editor.plant(planting);
  },
  onCancelPick: () => {
    select(undefined);
  },
  onChange: (planting) => editor.changePlanting(planting),
  onRemove: (planting) => {
    editor.removePlanting(planting);
  },
  onMove: (isMoving) => {
    store.update({ isMoving, isPlaying: false, ...(isMoving ? { view: 'plan' } : {}) });
  },
});
const planView = createPlanView({ onSelect: select, onPickArea: pickArea });
const viewSwitch = createViewSwitch((view) => {
  store.update({ view });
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

/** Beet und Jahr aus dem Zustand. Bleibt dasselbe Objekt, solange sich daran nichts ändert. */
function createBedYearView(): (state: AppState) => BedYear {
  let shown: (Pick<AppState, 'garden' | 'region' | 'reports'> & { view: BedYear }) | undefined;
  return (state) => {
    const bed = currentBed(state);
    const { garden, region, reports } = state;
    const year = yearOf(state.day);
    const isSame =
      shown?.garden === garden &&
      shown.view.bed === bed &&
      shown.view.year === year &&
      shown.region === region &&
      shown.reports === reports;
    if (!shown || !isSame) {
      const view = bedYear(garden, bed, year, regionInYear(region, reports, year));
      shown = { garden, region, reports, view };
    }
    return shown.view;
  };
}
const viewBedYear = createBedYearView();

function render(state: AppState): void {
  const current = viewBedYear(state);
  const { day, view, selectedId, area, isMoving, isPlaying, is3DAvailable } = state;
  plateDay.textContent = formatDay(day);
  plateSeason.textContent = natureSeasonAt(current.region, day).season.name;
  canvasHost.setAttribute(
    'aria-label',
    `${current.bed.name} in 3D. Die Ansicht „Plan“ lässt sich auch mit der Tastatur bedienen.`,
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
  timeline.update({ bedYear: current, day, isPlaying, selectedId });
  planView.update({ bedYear: current, day, selectedId, area, isMoving });
  panel.update({
    garden: state.garden,
    bedYear: current,
    day,
    today: today(),
    selectedId,
    area,
    isMoving,
    isSoilView: view === 'soil',
    canShowSoil: is3DAvailable && view !== 'soil' && current.soilLayers.length > 0,
    isExample: state.garden === EXAMPLE_GARDEN,
    needsBackup: needsBackup(state),
    question: questionFor(state, current.year),
    canFillBed: state.garden !== EXAMPLE_GARDEN && canPlanYear(current.year),
  });
  viewSwitch.update(view, is3DAvailable);
}

store.subscribe((state, previous) => {
  render(state);
  if (state.isPlaying === previous.isPlaying) return;
  if (state.isPlaying) playback.start();
  else playback.stop();
});
connectSaving(store);
connectBackupReminder(store);
render(store.state);
void startScene({
  store,
  container: canvasHost,
  viewBedYear,
  onSelect: select,
  onPickCell: ({ x, y }) => {
    pickArea({ x, y, w: 1, h: 1 });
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
