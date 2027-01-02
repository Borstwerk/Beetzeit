import { formatDay, formatDayIn, monthName, toDate } from '../../domain/calendar';
import { plantById } from '../../domain/catalog';
import { distanceCm } from '../../domain/guide';
import { plantCount } from '../../domain/garden';
import { bedIdsOf, isChoreDone, type Chore } from '../../domain/chores';
import type { Region } from '../../domain/region';
import { standsIn } from '../../domain/season';
import type { ShoppingItem, ShoppingKind } from '../../domain/shopping';
import type { Bed, Garden, Planting } from '../../domain/types';
import { pictureDays, tasksByMonth } from '../../domain/yearPlan';
import { h } from '../dom';
import { bedText, periodText, repeatText, taskText } from '../wording';
import { bedPicture } from './bedPicture';

/** Was auf die Seiten kommt. */
export interface PrintContent {
  /** Die ausgewählten Beete. */
  readonly beds: readonly Bed[];
  readonly garden: Garden;
  readonly year: number;
  readonly region: Region;
  readonly shopping: readonly ShoppingItem[];
}

const SHOPPING_TITLE: Readonly<Record<ShoppingKind, string>> = {
  seed: 'Samen',
  inStock: 'Samen, die du schon hast',
  seedling: 'Junge Pflanzen',
  piece: 'Zum Einpflanzen',
  support: 'Zum Festbinden und Klettern',
  soil: 'Erde für die Töpfe',
  fertiliser: 'Dünger',
};
const SHOPPING_HINT: Partial<Readonly<Record<ShoppingKind, string>>> = {
  seed: 'Samen halten sich trocken und kühl. Du kannst alle auf einmal kaufen.',
  inStock: 'Schau vorher nach, ob die Tüten noch voll genug sind.',
  fertiliser: 'Das reicht für das Gemüse im ganzen Jahr. In frisch gefüllte Hochbeete kommt noch keiner.',
  seedling: 'Kauf sie erst kurz vor dem Tag, an dem sie in die Erde kommen.',
};

/** Jedes Beet von oben, zu jeder Zeit im Jahr, in der etwas anderes darin steht. */
export function bedSheets({ beds, garden, year }: PrintContent): HTMLElement[] {
  return beds.flatMap((bed) => {
    const own = garden.plantings
      .filter((planting) => planting.bedId === bed.id && standsIn(planting, year))
      .sort((a, b) => a.from - b.from);
    if (own.length === 0) return [];
    return [
      h(
        'section',
        { class: `print-sheet${bed.kind === 'pot' ? ' print-pot' : ''}` },
        h('h3', {}, `${bed.name} ${year}`),
        h('p', { class: 'print-hint' }, `${bedText(bed)}. Norden ist oben, jeder Punkt ist eine Pflanze.`),
        h(
          'div',
          { class: 'print-pictures' },
          ...pictureDays(own, year).map((day) =>
            h('figure', {}, h('figcaption', {}, formatDay(day)), bedPicture(bed, own, day)),
          ),
        ),
        table(
          ['Nr.', 'Pflanze', 'Menge', 'Abstand', 'Im Beet'],
          own.map((planting, index) => plantRow(planting, index + 1, year)),
        ),
      ),
    ];
  });
}

function plantRow(planting: Planting, number: number, year: number): string[] {
  const plant = plantById(planting.plantId);
  const count = plantCount(plant, planting.area);
  return [
    String(number),
    plant.name,
    String(count),
    count > 1 ? `${distanceCm(plant.spacing)} cm` : '–',
    periodText(planting, year),
  ];
}

/** Alle Aufgaben des Jahres zum Abhaken. */
export function calendarSheet({ beds, garden, year, region }: PrintContent): HTMLElement[] {
  const months = tasksByMonth(garden, beds, year, region);
  if (months.length === 0) return [];
  return [
    h(
      'section',
      { class: 'print-sheet' },
      h('h3', {}, `Gartenkalender ${year}`),
      h(
        'p',
        { class: 'print-hint' },
        'Die Tage sind Richtwerte. Ein paar Tage früher oder später ist auch gut.',
      ),
      h(
        'div',
        { class: 'print-months' },
        ...months.map(({ month, tasks }) =>
          h(
            'section',
            {},
            h('h4', {}, monthName(month)),
            h('ul', {}, ...tasks.map((task) => taskRow(task, beds))),
          ),
        ),
      ),
    ),
  ];
}

function taskRow(task: Chore, beds: readonly Bed[]): HTMLElement {
  const places = beds.filter(({ id }) => bedIdsOf(task).includes(id));
  const repeat = task.kind === 'own' && repeatText(task.task);
  return h(
    'li',
    {},
    checkBox(isChoreDone(task)),
    h('span', { class: 'print-day' }, `${toDate(task.day).day}.`),
    h(
      'span',
      {},
      taskText(task),
      repeat && `, ${repeat}`,
      beds.length > 1 && h('span', { class: 'print-hint' }, ` ${places.map(({ name }) => name).join(', ')}`),
    ),
  );
}

export function shoppingSheet({ shopping, year }: PrintContent): HTMLElement[] {
  if (shopping.length === 0) return [];
  const kinds = (Object.keys(SHOPPING_TITLE) as ShoppingKind[]).filter((kind) =>
    shopping.some((item) => item.kind === kind),
  );
  return [
    h(
      'section',
      { class: 'print-sheet' },
      h('h3', {}, `Einkaufsliste ${year}`),
      ...kinds.map((kind) =>
        h(
          'section',
          { class: 'print-shopping' },
          h('h4', {}, SHOPPING_TITLE[kind]),
          SHOPPING_HINT[kind] && h('p', { class: 'print-hint' }, SHOPPING_HINT[kind]),
          h('ul', {}, ...shopping.filter((item) => item.kind === kind).map((item) => itemRow(item, year))),
        ),
      ),
    ),
  ];
}

function itemRow({ what, amount, day, growFrom, hasSeeds }: ShoppingItem, year: number): HTMLElement {
  return h(
    'li',
    {},
    checkBox(false),
    h(
      'span',
      {},
      h('strong', {}, what),
      ` ${amount}`,
      growFrom !== undefined &&
        h(
          'span',
          { class: 'print-hint' },
          ` oder ab ${monthName(growFrom)} selbst aus ${hasSeeds ? 'deinen ' : ''}Samen ziehen`,
        ),
    ),
    h('span', { class: 'print-date' }, `bis ${formatDayIn(day, year)}`),
  );
}

export function checkBox(isChecked: boolean): HTMLElement {
  return h('span', { class: 'print-check' }, isChecked ? '✓' : '');
}

export function table(titles: readonly string[], rows: readonly (readonly string[])[]): HTMLElement {
  return h(
    'table',
    {},
    h('thead', {}, h('tr', {}, ...titles.map((title) => h('th', { attributes: { scope: 'col' } }, title)))),
    h('tbody', {}, ...rows.map((row) => h('tr', {}, ...row.map((text) => h('td', {}, text))))),
  );
}
