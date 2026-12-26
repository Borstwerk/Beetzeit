import type { BedGroup } from '../../domain/bedGroup';
import { formatDay, yearOf } from '../../domain/calendar';
import { familyOf, plantById } from '../../domain/catalog';
import { missedTasks, type Situation } from '../../domain/catchUp';
import { bedIdsOf, type Chore, type GardenChore } from '../../domain/chores';
import { journalOf, latestFirst } from '../../domain/journal';
import { isLocal, type CurrentSeason, type NatureSeason, type Region } from '../../domain/region';
import { soilIssues } from '../../domain/rotation';
import { tasksFrom, type SeasonEvent } from '../../domain/season';
import { groundProblem } from '../../domain/soilDepth';
import type { Garden, GardenDay, JournalEntry, Planting } from '../../domain/types';
import type { WeatherReport } from '../../domain/weather';
import { button, h, swatch, withFocusKey } from '../dom';
import { catchUpNote, treeCatchUp, type CatchUpNote } from '../catchUpText';
import { natureColor } from '../natureColors';
import { FRESH_SOIL_IN_POTS, harvestText, placeText, plantingLabel, springText, whereText } from '../wording';
import { agenda } from './agenda';
import type { PanelActions, PanelState } from './panel';
import { weatherSection } from './weatherSection';

const NO_PLACE_YET =
  'Sag Beetzeit, wo dein Garten liegt. Dann passen die Termine zu deiner Gegend. Mehr musst du nicht einstellen.';
const SUMMARY_LENGTH = 90;
const NEW_PLACES =
  'Beetzeit übernimmt deine Pflanzen und sucht für jede einen Platz, an dem sich der Boden erholt hat.';

/** Was sich mit dem gezeigten Tag ändert. */
interface Today {
  readonly present: readonly Planting[];
  /** Verpasst und noch nicht abgehakt. */
  readonly overdue: readonly SeasonEvent[];
  readonly upcoming: readonly SeasonEvent[];
  readonly otherOverdue: readonly GardenChore[];
  readonly otherUpcoming: readonly GardenChore[];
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

function invitation(actions: PanelActions): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, 'Das ist ein Beispiel'),
    h(
      'p',
      {},
      'Probier es aus, oder leg gleich dein eigenes Beet an. Beetzeit füllt es auf Wunsch fürs ganze Jahr. Ohne Konto, kostenlos.',
    ),
    button('Eigenes Beet anlegen', 'primary-button', actions.onNewBed),
    withFocusKey(button('Zeig mir, wie es geht', 'plain-button', actions.onTour), 'tour'),
  );
}

function planOffer(actions: PanelActions, chosen: string | undefined): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, 'Was isst du gern?'),
    h(
      'p',
      {},
      `Wähle deine Lieblinge, und Beetzeit plant damit ${chosen ? `${chosen} für ` : ''}das ganze Jahr.`,
    ),
    button('Plan vorschlagen lassen', 'primary-button', actions.onFillBed),
  );
}

function repeatOffer(actions: PanelActions, year: number): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, `Wieder wie ${year - 1}?`),
    h('p', {}, NEW_PLACES),
    button(`${year} planen lassen`, 'primary-button', () => {
      actions.onRepeatInto(year);
    }),
  );
}

function nextYearSection(actions: PanelActions, year: number): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, `Schon an ${year} denken`),
    h('p', {}, NEW_PLACES),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button(`${year} planen lassen`, 'plain-button', () => {
          actions.onRepeatInto(year);
        }),
        'next-year',
      ),
    ),
  );
}

function helpSection(actions: PanelActions, hasOwnBed: boolean): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, 'Hilfe'),
    h('p', {}, 'Gelbe Blätter, Schnecken oder nicht sicher, wie viel Wasser? Hier steht, was zu tun ist.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button('Pflanze sieht krank aus', 'plain-button', () => {
          actions.onFindCause();
        }),
        'find-cause',
      ),
      withFocusKey(button('Richtig gießen', 'plain-button', actions.onExplainWatering), 'watering'),
      // Davor steht die Führung schon oben bei der Einladung.
      hasOwnBed && withFocusKey(button('Beetzeit kennenlernen', 'plain-button', actions.onTour), 'tour'),
    ),
  );
}

