import { bedGroup, bedsShownWith, type BedGroup } from '../domain/bedGroup';
import type { BedYear } from '../domain/bedYear';
import { yearOf } from '../domain/calendar';
import { regionInYear } from '../domain/seasonReports';
import { layoutOf, type GardenLayout } from '../domain/site';
import type { SceneBeds } from '../scene/bedStands';
import { currentBed, type AppState } from './state';

/** Was zuletzt zu sehen war und woraus es entstanden ist. */
interface Shown extends Pick<AppState, 'garden' | 'region' | 'reports'> {
  readonly group: BedGroup;
  readonly layout: GardenLayout | undefined;
}

/** Beete und Jahr aus dem Zustand. Die Gruppe bleibt dasselbe Objekt, solange sich daran nichts ändert. */
export function createBedsView(): (state: AppState) => SceneBeds {
  let shown: Shown | undefined;
  return (state) => {
    if (!shown || !isUpToDate(shown, state)) shown = show(state);
    const current = findCurrent(shown.group, state);
    if (!current) throw new Error('Das gewählte Beet steht immer mit im Bild.');
    return { group: shown.group, current, layout: shown.layout };
  };
}

function isUpToDate({ garden, region, reports, group, layout }: Shown, state: AppState): boolean {
  return (
    garden === state.garden &&
    region === state.region &&
    reports === state.reports &&
    group.year === yearOf(state.day) &&
    (layout !== undefined) === (state.view === 'site') &&
    findCurrent(group, state) !== undefined
  );
}

function show(state: AppState): Shown {
  const { garden, region, reports } = state;
  const year = yearOf(state.day);
  const isWholeGarden = state.view === 'site';
  const beds = isWholeGarden ? garden.beds : bedsShownWith(garden, currentBed(state));
  return {
    garden,
    region,
    reports,
    group: bedGroup(garden, beds, year, regionInYear(region, reports, year)),
    layout: isWholeGarden ? layoutOf(garden) : undefined,
  };
}

function findCurrent(group: BedGroup, state: AppState): BedYear | undefined {
  const bed = currentBed(state);
  return group.members.find((member) => member.bed === bed);
}
