import { familyOf, plantById, sourceById } from '../domain/catalog';
import { formatDay } from '../domain/calendar';
import { growthAt } from '../domain/growth';
import { neighboursOf, type Neighbour } from '../domain/neighbours';
import { rotationIssues } from '../domain/rotation';
import { eventsBetween, type SeasonEvent } from '../domain/season';
import type { DayOfYear, Planting } from '../domain/types';
import { button, h, swatch } from './dom';
import { EVIDENCE_LABEL, RELATION_LABEL, eventText, phaseText, plantingLabel, standingText } from './wording';

const LOOK_AHEAD_DAYS = 14;

export interface PanelOptions {
  readonly plantings: readonly Planting[];
  readonly history: readonly Planting[];
  readonly events: readonly SeasonEvent[];
  readonly onSelect: (id: string | undefined) => void;
  readonly onShowSoil: () => void;
}

export interface PanelState {
  readonly day: DayOfYear;
  readonly selectedId: string | undefined;
  readonly isSoilView: boolean;
  readonly canShowSoil: boolean;
}

export interface Panel {
  readonly element: HTMLElement;
  update(state: PanelState): void;
}

/** Seitenleiste: Was ist gerade los, und was gibt es zur gewählten Pflanze zu wissen? */
export function createPanel(options: PanelOptions): Panel {
  const element = h('aside', { class: 'panel', attributes: { 'aria-label': 'Einzelheiten' } });
  let shownKey = '';

  return {
    element,
    update(state) {
      const content = describe(options, state);
      // Beim Abspielen ändert sich der Tag laufend, der Inhalt aber selten.
      if (content.key === shownKey) return;
      shownKey = content.key;
      element.replaceChildren(...content.render());
    },
  };
}

function describe(options: PanelOptions, state: PanelState): { key: string; render: () => HTMLElement[] } {
  const selected = options.plantings.find((planting) => planting.id === state.selectedId);
  if (selected) {
    const phase = phaseText(selected, state.day);
    return {
      key: ['plant', selected.id, phase, state.canShowSoil].join('|'),
      render: () => plantDetails(options, selected, phase, state.canShowSoil),
    };
  }

  const present = options.plantings.filter((p) => growthAt(plantById(p.plantId), p, state.day));
  if (state.isSoilView) {
    return {
      key: ['soil', ...present.map((p) => p.id)].join('|'),
      render: () => soilIntroduction(options, present),
    };
  }
  const upcoming = eventsBetween(options.events, state.day, state.day + LOOK_AHEAD_DAYS);
  return {
    key: ['season', ...present.map((p) => p.id), ...upcoming.map((e) => `${e.day}${e.planting.id}`)].join(
      '|',
    ),
    render: () => [upcomingSection(upcoming), presentSection(options, present, 'Gerade im Beet')],
  };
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

function presentSection(options: PanelOptions, present: readonly Planting[], title: string): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, title),
    present.length
      ? h(
          'ul',
          { class: 'plant-list' },
          ...present.map((planting) => h('li', {}, plantButton(options, planting))),
        )
      : h('p', { class: 'quiet' }, 'Noch nichts. Zieh den Regler weiter ins Jahr.'),
  );
}

function plantButton(options: PanelOptions, planting: Planting): HTMLElement {
  const hasIssue = rotationIssues(planting, options.history).length > 0;
  const element = button('', 'plant-button', () => {
    options.onSelect(planting.id);
  });
  element.append(
    swatch(familyOf(plantById(planting.plantId)).color),
    plantingLabel(planting, options.plantings),
    ...(hasIssue ? [h('span', { class: 'tag tag-bad' }, 'Boden prüfen')] : []),
  );
  return element;
}

function soilIntroduction(options: PanelOptions, present: readonly Planting[]): HTMLElement[] {
  const families = new Map(
    options.history.map(({ plantId }) => {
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
    presentSection(options, present, 'Pflanze wählen'),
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

function plantDetails(
  options: PanelOptions,
  planting: Planting,
  phase: string,
  canShowSoil: boolean,
): HTMLElement[] {
  const plant = plantById(planting.plantId);
  return [
    h(
      'header',
      { class: 'plant-header' },
      button('Alle Pflanzen', 'back-button', () => {
        options.onSelect(undefined);
      }),
      h('h2', {}, plantingLabel(planting, options.plantings)),
      h('p', { class: 'latin', attributes: { lang: 'la' } }, plant.latin),
      h('p', {}, `${phase} ${standingText(planting)}`),
      plant.tip && h('p', { class: 'quiet' }, plant.tip),
    ),
    soilSection(options, planting, canShowSoil),
    neighbourSection(neighboursOf(planting, options.plantings)),
  ];
}

function soilSection(options: PanelOptions, planting: Planting, canShowSoil: boolean): HTMLElement {
  const issues = rotationIssues(planting, options.history);
  const family = familyOf(plantById(planting.plantId));
  return h(
    'section',
    {},
    h('h2', {}, 'Boden'),
    ...(issues.length
      ? issues.map((issue) =>
          h('div', { class: 'note note-bad' }, h('p', {}, issue.text), sourceLine(issue.source)),
        )
      : [
          h(
            'div',
            { class: 'note note-good' },
            h('p', {}, `Platz ist frei: Hier standen zuletzt keine ${family.name}, die eine Pause brauchen.`),
          ),
        ]),
    canShowSoil && button('Unter die Erde schauen', 'primary-button', options.onShowSoil),
  );
}

function neighbourSection(neighbours: readonly Neighbour[]): HTMLElement {
  const unique = new Map(neighbours.map((neighbour) => [neighbour.planting.plantId, neighbour]));
  return h(
    'section',
    {},
    h('h2', {}, 'Nachbarn in diesem Jahr'),
    ...(unique.size
      ? [...unique.values()].map(({ planting, relation }) =>
          h(
            'div',
            { class: `note ${relation.kind === 'good' ? 'note-good' : 'note-bad'}` },
            h(
              'p',
              {},
              h('strong', {}, plantById(planting.plantId).name),
              `: ${RELATION_LABEL[relation.kind]}. ${relation.reason}`,
            ),
            sourceLine(relation.source, EVIDENCE_LABEL[relation.evidence]),
          ),
        )
      : [h('p', { class: 'quiet' }, 'Zu den Nachbarn ist weder Gutes noch Schlechtes bekannt.')]),
  );
}

function sourceLine(sourceId: string, evidence = 'belegt'): HTMLElement {
  const source = sourceById(sourceId);
  return h(
    'p',
    { class: 'source' },
    h('span', { class: 'tag' }, evidence),
    source.url
      ? h('a', { attributes: { href: source.url, target: '_blank', rel: 'noopener' } }, source.title)
      : source.title,
  );
}
