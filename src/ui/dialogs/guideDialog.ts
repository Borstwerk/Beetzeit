import { formatDay, formatDayIn, yearOf } from '../../domain/calendar';
import { woodyCatchUp, type CatchUp } from '../../domain/catchUp';
import { isWoodyChoreDone, type WoodyChore } from '../../domain/woodyPlants';
import { guideFor, woodyGuide, type Guide } from '../../domain/guide';
import type { Task } from '../../domain/season';
import type { Bed, GardenDay, Planting, SeasonEventKind, WoodyWork } from '../../domain/types';
import { catchUpAdvice, catchUpNote } from '../catchUpText';
import { button, h, onlyShown } from '../dom';
import { createReadAloud } from '../readAloud';
import { sourceList } from '../sources';
import { taskText } from '../wording';
import { openDialog } from './dialog';
import { dialogActions } from './formParts';

const START_TIMING = (day: string): string => `Geplant für den ${day}. Ein paar Tage später ist auch gut.`;

const CARE_TIMING = (day: string): string => `Etwa ab dem ${day}. Auf ein paar Tage kommt es nicht an.`;

/** Termine sind Richtwerte. Was am Ende zählt, steht gleich daneben. */
const TIMING: Readonly<Record<SeasonEventKind, (day: string) => string>> = {
  sow: START_TIMING,
  plantOut: START_TIMING,
  harvest: (day) => `Etwa ab dem ${day}. Entscheidend ist, wie die Pflanze aussieht.`,
  cut: CARE_TIMING,
  feed: CARE_TIMING,
  protect: CARE_TIMING,
  bloom: (day) => `Etwa ab dem ${day}.`,
  clear: (day) =>
    `Geplant für den ${day}. Trägt die Pflanze noch gut, lass sie stehen, bis du den Platz brauchst.`,
};

const WOODY_TIMING: Readonly<Record<WoodyWork, (day: string) => string>> = {
  ...TIMING,
  harvest: (day) => `Etwa ab dem ${day}. Entscheidend ist, wie die Früchte aussehen.`,
};

/** Verpasst, und was sich daran noch ändern lässt. */
interface Missed {
  readonly catchUp: CatchUp;
  readonly today: GardenDay;
}

/** Stelle im Beet zeigen, neuen Termin setzen oder die Pflanze aus dem Plan nehmen. */
type GuideAnswer = 'show' | 'restart' | 'remove';

/** Erklärt eine Aufgabe und bei Verpasstem, ob sie noch geht. */
export function openGuideDialog(
  task: Task,
  bed: Bed,
  missed: Missed | undefined,
): Promise<GuideAnswer | undefined> {
  return openGuide<GuideAnswer>(taskText(task), (close) => [
    timing(missed ? missedText(task.day, missed) : TIMING[task.kind](formatDay(task.day))),
    ...(missed ? [missedNote(missed, close)] : []),
    // Wofür es zu spät ist, braucht niemand mehr eine Anleitung.
    ...(missed && isTooLate(missed) ? [] : instructions(guideFor(atNewDate(task, missed), bed))),
    dialogActions(
      button('Im Beet zeigen', 'plain-button', () => {
        close('show');
      }),
      button('Alles klar', 'primary-button', () => {
        close();
      }),
    ),
  ]);
}

/** Erklärt eine Arbeit an einem Baum oder einer Hecke. */
export function openWoodyGuideDialog(chore: WoodyChore, today: GardenDay): Promise<undefined> {
  const { day, work } = chore;
  const isMissed = day < today && today <= chore.until && !isWoodyChoreDone(chore);
  const missed = isMissed ? { catchUp: woodyCatchUp(chore), today } : undefined;
  return openGuide<undefined>(taskText(chore), (close) => [
    timing(missed ? missedText(day, missed) : WOODY_TIMING[work](formatDay(day))),
    ...(missed ? [h('p', { class: 'note note-good' }, catchUpAdvice(missed.catchUp, today))] : []),
    ...instructions(woodyGuide(chore)),
    dialogActions(
      button('Alles klar', 'primary-button', () => {
        close();
      }),
    ),
  ]);
}

/** Wer gerade beide Hände voll Erde hat oder nicht gern liest, lässt sich die Anleitung vorlesen. */
async function openGuide<Answer>(
  title: string,
  build: (close: (answer?: Answer) => void) => readonly HTMLElement[],
): Promise<Answer | undefined> {
  const readAloud = createReadAloud(() => readAloud.element.closest('dialog'));
  const answer = await openDialog<Answer>(title, (close) => {
    const [when, ...rest] = build(close);
    return onlyShown(when, readAloud.element, rest);
  });
  readAloud.stop();
  return answer;
}

/** Ohne eigenes Ziel spränge der Fokus auf den ersten Link weit unten und nähme die Ansicht mit. */
function timing(text: string): HTMLElement {
  return h('p', { class: 'timing', attributes: { tabindex: '-1', autofocus: '' } }, text);
}

function missedText(day: GardenDay, { today }: Missed): string {
  return `War für den ${formatDayIn(day, yearOf(today))} geplant.`;
}

function instructions({ needs, steps, caution, sources }: Guide): HTMLElement[] {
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
