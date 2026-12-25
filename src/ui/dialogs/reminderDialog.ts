import type { ReminderHour } from '../../domain/calendarFile';
import type { Task } from '../../domain/season';
import type { SeasonEventKind } from '../../domain/types';
import { button, h } from '../dom';
import { countedText } from '../wording';
import { openDialog } from './dialog';

export interface ReminderChoice {
  readonly tasks: readonly Task[];
  readonly reminder: ReminderHour;
}

const GROUPS: readonly { readonly label: string; readonly kinds: readonly SeasonEventKind[] }[] = [
  { label: 'Säen und Pflanzen', kinds: ['sow', 'plantOut'] },
  { label: 'Ernten', kinds: ['harvest'] },
  { label: 'Abräumen', kinds: ['clear'] },
];

const REMINDERS: readonly { readonly label: string; readonly hour: ReminderHour }[] = [
  { label: 'Morgens um 9 Uhr', hour: 9 },
  { label: 'Am Abend vorher um 18 Uhr', hour: -6 },
];

const HOW_TO = [
  ['Outlook oder Apple Kalender', 'Öffne die Datei mit einem Doppelklick.'],
  [
    'Google Kalender',
    'Öffne ihn am Computer im Browser. Klick auf das Zahnrad, dann auf „Einstellungen“ und „Importieren & Exportieren“.',
  ],
  [
    'Handy',
    'Nimm am Computer den Kalender, den auch dein Handy zeigt. Dann stehen die Termine dort von selbst.',
  ],
] as const;

/** Welche Aufgaben sollen in den eigenen Kalender, und wann soll er erinnern? */
export function openReminderDialog(
  year: number,
  tasks: readonly Task[],
): Promise<ReminderChoice | undefined> {
  return openDialog<ReminderChoice>(`Termine ${year} für deinen Kalender`, (close) => {
    const groups = GROUPS.map((group) => {
      const input = h('input', { attributes: { type: 'checkbox' } });
      input.checked = true;
      return { ...group, input };
    });
    const reminder = h(
      'select',
      {},
      ...REMINDERS.map(({ label, hour }) => h('option', { attributes: { value: String(hour) } }, label)),
    );
    const chosenTasks = (): Task[] => {
      const kinds = groups.filter(({ input }) => input.checked).flatMap((group) => group.kinds);
      return tasks.filter(({ kind }) => kinds.includes(kind));
    };
    const save = button('', 'primary-button', () => {
      const { hour } = REMINDERS.find((known) => String(known.hour) === reminder.value) ?? { hour: 9 };
      close({ tasks: chosenTasks(), reminder: hour });
    });
    const showCount = (): void => {
      const count = chosenTasks().length;
      save.textContent = `${countedText(count, 'Termin', 'Termine')} speichern`;
      save.disabled = count === 0;
    };
    for (const { input } of groups) input.addEventListener('change', showCount);
    showCount();

    return [
      h(
        'p',
        {},
        tasks.length > 0
          ? 'Dein Kalender erinnert dich an alles, was noch ansteht. In jedem Termin steht, wie es geht. ' +
              'Du bekommst dafür eine Datei, ein Konto brauchst du nicht.'
          : `${year} steht nichts mehr an. Blättere oben ins nächste Jahr, wenn du dort schon geplant hast.`,
      ),
      h(
        'fieldset',
        { class: 'choices' },
        h('legend', {}, 'Woran willst du denken?'),
        ...groups.map(({ label, input }) => h('label', {}, input, label)),
      ),
      h('label', { class: 'field' }, 'Wann soll er erinnern?', reminder),
      h(
        'section',
        {},
        h('h3', {}, 'So kommen die Termine in deinen Kalender'),
        h(
          'ul',
          { class: 'needs' },
          ...HOW_TO.map(([where, how]) => h('li', {}, h('strong', {}, `${where}: `), how)),
        ),
      ),
      h(
        'p',
        { class: 'quiet' },
        'Änderst du später deinen Plan, wandern die Termine nicht mit. Leg am besten einen eigenen Kalender ' +
          'namens „Garten“ dafür an. Den kannst du löschen und neu füllen.',
      ),
      h(
        'div',
        { class: 'dialog-actions' },
        button('Abbrechen', 'plain-button', () => {
          close();
        }),
        save,
      ),
    ];
  });
}
