import { yearOf } from '../../domain/calendar';
import { notesOf } from '../../domain/gardenNotes';
import { isLocal, type CurrentSeason } from '../../domain/region';
import type { Planting } from '../../domain/types';
import { onlyShown } from '../dom';
import { whereText } from '../wording';
import {
  filmSection,
  helpSection,
  journalSection,
  kitchenSection,
  notesSection,
  printSection,
} from './helperSections';
import {
  backupSection,
  changePlanSection,
  invitation,
  nextYearSection,
  planOffer,
  questionSection,
  repeatOffer,
} from './offers';
import type { PanelActions, PanelState } from './panel';
import { presentSection } from './presentSection';
import { regionSection } from './regionSection';
import { overdueSection, upcomingSection, type DueTasks } from './taskSections';
import { weatherSection } from './weatherSection';

/** Was sich mit dem gezeigten Tag ändert. */
interface Today extends DueTasks {
  readonly present: readonly Planting[];
  readonly nature: CurrentSeason;
}

/** Was steht im Beet, und was ist in nächster Zeit zu tun? */
export function seasonOverview(
  actions: PanelActions,
  state: PanelState,
  { present, nature, ...chores }: Today,
): HTMLElement[] {
  const {
    garden,
    group,
    bedYear,
    today,
    weather,
    isExample,
    canFillBed,
    canReplanBed,
    repeatInto,
    question,
  } = state;
  const { plantings, year, region } = bedYear;
  // Aufgaben gelten für alles im Bild, das Bepflanzen nur für den gewählten Topf.
  const chosen = group.members.length > 1 ? `„${bedYear.bed.name}“` : undefined;
  // Was noch vom Vorjahr steht, ist kein Plan für dieses Jahr.
  const isUnplanned = plantings.every((planting) => yearOf(planting.from) < year);
  const isPlanted = group.plantings.length > 0;
  const isPlaceKnown = isLocal(region);
  const place = regionSection(actions, region, nature, weather);
  return onlyShown(
    !state.hasOwnBed && invitation(actions, state.canWatchFilm),
    // Gilt für heute, auch wenn im Herbst schon das nächste Jahr zu sehen ist.
    weather && weatherSection(weather, garden, today),
    repeatInto === year && repeatOffer(actions, repeatInto),
    canFillBed && isUnplanned && planOffer(actions, chosen),
    // Der Ort ist die einzige Einstellung. Solange er fehlt, steht er oben, danach stört er nicht mehr.
    !isPlaceKnown && place,
    chores.overdue.length + chores.otherOverdue.length > 0 &&
      overdueSection(actions, chores, { garden, today, region }, group),
    (isPlanted || chores.otherUpcoming.length > 0) && upcomingSection(actions, chores, group, isExample),
    state.needsBackup && backupSection(actions),
    question && questionSection(actions, question),
    presentSection(actions, group, present, `Gerade ${whereText(group)}`),
    notesSection(actions, notesOf(garden), bedYear.bed.id),
    canFillBed && !isUnplanned && changePlanSection(actions, { year, chosen, canReplan: canReplanBed }),
    isPlanted && kitchenSection(actions),
    isPlanted && helpSection(actions, state.hasOwnBed),
    state.hasOwnBed && state.canWatchFilm && filmSection(actions, year),
    !isExample && journalSection(actions, garden),
    isPlanted && printSection(actions, state.canSavePicture),
    repeatInto !== undefined && repeatInto > year && nextYearSection(actions, repeatInto),
    isPlaceKnown && place,
  );
}
