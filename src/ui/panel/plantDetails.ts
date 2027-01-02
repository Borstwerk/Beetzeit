import { fromIsoDate, OPEN_END, toIsoDate } from '../../domain/calendar';
import { familyOf, plantById, varietyById } from '../../domain/catalog';
import { isOpenEnded, resizedPlanting } from '../../domain/garden';
import { harvestIn, journalOf } from '../../domain/journal';
import { hungryBefore } from '../../domain/hunger';
import { neighboursOf, type Neighbour } from '../../domain/neighbours';
import { catchUpFor } from '../../domain/catchUp';
import { standsOn, tasksFrom } from '../../domain/season';
import { soilIssues } from '../../domain/rotation';
import { lightProblem } from '../../domain/shade';
import { groundProblem } from '../../domain/soilDepth';
import { isFriend } from '../../domain/plantFriend';
import { varietyChoice } from '../../domain/varieties';
import type { BedYear } from '../../domain/bedYear';
import type { Garden, Planting } from '../../domain/types';
import { button, h, withFocusKey } from '../dom';
import {
  EVIDENCE_LABEL,
  FRESH_SOIL_IN_POTS,
  RELATION_LABEL,
  countText,
  harvestText,
  periodText,
  plantingLabel,
  sizeText,
} from '../wording';
import { agenda } from './agenda';
import type { PanelActions, PanelState } from './panel';
import { factsSection } from './plantFacts';
import { catchUpNote } from '../catchUpText';
import { sourceLink } from '../sources';

/** Alles zu einer Pflanzung: Stand, Bearbeiten, Boden und Nachbarn. */
export function plantDetails(
  actions: PanelActions,
  { garden, group, bedYear, today, isMoving, canShowSoil }: PanelState,
  planting: Planting,
  phase: string,
): HTMLElement[] {
  const plant = plantById(planting.plantId);
  const header = h(
    'header',
    { class: 'plant-header' },
    button('Alle Pflanzen', 'plain-button', () => {
      actions.onSelect(undefined);
    }),
    h('h2', {}, plantingLabel(planting, bedYear.plantings)),
    h('p', { class: 'latin', attributes: { lang: 'la' } }, plant.latin),
    varietyById(plant.id) && h('p', {}, varietyById(plant.id)?.about),
    h('p', {}, phase),
    h('p', { class: 'quiet' }, `Im Beet: ${periodText(planting, bedYear.year)}`),
    plant.tip && h('p', { class: 'quiet' }, plant.tip),
  );
  if (isMoving) return [header, movingSection(actions, group.members.length > 1)];
  const situation = { garden, today, region: bedYear.region };
  const tasks = tasksFrom(bedYear.events.filter((event) => event.planting.id === planting.id)).map((task) => {
    const catchUp = catchUpFor(task, situation);
    return { task, note: catchUp && catchUpNote(catchUp, today) };
  });
  return [
    header,
    ...(tasks.length > 0
      ? [h('section', {}, h('h2', {}, 'So geht’s'), agenda(actions, tasks, bedYear.year))]
      : []),
    troubleSection(actions, planting, standsOn(planting, today)),
    harvestSection(actions, garden, planting, bedYear.year),
    soilSection(actions, garden, planting, bedYear, canShowSoil),
    neighbourSection(neighboursOf(planting, bedYear.allPlantings)),
    friendSection(actions, planting),
    ...varietySection(actions, garden, planting),
    editSection(actions, garden, planting),
    factsSection(plant),
  ];
}

function troubleSection(actions: PanelActions, planting: Planting, isGrowing: boolean): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, 'Geht es ihr nicht gut?'),
    h('p', {}, 'Gelbe Blätter, Löcher oder Flecken? Hier findest du die Ursache und was hilft.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button('Ursache finden', 'plain-button', () => {
          actions.onFindCause(planting);
        }),
        'find-cause',
      ),
      isGrowing &&
        withFocusKey(
          button('Sie ist eingegangen', 'plain-button', () => {
            actions.onLose(planting);
          }),
          'lose',
        ),
    ),
  );
}

