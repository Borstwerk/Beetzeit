import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import './styles.css';
import { dayOf, formatDay } from '../domain/calendar';
import { seasonEvents } from '../domain/season';
import { h } from '../ui/dom';
import { createPanel } from '../ui/panel';
import { createPlanView } from '../ui/planView';
import { createTimeline } from '../ui/timeline';
import { createViewSwitch } from '../ui/viewSwitch';
import { DEMO_BED, DEMO_HISTORY, DEMO_LATITUDE, DEMO_PLANTINGS, DEMO_YEAR } from './demoGarden';
import { Playback } from './playback';
import { Store, type AppState } from './state';

const FIRST_DAY = dayOf(1, 3);
const LAST_DAY = dayOf(30, 11);
const OPENING_DAY = dayOf(5, 7);
const NO_3D_NOTICE = 'Dein Browser kann das Beet nicht in 3D zeigen. Der Plan funktioniert trotzdem.';

const store = new Store({
  day: OPENING_DAY,
  view: 'garden',
  selectedId: undefined,
  isPlaying: false,
  is3DAvailable: true,
});
const events = seasonEvents(DEMO_PLANTINGS);

const playback = new Playback(
  () => store.state.day,
  LAST_DAY,
  (day) => {
    store.update({ day });
  },
  () => {
    store.update({ isPlaying: false });
  },
);

function select(selectedId: string | undefined): void {
  store.update({ selectedId });
}

function togglePlay(): void {
  const { isPlaying, day } = store.state;
  store.update({ isPlaying: !isPlaying, day: !isPlaying && day >= LAST_DAY ? FIRST_DAY : day });
}

const timeline = createTimeline({
  plantings: DEMO_PLANTINGS,
  events,
  firstDay: FIRST_DAY,
  lastDay: LAST_DAY,
  onScrub: (day) => {
    store.update({ day, isPlaying: false });
  },
  onTogglePlay: togglePlay,
});
const panel = createPanel({
  plantings: DEMO_PLANTINGS,
  history: DEMO_HISTORY,
  events,
  onSelect: select,
  onShowSoil: () => {
    store.update({ view: 'soil' });
  },
});
const planView = createPlanView(DEMO_BED, DEMO_PLANTINGS, select);
const viewSwitch = createViewSwitch((view) => {
  store.update({ view });
});
const datePlate = h('p', { class: 'date-plate' });
const notice = h('p', { class: 'notice', attributes: { role: 'status' } });
const canvasHost = h('div', {
  class: 'canvas-host',
  attributes: {
    role: 'img',
    'aria-label': `${DEMO_BED.name} in 3D. Die Ansicht „Plan“ zeigt dasselbe als Liste.`,
  },
});
const stage = h('main', { class: 'stage' }, canvasHost, planView.element, datePlate, viewSwitch.element);

document
  .querySelector('#app')
  ?.append(
    h(
      'header',
      { class: 'masthead' },
      h('h1', {}, 'Beetzeit'),
      h('p', {}, `${DEMO_BED.name}, ${DEMO_YEAR}`),
      h('p', { class: 'quiet' }, 'Beispielgarten'),
      notice,
    ),
    stage,
    timeline.element,
    panel.element,
  );

function render(state: AppState): void {
  datePlate.textContent = formatDay(state.day);
  stage.dataset.view = state.view;
  timeline.update(state.day, state.isPlaying, state.selectedId);
  panel.update({
    day: state.day,
    selectedId: state.selectedId,
    isSoilView: state.view === 'soil',
    canShowSoil: state.is3DAvailable && state.view !== 'soil',
  });
  planView.update(state.day, state.selectedId);
  viewSwitch.update(state.view, state.is3DAvailable);
  notice.textContent = state.is3DAvailable ? '' : NO_3D_NOTICE;
}

store.subscribe((state, previous) => {
  render(state);
  if (state.isPlaying !== previous.isPlaying) {
    if (state.isPlaying) playback.start();
    else playback.stop();
  }
});
render(store.state);
void startScene();

/** Lädt die 3D-Ansicht nach. Gelingt das nicht, bleibt der Plan als vollwertige Ansicht. */
async function startScene(): Promise<void> {
  try {
    const [{ GardenScene }] = await Promise.all([
      import('../scene/gardenScene'),
      // Die Bodenschichten werden mit dieser Schrift bemalt.
      document.fonts.load('600 54px "Barlow Semi Condensed"'),
    ]);
    const scene = new GardenScene({
      container: canvasHost,
      bed: DEMO_BED,
      plantings: DEMO_PLANTINGS,
      history: DEMO_HISTORY,
      latitude: DEMO_LATITUDE,
      onSelect: select,
    });
    scene.setDay(store.state.day);
    store.subscribe((state, previous) => {
      if (state.day !== previous.day) scene.setDay(state.day);
      if (state.selectedId !== previous.selectedId) {
        scene.select(DEMO_PLANTINGS.find((planting) => planting.id === state.selectedId));
      }
      if (state.view !== previous.view && state.view !== 'plan') scene.setView(state.view);
    });
  } catch (error) {
    console.error('3D-Ansicht nicht verfügbar', error);
    store.update({ view: 'plan', is3DAvailable: false });
  }
}
