import type { BedYear } from '../../domain/bedYear';
import { formatDay } from '../../domain/calendar';
import { familyOf, plantById } from '../../domain/catalog';
import { rotationIssues } from '../../domain/rotation';
import type { SeasonEvent } from '../../domain/season';
import type { Planting } from '../../domain/types';
import { button, h, swatch } from '../dom';
import { eventText, plantingLabel } from '../wording';
import type { PanelActions } from './panel';

/** Was steht im Beet, und was ist in nächster Zeit zu tun? */
export function seasonOverview(
  actions: PanelActions,
  bedYear: BedYear,
  present: readonly Planting[],
  upcoming: readonly SeasonEvent[],
  isExample: boolean,
): HTMLElement[] {
  return [
    ...(isExample ? [invitation(actions)] : []),
    ...(bedYear.plantings.length ? [upcomingSection(upcoming)] : []),
    presentSection(actions, bedYear, present, 'Gerade im Beet'),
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
    h('p', {}, 'Probier es aus, oder leg gleich dein eigenes Beet an. Ohne Konto, kostenlos.'),
    button('Eigenes Beet anlegen', 'primary-button', actions.onNewBed),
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