/** Zeigt den letzten Eintrag, damit man sieht, wie es weiterging. */
function journalSection(actions: PanelActions, garden: Garden): HTMLElement {
  const [latest] = latestFirst(journalOf(garden));
  return h(
    'section',
    {},
    h('h2', {}, 'Tagebuch'),
    h('p', {}, latest ? entrySummary(latest) : 'Halte fest, was du erlebst und erntest, gern mit Fotos.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button('Etwas aufschreiben', 'plain-button', () => {
          actions.onWriteEntry();
        }),
        'write-entry',
      ),
      latest && withFocusKey(button('Alles ansehen', 'plain-button', actions.onOpenJournal), 'journal'),
    ),
  );
}

function entrySummary({ day, plantId, harvest, text }: JournalEntry): string {
  const title = [formatDay(day), plantId && plantById(plantId).name].filter(Boolean).join(', ');
  const details = [harvest && `${harvestText(harvest)} geerntet.`, text].filter(Boolean).join(' ');
  const short = details.length > SUMMARY_LENGTH ? `${details.slice(0, SUMMARY_LENGTH).trimEnd()} …` : details;
  return short ? `${title}: ${short}` : `${title}: ein Foto`;
}

function printSection(actions: PanelActions, canSavePicture: boolean): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, 'Zum Mitnehmen'),
    h('p', {}, 'Einkaufsliste und Beetplan auf Papier, die Termine in deinem Kalender.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(button('Einkaufen und Drucken', 'plain-button', actions.onPrint), 'print'),
      withFocusKey(button('Termine in den Kalender', 'plain-button', actions.onRemind), 'remind'),
      canSavePicture &&
        withFocusKey(button('Bild speichern', 'plain-button', actions.onSavePicture), 'picture'),
    ),
  );
}

function backupSection(actions: PanelActions): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, 'Sichere deinen Garten'),
    h(
      'p',
      {},
      'Du hast viel eingetragen. Das liegt bisher nur in diesem Browser. Als Datei geht es nicht verloren.',
    ),
    h(
      'div',
      { class: 'button-row' },
      button('Als Datei sichern', 'plain-button', actions.onBackUp),
      button('Später', 'plain-button', actions.onPostponeBackup),
    ),
  );
}

/** Die Gegend steckt schon in den Terminen. Hier steht nur, was sie ausmacht. */
function regionSection(
  actions: PanelActions,
  region: Region,
  { season }: CurrentSeason,
  weather: WeatherReport | undefined,
): HTMLElement {
  const { usual } = region;
  return h(
    'section',
    {},
    h('h2', {}, 'Deine Gegend'),
    h('p', { class: 'nature-season' }, swatch(natureColor(season)), h('strong', {}, season.name)),
    h('p', {}, isLocal(region) ? localText(usual ?? region) : NO_PLACE_YET),
    usual && h('p', {}, 'Dieses Jahr rechnet Beetzeit mit dem, was du draußen gesehen hast.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button(isLocal(region) ? 'Ort ändern' : 'Ort wählen', 'plain-button', actions.onChooseRegion),
        'region',
      ),
      usual && button('Doch nicht gesehen', 'plain-button', actions.onForgetSeason),
      isLocal(region) && weather && withFocusKey(weatherButton(actions, weather), 'weather'),
    ),
  );
}

function weatherButton(actions: PanelActions, { kind }: WeatherReport): HTMLElement {
  return kind === 'off'
    ? button('Vor Frost warnen lassen', 'plain-button', actions.onTurnOnWeather)
    : button('Wetter ausschalten', 'plain-button', actions.onTurnOffWeather);
}

function localText(region: Region): string {
  return `${springText(region)} Neue Termine berücksichtigen das schon, du musst nichts weiter tun.`;
}

/** Freiwillig und ohne Fachwissen: Wer nichts sieht oder nicht hinschaut, lässt die Frage einfach stehen. */
function questionSection(actions: PanelActions, season: NatureSeason): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, season.question ?? ''),
    h(
      'p',
      {},
      'Wenn ja, passt Beetzeit deine nächsten Termine an dieses Jahr an. Wenn nicht, lass die Frage einfach stehen.',
    ),
    button('Ja, seit dieser Woche', 'plain-button', () => {
      actions.onConfirmSeason(season);
    }),
  );
}

