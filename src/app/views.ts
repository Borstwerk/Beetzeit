import { natureSeasonAt } from '../domain/region';
import { bedSunHours } from '../domain/shade';
import { createMasthead, type MastheadState } from '../ui/masthead';
import { createPanel, type PanelState } from '../ui/panel/panel';
import { PlanView } from '../ui/planView';
import { createStage } from '../ui/stage';
import { createTimeline } from '../ui/timeline';
import { createViewSwitch } from '../ui/viewSwitch';
import { gardenLabel } from '../ui/wording';
import { needsBackup } from './backupReminder';
import type { SceneBeds } from '../scene/bedStands';
import { today } from './clock';
import { EXAMPLE_GARDEN, showsOnlyExample } from './exampleGarden';
import type { Flows } from './flows';
import type { GardenEditor } from './gardenEditor';
import type { Navigation } from './navigating';
import { onlyPlanned } from '../domain/replan';
import { canPlanYear } from './planning';
import { yearToRepeatInto } from './repeating';
import { questionFor } from './reporting';
import type { AppState } from './state';

const NO_3D_NOTICE = 'Dein Browser kann das Beet nicht in 3D zeigen. Der Plan funktioniert trotzdem.';

interface Views {
  readonly elements: readonly HTMLElement[];
  /** Hierhin kommt das 3D-Bild. */
  readonly canvasHost: HTMLElement;
  render(state: AppState, beds: SceneBeds): void;
}

/** Alle Teile der Oberfläche. Gezeichnet wird immer aus dem Zustand, Änderungen melden sie nur. */
export function createViews(editor: GardenEditor, navigation: Navigation, flows: Flows): Views {
  const masthead = createMasthead({
    onSelectBed: navigation.switchBed,
    onChangeYear: navigation.changeYear,
    onUndo: () => {
      editor.undo();
    },
    onRedo: () => {
      editor.redo();
    },
    onOpenGarden: flows.openGarden,
  });
  const timeline = createTimeline({ onScrub: navigation.goToDay, onTogglePlay: navigation.togglePlay });
  const panel = createPanel(flows.panelActions);
  const plan = new PlanView({
    onSelect: navigation.select,
    onPickArea: (area) => {
      navigation.pickArea(area);
    },
  });
  const viewSwitch = createViewSwitch(navigation.changeView, () => {
    navigation.showToday(true);
  });
  const stage = createStage(plan.element, viewSwitch.element);

  return {
    elements: [masthead.element, stage.element, timeline.element, panel.element],
    canvasHost: stage.canvasHost,
    render(state, beds) {
      const { group, current } = beds;
      const { day, view, selectedId, area, isMoving, isPlaying, is3DAvailable } = state;
      stage.update({
        view,
        day,
        season: natureSeasonAt(current.region, day).season,
        bedNames: group.members.map(({ bed }) => bed.name),
      });
      masthead.update(mastheadState(state, beds));
      timeline.update({ group, day, isPlaying, selectedId });
      plan.update({ bedYear: current, day, selectedId, area, isMoving });
      panel.update(panelState(state, beds));
      viewSwitch.update(view, is3DAvailable, gardenLabel(current.bed, state.garden));
    },
  };
}

function mastheadState(state: AppState, { current }: SceneBeds): MastheadState {
  return {
    beds: state.garden.beds,
    bedId: current.bed.id,
    year: current.year,
    canUndo: state.undoable.length > 0,
    canRedo: state.redoable.length > 0,
    notice: [state.is3DAvailable ? '' : NO_3D_NOTICE, state.storageProblem].filter(Boolean).join(' '),
  };
}

function panelState(state: AppState, { group, current }: SceneBeds): PanelState {
  const { garden, day, view, selectedId, area, isMoving, is3DAvailable, hour } = state;
  const isExample = garden === EXAMPLE_GARDEN;
  const siteBeds = (): PanelState['site'] => ({
    beds: garden.beds.map((bed) => ({ bed, sunHours: bedSunHours(garden, bed) })),
    things: garden.site?.things ?? [],
    region: current.region,
    hour,
  });
  return {
    garden,
    group,
    bedYear: current,
    day,
    today: today(),
    selectedId,
    area,
    isMoving,
    isSoilView: view === 'soil',
    site: view === 'site' ? siteBeds() : undefined,
    canShowSoil: is3DAvailable && view !== 'soil' && current.soilLayers.length > 0,
    canSavePicture: is3DAvailable && view !== 'plan',
    canWatchFilm: is3DAvailable && group.events.length > 0,
    isExample,
    hasOwnBed: !showsOnlyExample(garden),
    weather: isExample ? undefined : state.weather,
    needsBackup: needsBackup(state),
    question: isExample ? undefined : questionFor(state, current.year),
    repeatInto: yearToRepeatInto(garden, current.year),
    canFillBed: !isExample && canPlanYear(current.year),
    canReplanBed: !isExample && onlyPlanned(garden, current.bed.id, current.year, today()).length > 0,
  };
}