function harvestSection(
  actions: PanelActions,
  garden: Garden,
  planting: Planting,
  year: number,
): HTMLElement {
  const own = journalOf(garden).filter(
    ({ plantId, bedId }) => plantId === planting.plantId && bedId === planting.bedId,
  );
  const [total] = harvestIn(own, year);
  return h(
    'section',
    {},
    h('h2', {}, 'Tagebuch'),
    total && h('p', {}, `${year} geerntet: ${total.harvests.map(harvestText).join(' und ')}`),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button('Ernte oder Notiz eintragen', 'plain-button', () => {
          actions.onWriteEntry(planting);
        }),
        'write-entry',
      ),
    ),
  );
}

function movingSection(actions: PanelActions, hasOtherPots: boolean): HTMLElement {
  return h(
    'section',
    {},
    h(
      'p',
      { class: 'note note-good' },
      'Tippe im Plan auf das Feld, an dem die linke obere Ecke liegen soll.',
      hasOtherPots && ' In einen anderen Topf? Geh oben auf „Töpfe“ und tippe dort auf freie Erde.',
    ),
    withFocusKey(
      button('Doch nicht versetzen', 'plain-button spaced', () => {
        actions.onMove(false);
      }),
      'move',
    ),
  );
}

/** Vor allem für Kinder: Um eine Pflanze mit Namen kümmert man sich lieber. */
function friendSection(actions: PanelActions, planting: Planting): HTMLElement {
  const rename = (label: string): HTMLElement =>
    withFocusKey(
      button(label, 'plain-button', () => {
        actions.onName(planting);
      }),
      'nickname',
    );
  if (!isFriend(planting)) {
    return h(
      'section',
      {},
      h('h2', {}, 'Für Kinder'),
      h('p', {}, 'Gib ihr einen Namen. Dann steht ein Schild bei ihr, und sie erzählt dir, wie es ihr geht.'),
      h('div', { class: 'button-row' }, rename('Namen geben')),
    );
  }
  const visit = button(`${planting.nickname} besuchen`, 'primary-button', () => {
    actions.onVisit(planting);
  });
  return h(
    'section',
    {},
    h('h2', {}, `Das ist ${planting.nickname}`),
    h('div', { class: 'button-row' }, withFocusKey(visit, 'visit'), rename('Namen ändern')),
  );
}

/** Nur, wo es Sorten zur Wahl gibt. */
function varietySection(actions: PanelActions, garden: Garden, planting: Planting): HTMLElement[] {
  if (varietyChoice(garden, planting).length === 0) return [];
  const choose = button('Sorte wählen', 'plain-button', () => {
    actions.onChooseVariety(planting);
  });
  return [
    h(
      'section',
      {},
      h('h2', {}, 'Sorte'),
      h(
        'p',
        {},
        'Steht auf der Tüte oder dem Schild ein Name? Wähl ihn aus, dann passen Bild und Ernte besser.',
      ),
      h('div', { class: 'button-row' }, withFocusKey(choose, 'variety')),
    ),
  ];
}

function editSection(actions: PanelActions, garden: Garden, planting: Planting): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, 'Ändern'),
    h(
      'div',
      { class: 'field-row' },
      dateField(actions, planting, 'from', 'Ins Beet'),
      dateField(actions, planting, 'to', 'Abräumen'),
    ),
    h('p', { class: 'quiet spaced' }, `${sizeText(planting.area)}, ${countText(planting)}`),
    h(
      'div',
      { class: 'button-row' },
      ...(
        [
          ['w', -1, 'Schmaler'],
          ['w', 1, 'Breiter'],
          ['h', -1, 'Kürzer'],
          ['h', 1, 'Länger'],
        ] as const
      ).map(([side, direction, label]) => {
        const resized = resizedPlanting(garden, planting, side, direction);
        const element = button(label, 'plain-button', () => {
          if (resized) actions.onChange(resized);
        });
        element.disabled = !resized;
        return withFocusKey(element, label);
      }),
    ),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button('Versetzen', 'plain-button', () => {
          actions.onMove(true);
        }),
        'move',
      ),
      button('Entfernen', 'plain-button danger', () => {
        actions.onRemove(planting);
      }),
    ),
  );
}