function overdueSection(
  actions: PanelActions,
  { overdue, otherOverdue }: Pick<Today, 'overdue' | 'otherOverdue'>,
  situation: Situation,
  group: BedGroup,
): HTMLElement {
  const missed = missedTasks(overdue, situation).map(({ catchUp, ...task }) => ({
    task,
    note: catchUpNote(catchUp, situation.today),
    place: placeText(bedIdsOf(task), group),
  }));
  return h(
    'section',
    { class: 'overdue' },
    h('h2', {}, 'Noch offen'),
    h(
      'p',
      { class: 'quiet' },
      'Hak ab, was du schon gemacht hast. Beim Rest steht, ob es noch geht. Tippe darauf, um mehr zu erfahren.',
    ),
    agenda(
      actions,
      byDay([...missed, ...otherOverdue.map((task) => overdueItem(task, situation.today, group))]),
      group.year,
    ),
  );
}

function upcomingSection(
  actions: PanelActions,
  { upcoming, otherUpcoming }: Pick<Today, 'upcoming' | 'otherUpcoming'>,
  group: BedGroup,
  isExample: boolean,
): HTMLElement {
  const items = byDay([...tasksFrom(upcoming), ...otherUpcoming].map((task) => itemFor(task, group)));
  return h(
    'section',
    {},
    h('h2', {}, 'In den nächsten zwei Wochen'),
    items.length > 0 && h('p', { class: 'quiet' }, 'Tippe auf eine Aufgabe, dann siehst du, wie es geht.'),
    items.length > 0
      ? agenda(actions, items, group.year)
      : h('p', { class: 'quiet' }, 'Nichts zu tun. Deine Pflanzen arbeiten für dich.'),
    // Was jemand am Beispiel einträgt, ginge mit dem ersten eigenen Beet verloren.
    !isExample &&
      h(
        'div',
        { class: 'button-row' },
        withFocusKey(button('Eigene Aufgaben', 'plain-button', actions.onOpenOwnTasks), 'own-tasks'),
      ),
  );
}

interface PlacedTask {
  readonly task: Chore;
  readonly place: string;
  readonly note?: CatchUpNote;
}

function itemFor(task: Chore, group: BedGroup): PlacedTask {
  return { task, place: placeText(bedIdsOf(task), group) };
}

/** Bei Bäumen steht dabei, wie lange es noch geht. Eigene Aufgaben kennt nur, wer sie eingetragen hat. */
function overdueItem(task: GardenChore, today: GardenDay, group: BedGroup): PlacedTask {
  const item = itemFor(task, group);
  return task.kind === 'tree' ? { ...item, note: catchUpNote(treeCatchUp(task), today) } : item;
}

function byDay<T extends PlacedTask>(items: readonly T[]): T[] {
  return items.toSorted((a, b) => a.task.day - b.task.day);
}

function presentSection(
  actions: PanelActions,
  group: BedGroup,
  present: readonly Planting[],
  title: string,
): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, title),
    present.length > 0 &&
      h(
        'ul',
        { class: 'plant-list' },
        ...present.map((planting) => h('li', {}, plantButton(actions, group, planting))),
      ),
    present.length === 0 &&
      h(
        'p',
        {},
        group.plantings.length ? 'An diesem Tag nichts. ' : 'Noch nichts. ',
        `Tippe ${whereText(group)} auf eine freie Stelle, um etwas zu pflanzen.`,
      ),
  );
}

function plantButton(actions: PanelActions, group: BedGroup, planting: Planting): HTMLElement {
  const home = group.members.find(({ bed }) => bed.id === planting.bedId);
  const hasIssue =
    home !== undefined &&
    (soilIssues(home.bed, planting, home.allPlantings).length > 0 ||
      groundProblem(home.bed, plantById(planting.plantId), planting.area) !== undefined);
  const place = placeText([planting.bedId], group);
  const element = button('', 'plant-button', () => {
    actions.onSelect(planting.id);
  });
  element.append(
    swatch(familyOf(plantById(planting.plantId)).color),
    plantingLabel(planting, home?.plantings ?? []),
    ...(place ? [h('span', { class: 'quiet' }, place)] : []),
    ...(hasIssue ? [h('span', { class: 'tag tag-bad' }, 'Boden prüfen')] : []),
  );
  return element;
}
