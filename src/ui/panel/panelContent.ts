import { choreId, gardenChoresBetween, overdueGardenChores } from '../../domain/chores';
import { notesOf } from '../../domain/gardenNotes';
import { overdueEvents } from '../../domain/progress';
import { natureSeasonAt } from '../../domain/region';
import { eventsBetween, standsOn } from '../../domain/season';
import type { Area, GardenDay, Planting } from '../../domain/types';
import { phaseText } from '../wording';
import { seasonOverview } from './overview';
import type { PanelActions, PanelState } from './panel';
import { plantDetails } from './plantDetails';
import type { PlantPicker } from './plantPicker';
import { siteOverview, type SiteState } from './siteOverview';
import { soilOverview } from './soilOverview';

const LOOK_AHEAD_DAYS = 14;

interface Content {
  /** Ändert sich genau dann, wenn neu gezeichnet werden muss. */
  readonly key: string;
  readonly render: () => HTMLElement[];
}

/** Was die Seitenleiste zeigt: das Gewählte, sonst einen Überblick über den Tag. */
export function contentFor(state: PanelState, actions: PanelActions, picker: PlantPicker): Content {
  const { bedYear, area, site, selectedId } = state;
  const day = Math.round(state.day);
  if (site) return siteContent(actions, site, day);
  const selected = bedYear.plantings.find((planting) => planting.id === selectedId);
  if (selected) return plantContent(state, actions, selected, day);
  if (area) return pickerContent(state, picker, area, day);
  const present = state.group.plantings.filter((planting) => standsOn(planting, day));
  return state.isSoilView
    ? soilContent(state, actions, present)
    : seasonContent(state, actions, present, day);
}

function siteContent(actions: PanelActions, site: SiteState, day: GardenDay): Content {
  return { key: keyOf('site', day), render: () => siteOverview(actions, site, day) };
}

function plantContent(state: PanelState, actions: PanelActions, planting: Planting, day: GardenDay): Content {
  const phase = phaseText(planting, day, state.bedYear.region);
  return {
    key: keyOf('plant', planting.id, phase, state.today, state.isMoving, state.canShowSoil),
    render: () => plantDetails(actions, state, planting, phase),
  };
}

function pickerContent(
  { garden, bedYear: { bed, region } }: PanelState,
  picker: PlantPicker,
  area: Area,
  day: GardenDay,
): Content {
  return {
    key: keyOf('picker', day, area.x, area.y, area.w, area.h),
    render: () => picker.render({ garden, bed, area, day, region }),
  };
}

function soilContent(state: PanelState, actions: PanelActions, present: readonly Planting[]): Content {
  return { key: keyOf('soil', idsOf(present)), render: () => soilOverview(actions, state, present) };
}

function seasonContent(
  state: PanelState,
  actions: PanelActions,
  present: readonly Planting[],
  day: GardenDay,
): Content {
  const { allPlantings, events, region } = state.group;
  const upcoming = eventsBetween(events, day, day + LOOK_AHEAD_DAYS);
  const overdue = overdueEvents(allPlantings, Math.min(day, state.today), state.today, region);
  const scope = { garden: state.garden, beds: state.group.members.map(({ bed }) => bed), region };
  const otherUpcoming = gardenChoresBetween(scope, day, day + LOOK_AHEAD_DAYS);
  const otherOverdue = overdueGardenChores(scope, Math.min(day, state.today), state.today);
  const nature = natureSeasonAt(region, day);
  const tasks = [
    ...[...overdue, ...upcoming].map((event) => `${event.day}${event.planting.id}`),
    ...[...otherOverdue, ...otherUpcoming].map((chore) => `${chore.day}${choreId(chore)}`),
  ];
  return {
    key: keyOf(
      'season',
      state.isExample,
      state.hasOwnBed,
      JSON.stringify(state.weather),
      state.canFillBed,
      state.canSavePicture,
      state.needsBackup,
      nature.start,
      state.question?.name,
      idsOf(present),
      JSON.stringify(notesOf(state.garden)),
      state.today,
      overdue.length + otherOverdue.length,
      tasks.join(),
    ),
    render: () =>
      seasonOverview(actions, state, { present, overdue, upcoming, otherOverdue, otherUpcoming, nature }),
  };
}

function idsOf(plantings: readonly Planting[]): string {
  return plantings.map(({ id }) => id).join();
}

function keyOf(topic: string, ...details: readonly (string | number | boolean | undefined)[]): string {
  return [topic, ...details].join('|');
}
