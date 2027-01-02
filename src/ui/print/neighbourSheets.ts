import { needsWater, type Absence, type OwnDuty, type TendedBed } from '../../domain/absence';
import { formatDay, formatDayIn, yearOf } from '../../domain/calendar';
import { plantById } from '../../domain/catalog';
import type { Crop } from '../../domain/kitchen';
import type { Bed, GardenNote } from '../../domain/types';
import { groundOf, type Ground } from '../../domain/watering';
import { h } from '../dom';
import { cansText, GROUND_LABEL, wateringAdvice } from '../wateringText';
import { bedPicture } from './bedPicture';
import { checkBox, table } from './sheets';

interface NeighbourNote {
  readonly absence: Absence;
  /** Was die Nachbarn ernten und behalten dürfen. */
  readonly gifts: readonly Crop[];
  readonly notes: readonly GardenNote[];
}

/** Woran man es erkennt und wie man es erntet. Mehr liest beim Gießen niemand. */
const HARVEST_STEPS = 2;

/** Für Leute, die den Garten nicht kennen und vielleicht noch nie gegossen haben. Leer, wenn nichts zu tun ist. */
export function neighbourSheets(note: NeighbourNote): HTMLElement[] {
  const { absence, gifts } = note;
  const thirsty = absence.tended.filter(needsWater);
  if (thirsty.length + gifts.length + absence.duties.length === 0) return [];
  return [taskSheet(note, thirsty), ...pictureSheet(absence.tended)];
}

function taskSheet({ absence, gifts, notes }: NeighbourNote, thirsty: readonly TendedBed[]): HTMLElement {
  const { leave, back } = absence.trip;
  return h(
    'section',
    { class: 'print-sheet' },
    h('h3', {}, 'Danke, dass du nach meinem Garten siehst!'),
    h('p', {}, `Ich bin vom ${formatDay(leave)} bis zum ${formatDayIn(back, yearOf(leave))} weg.`),
    h('div', { class: 'print-blanks' }, blank('So erreichst du mich'), blank('Wasser und Gießkanne')),
    ...(thirsty.length > 0 ? [wateringPart(thirsty)] : []),
    ...(gifts.length > 0 ? [harvestPart(gifts)] : []),
    ...(absence.duties.length > 0 ? [dutyPart(absence)] : []),
    ...(notes.length > 0 ? [notePart(notes, absence.beds)] : []),
    h(
      'p',
      { class: 'print-closing' },
      'Alles andere hat Zeit, bis ich zurück bin. Und geht etwas ein, ist das nicht schlimm.',
    ),
  );
}

/** Zum Ausfüllen mit dem Stift. Eine Telefonnummer gehört nicht in eine Gartendatei. */
function blank(label: string): HTMLElement {
  return h('p', {}, `${label}:`);
}

function wateringPart(beds: readonly TendedBed[]): HTMLElement {
  const grounds = [...new Map(beds.map((tended) => [groundOf(tended.bed), tended]))];
  const measured = beds.filter(({ bed }) => groundOf(bed) !== 'pot');
  return part(
    'Gießen',
    ...grounds.map(([ground, { bed, watering }]) =>
      h(
        'p',
        {},
        grounds.length > 1 && h('strong', {}, `${GROUND_LABEL[ground]}: `),
        wateringAdvice(watering.season, bed),
      ),
    ),
    h('p', {}, howText(grounds.map(([ground]) => ground))),
    table(
      ['Wo', ...(measured.length > 0 ? ['So viel auf einmal'] : []), 'Immer durstig'],
      beds.map((tended) => wateringRow(tended, measured.length > 0)),
    ),
  );
}

function howText(grounds: readonly Ground[]): string {
  const pots = grounds.includes('pot') ? ' Töpfe gießt du langsam, bis unten etwas Wasser herausläuft.' : '';
  return `Am besten morgens und auf die Erde, nicht über die Blätter.${pots} Lieber einmal zu wenig als zu viel: In nasser Erde faulen die Wurzeln.`;
}

function wateringRow({ bed, watering: { litres, thirsty } }: TendedBed, hasAmounts: boolean): string[] {
  const amount =
    groundOf(bed) === 'pot' ? 'bis es unten herausläuft' : `etwa ${litres} Liter, ${cansText(litres)}`;
  return [bed.name, ...(hasAmounts ? [amount] : []), thirsty.map(({ name }) => name).join(', ') || '–'];
}

function harvestPart(crops: readonly Crop[]): HTMLElement {
  return part(
    'Ernten und behalten',
    h('p', {}, 'Was in dieser Zeit reif wird, gehört dir. Lass es dir schmecken!'),
    h(
      'ul',
      { class: 'print-harvest' },
      ...crops.map(({ name, harvest, caution }) =>
        h(
          'li',
          {},
          h(
            'span',
            {},
            h('strong', {}, `${name}: `),
            harvest.slice(0, HARVEST_STEPS).join(' '),
            caution !== undefined && h('strong', {}, ` Vorsicht: ${caution}`),
          ),
        ),
      ),
    ),
  );
}

function dutyPart({ duties, beds }: Absence): HTMLElement {
  return part(
    'Außerdem bitte',
    h(
      'ul',
      {},
      ...duties.map(({ task, days }: OwnDuty) => {
        const place = beds.length > 1 && beds.find(({ id }) => id === task.bedId)?.name;
        const details = [place, days.map(formatDay).join(', ')].filter(Boolean).join(', ');
        return h(
          'li',
          {},
          checkBox(false),
          h('span', {}, task.text, h('span', { class: 'print-hint' }, ` ${details}`)),
        );
      }),
    ),
  );
}

function notePart(notes: readonly GardenNote[], beds: readonly Bed[]): HTMLElement {
  return part(
    'Gut zu wissen',
    ...notes.map(({ text, bedId }) => {
      const place = beds.find(({ id }) => id === bedId)?.name;
      return h('p', { class: 'journal-text' }, place && h('strong', {}, `${place}: `), text);
    }),
  );
}

/** Wer den Garten nicht kennt, hält die Möhren sonst für Unkraut. */
function pictureSheet(tended: readonly TendedBed[]): HTMLElement[] {
  if (tended.length === 0) return [];
  return [
    h(
      'section',
      { class: 'print-sheet' },
      h('h3', {}, 'Was wo wächst'),
      h('p', { class: 'print-hint' }, 'Norden ist oben, jeder Punkt ist eine Pflanze.'),
      ...tended.map(({ bed, day, plantings }) =>
        h(
          'figure',
          { class: 'print-place' },
          h('figcaption', {}, bed.name),
          groundOf(bed) !== 'pot' && bedPicture(bed, plantings, day),
          h('p', {}, legend(plantings, groundOf(bed) !== 'pot')),
        ),
      ),
    ),
  ];
}

function legend(plantings: TendedBed['plantings'], isNumbered: boolean): string {
  return plantings
    .map(({ plantId }, index) => `${isNumbered ? `${index + 1} ` : ''}${plantById(plantId).name}`)
    .join(', ');
}

function part(title: string, ...content: readonly HTMLElement[]): HTMLElement {
  return h('section', { class: 'print-part' }, h('h4', {}, title), ...content);
}
