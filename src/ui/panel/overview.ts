import { yearOf } from '../../domain/calendar';
import { familyOf, plantById } from '../../domain/catalog';
import { isLocal, type CurrentSeason } from '../../domain/region';
import type { Planting } from '../../domain/types';
import { button, h, swatch } from '../dom';
import { FRESH_SOIL_IN_POTS, whereText } from '../wording';
import { helpSection, journalSection, printSection } from './helperSections';
import {
  backupSection,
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
  const { garden, group, bedYear, today, isExample, canFillBed, repeatInto, needsBackup, question } = state;
  const { plantings, year } = bedYear;
  // Aufgaben gelten für alles im Bild, das Bepflanzen nur für den gewählten Topf.
  const chosen = group.members.length > 1 ? `„${bedYear.bed.name}“` : undefined;
  // Was noch vom Vorjahr steht, ist kein Plan für dieses Jahr.
  const isUnplanned = plantings.every((planting) => yearOf(planting.from) < year);
  const isPlaceKnown = isLocal(bedYear.region);
  const place = regionSection(actions, bedYear.region, nature, state.weather);
  return [
    ...(state.hasOwnBed ? [] : [invitation(actions)]),
    ...(state.weather && year === yearOf(today) ? weatherSection(state.weather, garden, today) : []),
    ...(repeatInto === year ? [repeatOffer(actions, repeatInto)] : []),
    ...(canFillBed && isUnplanned ? [planOffer(actions, chosen)] : []),
    // Der Ort ist die einzige Einstellung. Solange er fehlt, steht er oben, danach stört er nicht mehr.
    ...(isPlaceKnown ? [] : [place]),
    ...(chores.overdue.length + chores.otherOverdue.length > 0
      ? [overdueSection(actions, chores, { garden, today, region: bedYear.region }, group)]
      : []),
    ...(group.plantings.length + chores.otherUpcoming.length > 0
      ? [upcomingSection(actions, chores, group, isExample)]
      : []),
    ...(needsBackup ? [backupSection(actions)] : []),
    ...(question ? [questionSection(actions, question)] : []),
    presentSection(actions, group, present, `Gerade ${whereText(group)}`),
    ...(group.plantings.length ? [helpSection(actions, state.hasOwnBed)] : []),
    ...(isExample ? [] : [journalSection(actions, garden)]),
    ...(group.plantings.length ? [printSection(actions, state.canSavePicture)] : []),
    ...(repeatInto !== undefined && repeatInto > year ? [nextYearSection(actions, repeatInto)] : []),
    ...(isPlaceKnown ? [place] : []),
    ...(canFillBed && !isUnplanned
      ? [
          h(
            'div',
            {},
            button(
              chosen ? `${chosen} füllen lassen` : 'Freie Stellen füllen lassen',
              'plain-button',
              actions.onFillBed,
            ),
          ),
        ]
      : []),
  ];
}

/** Erklärt die Bodenschichten und die Farben darin. */
export function soilOverview(
  actions: PanelActions,
  { group, bedYear }: PanelState,
  present: readonly Planting[],
): HTMLElement[] {
  const { bed, soilLayers, year } = bedYear;
  if (bed.kind === 'pot') {
    return [
      h('section', {}, h('h2', {}, 'Im Topf ist die Erde jedes Jahr neu'), h('p', {}, FRESH_SOIL_IN_POTS)),
      presentSection(actions, group, present, `Gerade ${whereText(group)}`),
    ];
  }
  if (soilLayers.length === 0) {
    return [
      h(
        'section',
        {},
        h('h2', {}, 'Der Boden kennt noch keine Vorjahre'),
        h(
          'p',
          {},
          `Geh oben auf ${year - 1} zurück und trage ein, was damals in diesem Beet stand. ` +
            'Danach siehst du hier, welche Plätze eine Pause brauchen.',
        ),
      ),
    ];
  }
  const families = new Map(
    soilLayers
      .flatMap((layer) => layer.plantings)
      .map(({ plantId }) => {
        const family = familyOf(plantById(plantId));
        return [family.name, family] as const;
      }),
  );
  return [
    h(
      'section',
      {},
      h('h2', {}, 'Was der Boden noch weiß'),
      h(
        'p',
        {},
        'Jede Schicht ist ein Jahr. Pflanzen einer Familie teilen Krankheiten, die im Boden überdauern. ' +
          'Wähle eine Pflanze und sieh nach, ob ihr Platz frei ist.',
      ),
    ),
    presentSection(actions, group, present, 'Pflanze wählen'),
    h(
      'section',
      {},
      h('h2', {}, 'Farben der Familien'),
      h(
        'ul',
        { class: 'legend' },
        ...[...families.values()].map((family) => h('li', {}, swatch(family.color), family.name)),
      ),
    ),
  ];
}
