import type { BedYear } from '../../domain/bedYear';
import { formatDay, yearOf } from '../../domain/calendar';
import { familyOf, plantById } from '../../domain/catalog';
import { GERMANY, type CurrentSeason, type Region } from '../../domain/region';
import { rotationIssues } from '../../domain/rotation';
import type { SeasonEvent } from '../../domain/season';
import type { Planting } from '../../domain/types';
import { button, h, swatch, withFocusKey } from '../dom';
import { natureColor } from '../natureColors';
import { eventText, plantingLabel, seasonStartText } from '../wording';
import type { PanelActions, PanelState } from './panel';

/** Was sich mit dem gezeigten Tag ändert. */
interface Today {
  readonly present: readonly Planting[];
  readonly upcoming: readonly SeasonEvent[];
  readonly nature: CurrentSeason;
}

/** Was steht im Beet, und was ist in nächster Zeit zu tun? */
export function seasonOverview(
  actions: PanelActions,
  { bedYear, isExample, canFillBed }: PanelState,
  { present, upcoming, nature }: Today,
): HTMLElement[] {
  const { plantings, year } = bedYear;
  // Was noch vom Vorjahr steht, ist kein Plan für dieses Jahr.
  const isUnplanned = plantings.every((planting) => yearOf(planting.from) < year);
  return [
    ...(isExample ? [invitation(actions)] : []),
    ...(canFillBed && isUnplanned ? [planOffer(actions)] : []),
    natureSection(actions, bedYear.region, nature),
    ...(plantings.length ? [upcomingSection(upcoming)] : []),
    presentSection(actions, bedYear, present, 'Gerade im Beet'),
    ...(canFillBed && !isUnplanned
      ? [h('div', {}, button('Freie Stellen füllen lassen', 'plain-button', actions.onFillBed))]
      : []),
  ];
}

/** Erklärt die Bodenschichten und die Farben darin. */
export function soilOverview(
  actions: PanelActions,
  bedYear: BedYear,
  present: readonly Planting[],
): HTMLElement[] {
  const { soilLayers, year } = bedYear;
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
    presentSection(actions, bedYear, present, 'Pflanze wählen'),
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
  );
}

function planOffer(actions: PanelActions): HTMLElement {
  return h(
    'section',
    { class: 'invitation' },
    h('h2', {}, 'Was isst du gern?'),
    h('p', {}, 'Wähle deine Lieblinge, und Beetzeit füllt das Beet fürs ganze Jahr.'),
    button('Plan vorschlagen lassen', 'primary-button', actions.onFillBed),
  );
}

/** Die Naturuhr: Welche Jahreszeit ist draußen, und woran erkennt man sie? */
function natureSection(actions: PanelActions, region: Region, nature: CurrentSeason): HTMLElement {
  const { season, start } = nature;
  const isLocal = region !== GERMANY;
  return h(
    'section',
    {},
    h('h2', {}, 'Naturuhr'),
    h('p', { class: 'nature-season' }, swatch(natureColor(season)), h('strong', {}, season.name)),
    h(
      'p',
      {},
      `Beginnt, wenn ${season.sign}: `,
      isLocal
        ? `rund um ${region.name} ${seasonStartText(nature)}.`
        : `im deutschen Durchschnitt ab ${formatDay(start)}. Mit deinem Ort passen die Termine besser.`,
    ),
    h(
      'div',
      {},
      withFocusKey(
        button(isLocal ? 'Ort ändern' : 'Ort wählen', 'plain-button', actions.onChooseRegion),
        'region',
      ),
    ),
  );
}

function upcomingSection(events: readonly SeasonEvent[]): HTMLElement {
  const lines = new Map(events.map((event) => [`${event.day}${eventText(event)}`, event]));
  return h(
    'section',
    {},
    h('h2', {}, 'In den nächsten zwei Wochen'),
    lines.size
      ? h(
          'ul',
          { class: 'agenda' },
          ...[...lines.values()].map((event) =>
            h('li', {}, h('span', { class: 'agenda-day' }, formatDay(event.day)), eventText(event)),
          ),
        )
      : h('p', { class: 'quiet' }, 'Nichts zu tun. Das Beet arbeitet für dich.'),
  );
}

function presentSection(
  actions: PanelActions,
  bedYear: BedYear,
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
        ...present.map((planting) => h('li', {}, plantButton(actions, bedYear, planting))),
      ),
    present.length === 0 &&
      h(
        'p',
        {},
        bedYear.plantings.length ? 'An diesem Tag nichts. ' : 'Noch nichts. ',
        'Tippe im Beet auf eine freie Stelle, um etwas zu pflanzen.',
      ),
  );
}

function plantButton(actions: PanelActions, bedYear: BedYear, planting: Planting): HTMLElement {
  const hasIssue = rotationIssues(planting, bedYear.allPlantings).length > 0;
  const element = button('', 'plant-button', () => {
    actions.onSelect(planting.id);
  });
  element.append(
    swatch(familyOf(plantById(planting.plantId)).color),
    plantingLabel(planting, bedYear.plantings),
    ...(hasIssue ? [h('span', { class: 'tag tag-bad' }, 'Boden prüfen')] : []),
  );
  return element;
}
