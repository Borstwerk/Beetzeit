import { formatDay, formatDayIn, yearOf } from '../../domain/calendar';
import type { CatchUp } from '../../domain/catchUp';
import { guideFor } from '../../domain/guide';
import type { Task } from '../../domain/season';
import type { BedKind, GardenDay, Planting, SeasonEventKind } from '../../domain/types';
import { catchUpAdvice, catchUpNote } from '../catchUpText';
import { button, h } from '../dom';
import { sourceList } from '../sources';
import { taskText } from '../wording';
import { openDialog } from './dialog';

const START_TIMING = (day: string): string => `Geplant für den ${day}. Ein paar Tage später ist auch gut.`;

/** Termine sind Richtwerte. Was am Ende zählt, steht gleich daneben. */
const TIMING: Readonly<Record<SeasonEventKind, (day: string) => string>> = {
  sow: START_TIMING,
  plantOut: START_TIMING,
  harvest: (day) => `Etwa ab dem ${day}. Entscheidend ist, wie die Pflanze aussieht.`,
  bloom: (day) => `Etwa ab dem ${day}.`,
  clear: (day) =>
    `Geplant für den ${day}. Trägt die Pflanze noch gut, lass sie stehen, bis du den Platz brauchst.`,
};

/** Verpasst, und was sich daran noch ändern lässt. */
export interface Missed {
  readonly catchUp: CatchUp;
  readonly today: GardenDay;
}

/** Stelle im Beet zeigen, neuen Termin setzen oder die Pflanze aus dem Plan nehmen. */
export type GuideAnswer = 'show' | 'restart' | 'remove';

/** Erklärt eine Aufgabe und bei Verpasstem, ob sie noch geht. */
export function openGuideDialog(
  task: Task,
  bedKind: BedKind,
  missed: Missed | undefined,
): Promise<GuideAnswer | undefined> {
  return openDialog<GuideAnswer>(taskText(task), (close) => [
    // Ohne eigenes Ziel spränge der Fokus auf den ersten Link weit unten und nähme die Ansicht mit.
    h(
      'p',
      { class: 'timing', attributes: { tabindex: '-1', autofocus: '' } },
      missed
        ? `War für den ${formatDayIn(task.day, yearOf(missed.today))} geplant.`
        : TIMING[task.kind](formatDay(task.day)),
    ),
    ...(missed ? [missedNote(missed, close)] : []),
    // Wofür es zu spät ist, braucht niemand mehr eine Anleitung.
    ...(missed && isTooLate(missed) ? [] : instructions(atNewDate(task, missed), bedKind)),
    h(
      'div',
      { class: 'dialog-actions' },
      button('Im Beet zeigen', 'plain-button', () => {
        close('show');
      }),
      button('Alles klar', 'primary-button', () => {
        close();
      }),
    ),
  ]);
}

function instructions(task: Task, bedKind: BedKind): HTMLElement[] {
  const { needs, steps, caution, sources } = guideFor(task, bedKind);
  return [
    ...(needs.length > 0
      ? [
          h(
            'section',
            {},
            h('h3', {}, 'Du brauchst'),
            h('ul', { class: 'needs' }, ...needs.map((need) => h('li', {}, need))),
          ),
        ]
      : []),
    h(
      'section',
      {},
      h('h3', {}, 'So geht’s'),
      h('ol', { class: 'steps' }, ...steps.map((step) => h('li', {}, step))),
    ),
    ...(caution ? [h('p', { class: 'note note-bad' }, h('strong', {}, 'Vorsicht: '), caution)] : []),
    h('div', {}, ...sourceList(sources, 'Erfahrungswerte, an keiner Fachquelle geprüft.')),
  ];
}

function isTooLate({ catchUp, today }: Missed): boolean {
  return catchUpNote(catchUp, today).isTooLate;
}

function missedNote(missed: Missed, close: (answer: GuideAnswer) => void): HTMLElement {
  const { catchUp, today } = missed;
  return h(
    'div',
    { class: `note ${isTooLate(missed) ? 'note-bad' : 'note-good'}` },
    h('p', {}, catchUpAdvice(catchUp, today)),
    catchUp.kind === 'start' &&
      button(`Auf ${dateFrom(catchUp.from, today)} verschieben`, 'plain-button spaced', () => {
        close('restart');
      }),
    catchUp.kind === 'tooLate' &&
      button('Aus dem Plan nehmen', 'plain-button spaced', () => {
        close('remove');
      }),
  );
}

function dateFrom(day: GardenDay, today: GardenDay): string {
  return day === today ? 'heute' : `den ${formatDayIn(day, yearOf(today))}`;
}

/** Wer im Juni nachholt, braucht keine Warnung vor dem Frost im Mai. */
function atNewDate(task: Task, missed: Missed | undefined): Task {
  if (missed?.catchUp.kind !== 'start') return task;
  const { from } = missed.catchUp;
  const move = (planting: Planting): Planting => ({ ...planting, from });
  const [first, ...others] = task.plantings;
  return { ...task, plantings: [move(first), ...others.map(move)] };
}
