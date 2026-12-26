import { WOODY_PLANTS, woodyKindsFor } from '../../domain/catalog/woodyPlants';
import { partnerAdvice } from '../../domain/woodyPlants';
import { SITE_LIMITS, THING_KINDS } from '../../domain/site';
import type { Bed, SiteThing, WoodyKind } from '../../domain/types';
import { button, h } from '../dom';
import { sunText, thingLabel } from '../wording';
import { field, groupedSelectOf } from './formParts';
import { cellsIn, metres, metresInput } from './metresInput';

interface ThingActions {
  /** Gibt zurück, ob die neue Größe möglich war. */
  readonly onResize: (size: Partial<Pick<SiteThing['area'], 'w' | 'h'>>) => boolean;
  readonly onChangeHeight: (heightM: number) => void;
  readonly onChangePlant: (plant: WoodyKind | undefined) => void;
  readonly onTurn: () => void;
  readonly onRemove: () => void;
}

export function nothingSelected(): HTMLElement[] {
  return [
    h('p', { class: 'quiet' }, 'Tippe etwas an, um es zu ändern. Was noch fehlt, wählst du unten aus.'),
  ];
}

export function bedDetails(bed: Bed, sunHours: number): HTMLElement[] {
  return [
    h('h3', {}, bed.name),
    h('p', {}, sunText(Math.round(sunHours))),
    h('p', { class: 'quiet' }, 'Größe und Form änderst du unter „Mein Garten“.'),
  ];
}

/** Größe und Höhe von Haus, Baum oder Weg. */
export function thingDetails(
  thing: SiteThing,
  things: readonly SiteThing[],
  actions: ThingActions,
): HTMLElement[] {
  return [
    h('h3', {}, thingLabel(thing)),
    ...plantField(thing, things, actions),
    h(
      'p',
      { class: 'quiet' },
      'Zieh am gelben Punkt, um die Größe zu ändern. Oder miss nach und trag sie ein.',
    ),
    h(
      'div',
      { class: 'field-row' },
      sideField('Breite in m (West–Ost)', thing, 'w', actions),
      sideField('Länge in m (Nord–Süd)', thing, 'h', actions),
    ),
    ...heightField(thing, actions),
    h(
      'div',
      { class: 'button-row' },
      thing.kind !== 'tree' && button('Drehen', 'plain-button', actions.onTurn),
      button('Entfernen', 'plain-button danger', actions.onRemove),
    ),
  ];
}

const UNKNOWN = '';

interface PlantQuestion {
  readonly question: string;
  readonly unknown: string;
  readonly withHarvest: string;
  readonly withoutHarvest: string;
  readonly benefit: string;
}

const PLANT_QUESTIONS: Readonly<Partial<Record<SiteThing['kind'], PlantQuestion>>> = {
  tree: {
    question: 'Was für ein Baum?',
    unknown: 'Anderer Baum',
    withHarvest: 'Mit Obst oder Nüssen',
    withoutHarvest: 'Ohne Ernte',
    benefit: 'Kennst du ihn, sagt dir Beetzeit, was daran zu tun ist und wann du ernten kannst.',
  },
  hedge: {
    question: 'Woraus ist die Hecke?',
    unknown: 'Andere Hecke',
    withHarvest: 'Mit Beeren',
    withoutHarvest: 'Ohne Ernte',
    benefit: 'Weißt du es, sagt dir Beetzeit, wann du sie schneidest und ob es etwas zu ernten gibt.',
  },
};

/** Wer die Art kennt, bekommt Termine dazu. Für den Schatten ist sie egal. */
function plantField(
  { kind, plant }: SiteThing,
  things: readonly SiteThing[],
  { onChangePlant }: ThingActions,
): HTMLElement[] {
  const texts = PLANT_QUESTIONS[kind];
  if (!texts) return [];
  const kinds = woodyKindsFor(kind);
  const optionsOf = (hasHarvest: boolean): { value: string; label: string }[] =>
    kinds
      .filter((value) => (WOODY_PLANTS[value].fruits !== undefined) === hasHarvest)
      .map((value) => ({ value, label: plantChoice(kind, value) }));
  const choice = groupedSelectOf(
    { value: UNKNOWN, label: texts.unknown },
    [
      { label: texts.withHarvest, options: optionsOf(true) },
      { label: texts.withoutHarvest, options: optionsOf(false) },
    ],
    plant ?? UNKNOWN,
  );
  choice.addEventListener('change', () => {
    onChangePlant(kinds.find((value) => value === choice.value));
  });
  const advice = plant
    ? [partnerAdvice(things, plant), WOODY_PLANTS[plant].hint].filter((text) => text !== undefined)
    : [texts.benefit];
  return [field(texts.question, choice), ...advice.map((text) => h('p', { class: 'quiet' }, text))];
}

/** Bäume heißen wie der Baum, Beerenhecken wie ihre Beeren. */
function plantChoice(kind: SiteThing['kind'], plant: WoodyKind): string {
  const { name, fruits } = WOODY_PLANTS[plant];
  return kind === 'hedge' ? (fruits ?? name) : name;
}

function sideField(
  label: string,
  { area }: SiteThing,
  side: 'w' | 'h',
  { onResize }: ThingActions,
): HTMLElement {
  const input = metresInput(area[side], 1, SITE_LIMITS.max);
  let accepted = area[side];
  input.addEventListener('change', () => {
    const wanted = cellsIn(input);
    if (wanted !== undefined && onResize({ [side]: wanted })) accepted = wanted;
    else input.value = metres(accepted);
  });
  return h('label', { class: 'field' }, label, input);
}

function heightField({ kind, heightM }: SiteThing, { onChangeHeight }: ThingActions): HTMLElement[] {
  const heights = [...THING_KINDS[kind].heights].sort((a, b) => a - b);
  if (heights.length === 0) return [];
  const options = heights.map((height) =>
    h('option', { attributes: { value: String(height) } }, `etwa ${height.toLocaleString('de-DE')} m`),
  );
  const choice = h('select', {}, ...options);
  choice.value = String(heightM);
  choice.addEventListener('change', () => {
    onChangeHeight(Number(choice.value));
  });
  return [h('label', { class: 'field' }, 'Höhe', choice)];
}
