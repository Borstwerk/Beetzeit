import { formatDayIn, fromIsoDate, toIsoDate, yearOf } from '../../domain/calendar';
import type { Bed, GardenDay, OwnTask, Repeat } from '../../domain/types';
import { button, h } from '../dom';
import { repeatText } from '../wording';
import { openDialog } from './dialog';
import {
  closeButton,
  dialogActions,
  dialogForm,
  field,
  optionElement,
  problemLine,
  selectOf,
  submitButton,
} from './formParts';

type OwnTaskResult = { readonly kind: 'save'; readonly task: OwnTask } | { readonly kind: 'remove' };

const REPEATS: readonly Repeat[] = ['weekly', 'everyTwoWeeks', 'monthly', 'yearly'];
const ONCE = '';
const WHOLE_GARDEN = '';

interface OwnTaskOptions {
  readonly task: OwnTask;
  readonly isNew: boolean;
  readonly beds: readonly Bed[];
}

/** Trägt eine eigene Aufgabe ein oder ändert sie. */
export function openOwnTaskDialog({ task, isNew, beds }: OwnTaskOptions): Promise<OwnTaskResult | undefined> {
  return openDialog<OwnTaskResult>(isNew ? 'Neue Aufgabe' : 'Aufgabe ändern', (close) => {
    const problem = problemLine();
    const text = h('input', {
      attributes: { type: 'text', maxlength: '120', placeholder: 'Zum Beispiel: Tomaten gießen' },
    });
    text.value = task.text;
    text.required = true;
    const schedule = createScheduleFields(task);
    const bed = selectOf(
      [
        { value: WHOLE_GARDEN, label: 'Im ganzen Garten' },
        ...beds.map(({ id, name }) => ({ value: id, label: name })),
      ],
      task.bedId ?? WHOLE_GARDEN,
    );
    const save = (): void => {
      const written = text.value.trim();
      const chosen = schedule.value();
      if (!written) problem.textContent = 'Schreib kurz auf, was zu tun ist.';
      else if (!chosen) problem.textContent = 'Das Ende liegt vor dem ersten Mal.';
      else {
        close({
          kind: 'save',
          task: {
            id: task.id,
            text: written,
            ...chosen,
            ...(bed.value === WHOLE_GARDEN ? {} : { bedId: bed.value }),
            ...(task.doneDays ? { doneDays: task.doneDays } : {}),
          },
        });
      }
    };
    const remove = button('Aufgabe löschen', 'plain-button danger', () => {
      close({ kind: 'remove' });
    });
    return [
      dialogForm(
        save,
        field('Was ist zu tun?', text),
        ...schedule.elements,
        beds.length > 1 && field('Wo?', bed),
        problem,
        dialogActions(!isNew && remove, closeButton('Abbrechen', close), submitButton('Speichern')),
      ),
    ];
  });
}

interface ScheduleFields {
  readonly elements: readonly HTMLElement[];
  /** `undefined`, wenn die Tage nicht zusammenpassen. */
  readonly value: () => Pick<OwnTask, 'day' | 'repeat' | 'until'> | undefined;
}

/** Tag, Wiederholung und Ende. Nach dem Ende fragt niemand, solange es keine Wiederholung gibt. */
function createScheduleFields(task: OwnTask): ScheduleFields {
  const day = dateInput(task.day);
  day.required = true;
  const until = dateInput(task.until);
  const repeat = h('select');
  const showRepeats = (chosen: string): void => {
    const first = fromIsoDate(day.value) ?? task.day;
    repeat.replaceChildren(
      optionElement({ value: ONCE, label: 'Nur einmal' }),
      ...REPEATS.map((value) =>
        optionElement({ value, label: capitalized(repeatText({ day: first, repeat: value })) }),
      ),
    );
    repeat.value = chosen;
  };
  const untilField = field('Bis wann?', until, h('span', { class: 'hint' }, 'leer: geht immer weiter'));
  const showUntil = (): void => {
    untilField.hidden = repeat.value === ONCE;
  };
  showRepeats(task.repeat ?? ONCE);
  showUntil();
  day.addEventListener('change', () => {
    showRepeats(repeat.value);
  });
  repeat.addEventListener('change', showUntil);

  return {
    elements: [h('div', { class: 'field-row' }, field('Wann?', day), field('Wie oft?', repeat)), untilField],
    value: () => {
      const first = fromIsoDate(day.value);
      if (first === undefined) return undefined;
      const chosen = REPEATS.find((candidate) => candidate === repeat.value);
      if (!chosen) return { day: first };
      const last = fromIsoDate(until.value);
      if (last !== undefined && last < first) return undefined;
      return { day: first, repeat: chosen, ...(last === undefined ? {} : { until: last }) };
    },
  };
}

function dateInput(day: GardenDay | undefined): HTMLInputElement {
  // Die Grenzen halten halb getippte Jahreszahlen wie 0002 heraus.
  return h('input', {
    attributes: {
      type: 'date',
      value: day === undefined ? '' : toIsoDate(day),
      min: '1990-01-01',
      max: '2199-12-31',
    },
  });
}

type OwnTaskListResult = { readonly kind: 'new' } | { readonly kind: 'edit'; readonly task: OwnTask };

/** Alle eigenen Aufgaben, auch die, die erst später dran sind. */
export function openOwnTaskListDialog(
  tasks: readonly OwnTask[],
  today: GardenDay,
): Promise<OwnTaskListResult | undefined> {
  return openDialog<OwnTaskListResult>('Eigene Aufgaben', (close) => [
    h(
      'ul',
      { class: 'journal' },
      ...tasks.map((task) => {
        const edit = button('Ändern', 'plain-button', () => {
          close({ kind: 'edit', task });
        });
        edit.setAttribute('aria-label', `„${task.text}“ ändern`);
        return h(
          'li',
          {},
          h('div', { class: 'journal-head' }, h('strong', {}, task.text), edit),
          h('p', { class: 'quiet' }, scheduleText(task, today)),
        );
      }),
    ),
    dialogActions(
      closeButton('Schließen', close),
      button('Neue Aufgabe', 'primary-button', () => {
        close({ kind: 'new' });
      }),
    ),
  ]);
}

function scheduleText({ day, repeat, until }: OwnTask, today: GardenDay): string {
  const year = yearOf(today);
  if (!repeat) return `Am ${formatDayIn(day, year)}`;
  const end = until === undefined ? '' : ` bis ${formatDayIn(until, year)}`;
  return `${capitalized(repeatText({ day, repeat }))}${end}`;
}

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
