import { formatDay } from '../../domain/calendar';
import { guideFor } from '../../domain/guide';
import type { Task } from '../../domain/season';
import type { BedKind, SeasonEventKind } from '../../domain/types';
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

/** Erklärt eine Aufgabe. Das Ergebnis ist `true`, wenn die Stelle im Beet gezeigt werden soll. */
export async function openGuideDialog(task: Task, bedKind: BedKind): Promise<boolean> {
  const { needs, steps, caution, sources } = guideFor(task, bedKind);
  const answer = await openDialog<boolean>(taskText(task), (close) => [
    // Ohne eigenes Ziel spränge der Fokus auf den ersten Link weit unten und nähme die Ansicht mit.
    h(
      'p',
      { class: 'timing', attributes: { tabindex: '-1', autofocus: '' } },
      TIMING[task.kind](formatDay(task.day)),
    ),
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
    h(
      'div',
      { class: 'dialog-actions' },
      button('Im Beet zeigen', 'plain-button', () => {
        close(true);
      }),
      button('Alles klar', 'primary-button', () => {
        close(false);
      }),
    ),
  ]);
  return answer === true;
}
