import type { ReminderHour } from '../../domain/calendarFile';
import { workOf, type Chore } from '../../domain/chores';
import { button, h } from '../dom';
import { countedText } from '../../domain/countedText';
import { openDialog } from './dialog';
import { checkbox, choices, closeButton, dialogActions, field, selectOf } from './formParts';

interface ReminderChoice {
  readonly tasks: readonly Chore[];
  readonly reminder: ReminderHour;
}

const GROUPS: readonly { readonly label: string; readonly kinds: readonly ReturnType<typeof workOf>[] }[] = [
  { label: 'Säen und Pflanzen', kinds: ['sow', 'plantOut'] },
  { label: 'Ernten', kinds: ['harvest'] },
  { label: 'Schneiden, Düngen und Frostschutz', kinds: ['cut', 'feed', 'protect'] },
  { label: 'Abräumen', kinds: ['clear'] },
  { label: 'Eigene Aufgaben', kinds: ['own'] },
];

const REMINDERS: readonly { readonly label: string; readonly hour: ReminderHour }[] = [
  { label: 'Morgens um 9 Uhr', hour: 9 },
  { label: 'Am Abend vorher um 18 Uhr', hour: -6 },
];

const DEFAULT_HOUR: ReminderHour = 9;

const INTRODUCTION =
  'Dein Kalender erinnert dich an alles, was noch ansteht. In jedem Termin steht, wie es geht. ' +
  'Du bekommst dafür eine Datei, ein Konto brauchst du nicht.';
const OWN_CALENDAR_ADVICE =
  'Änderst du später deinen Plan, wandern die Termine nicht mit. Leg am besten einen eigenen Kalender ' +
  'namens „Garten“ dafür an. Den kannst du löschen und neu füllen.';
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
  tasks: readonly Chore[],
): Promise<ReminderChoice | undefined> {
  return openDialog<ReminderChoice>(`Termine ${year} für deinen Kalender`, (close) => {
    // Wonach niemand fragen kann, das steht auch nicht zur Wahl.
    const groups = GROUPS.filter(({ kinds }) => tasks.some((task) => kinds.includes(workOf(task)))).map(
      (group) => ({ ...group, input: checkbox(true) }),
    );
    const reminder = selectOf(
      REMINDERS.map(({ label, hour }) => ({ value: String(hour), label })),
      String(DEFAULT_HOUR),
    );
    const chosenTasks = (): Chore[] => {
      const kinds = groups.filter(({ input }) => input.checked).flatMap((group) => group.kinds);
      return tasks.filter((task) => kinds.includes(workOf(task)));
    };
    const save = button('', 'primary-button', () => {
      const chosen = REMINDERS.find(({ hour }) => String(hour) === reminder.value);
      close({ tasks: chosenTasks(), reminder: chosen?.hour ?? DEFAULT_HOUR });
    });
    const showCount = (): void => {
      const count = chosenTasks().length;
      save.textContent = `${countedText(count, 'Termin', 'Termine')} speichern`;
      save.disabled = count === 0;
    };
    for (const { input } of groups) input.addEventListener('change', showCount);
    showCount();

    return [
      h('p', {}, tasks.length > 0 ? INTRODUCTION : nothingLeftText(year)),
      ...(groups.length > 0 ? [choices('Woran willst du denken?', groups)] : []),
      field('Wann soll er erinnern?', reminder),
      howToSection(),
      h('p', { class: 'quiet' }, OWN_CALENDAR_ADVICE),
      dialogActions(closeButton('Abbrechen', close), save),
    ];
  });
}

function nothingLeftText(year: number): string {
  return `${year} steht nichts mehr an. Blättere oben ins nächste Jahr, wenn du dort schon geplant hast.`;
}

function howToSection(): HTMLElement {
  return h(
    'section',
    {},
    h('h3', {}, 'So kommen die Termine in deinen Kalender'),
    h(
      'ul',
      { class: 'needs' },
      ...HOW_TO.map(([where, how]) => h('li', {}, h('strong', {}, `${where}: `), how)),
    ),
  );
}