function dateField(
  actions: PanelActions,
  planting: Planting,
  end: 'from' | 'to',
  label: string,
): HTMLElement {
  const canStayOpen = end === 'to' && plantById(planting.plantId).perennial === true;
  const shown = isOpenEnded(planting[end]) ? '' : toIsoDate(planting[end]);
  const input = h('input', {
    // Die Grenzen halten halb getippte Jahreszahlen wie 0002 heraus.
    attributes: { type: 'date', value: shown, min: '1990-01-01', max: '2199-12-31' },
  });
  input.required = !canStayOpen;
  input.addEventListener('change', () => {
    if (!input.validity.valid) return;
    const day = input.value === '' ? OPEN_END : fromIsoDate(input.value);
    if (day === undefined || !actions.onChange({ ...planting, [end]: day })) input.value = shown;
  });
  return h(
    'label',
    { class: 'field' },
    label,
    withFocusKey(input, end),
    canStayOpen && h('span', { class: 'hint' }, 'leer: bleibt stehen'),
  );
}

function soilSection(
  actions: PanelActions,
  garden: Garden,
  planting: Planting,
  { bed, allPlantings }: BedYear,
  canShowSoil: boolean,
): HTMLElement {
  const issues = soilIssues(bed, planting, allPlantings);
  const plant = plantById(planting.plantId);
  const tooLittleSoil = groundProblem(bed, plant, planting.area);
  const tooDark = lightProblem(garden, bed, plant);
  const hungry = hungryBefore(bed, planting, allPlantings);
  return h(
    'section',
    {},
    h('h2', {}, 'Boden'),
    tooLittleSoil &&
      h('div', { class: 'note note-bad' }, h('p', {}, `Hier ist zu wenig Erde. ${tooLittleSoil}`)),
    tooDark && h('div', { class: 'note note-bad' }, h('p', {}, `Hier ist es zu schattig. ${tooDark}`)),
    ...issues.map((issue) =>
      h('div', { class: 'note note-bad' }, h('p', {}, issue.text), sourceLine(issue.source)),
    ),
    issues.length === 0 &&
      h(
        'div',
        { class: 'note note-good' },
        h(
          'p',
          {},
          bed.kind === 'pot'
            ? FRESH_SOIL_IN_POTS
            : `Nach allem, was eingetragen ist, braucht die ${familyOf(plant).name} an dieser Stelle keine Pause.`,
        ),
      ),
    hungry && issues.length === 0 && hungerNote(hungry, planting),
    canShowSoil && button('Unter die Erde schauen', 'primary-button', actions.onShowSoil),
  );
}

/** Kein Fehler, nur nicht ideal: Mit genug Dünger geht es trotzdem. */
function hungerNote(earlier: Planting, planting: Planting): HTMLElement {
  const [name, previous] = [planting, earlier].map(({ plantId }) => plantById(plantId).name);
  return h(
    'div',
    { class: 'note' },
    h(
      'p',
      {},
      `Im Vorjahr stand hier schon ${previous ?? ''}. Das und ${name ?? ''} haben großen Hunger. ` +
        'Vergiss hier das Düngen nicht, oder nimm lieber etwas wie Salat oder Bohnen.',
    ),
    sourceLine('wohneigentum-gemuese'),
  );
}

function neighbourSection(neighbours: readonly Neighbour[]): HTMLElement {
  const unique = new Map(neighbours.map((neighbour) => [neighbour.planting.plantId, neighbour]));
  return h(
    'section',
    {},
    h('h2', {}, 'Nachbarn'),
    ...[...unique.values()].map(({ planting, relation }) =>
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
    ),
    unique.size === 0 &&
      h('p', { class: 'quiet' }, 'Zu den Nachbarn ist weder Gutes noch Schlechtes bekannt.'),
  );
}

function sourceLine(sourceId: string, evidence = 'belegt'): HTMLElement {
  return h('p', { class: 'source' }, h('span', { class: 'tag' }, evidence), sourceLink(sourceId));
}
