import { tripProblem, type Absence, type Trip } from '../../domain/absence';
import { formatDayIn, fromIsoDate, yearOf } from '../../domain/calendar';
import type { Chore } from '../../domain/chores';
import type { GardenDay, GardenNote } from '../../domain/types';
import { preparationsFor, TRIP_PROBLEM, WITHOUT_HELP, type Preparation } from '../awayText';
import { catchUpNote } from '../catchUpText';
import { button, h, onlyShown } from '../dom';
import { neighbourSheets } from '../print/neighbourSheets';
import { printPages } from '../print/printPages';
import { createReadAloud } from '../readAloud';
import { sourceList } from '../sources';
import { taskText } from '../wording';
import { openDialog } from './dialog';
import { checkbox, choices, closeButton, dateInput, dialogActions, field, problemLine } from './formParts';

interface AwayOptions {
  readonly today: GardenDay;
  readonly suggestedTrip: Trip;
  /** Was man über den Garten wissen sollte. */
  readonly notes: readonly GardenNote[];
  readonly absenceFor: (trip: Trip) => Absence;
}

const SOURCES = ['lwg-stadtgarten', 'lwg-bewaesserung', 'zdf-urlaub', 'utopia-urlaub', 'oekotest-urlaub'];

/** Zwei Tage genügen: Dann steht da, was vorher zu tun ist, und der Zettel für die Nachbarn ist fertig. */
export async function openAwayDialog(options: AwayOptions): Promise<void> {
  const { today, suggestedTrip, absenceFor } = options;
  const before = h('div', { class: 'away-before' });
  const readAloud = createReadAloud(() => before);
  await openDialog<undefined>('Ich fahre weg', (close) => {
    const [leave, back] = [dateInput(suggestedTrip.leave), dateInput(suggestedTrip.back)];
    const problem = problemLine();
    const note = createNeighbourNote(options.notes);
    const plan = h('div', { class: 'away-plan' }, readAloud.element, before, note.element);
    const show = (): void => {
      readAloud.stop();
      const trip = tripFrom(leave, back);
      problem.textContent = problemText(trip, today);
      plan.hidden = problem.textContent !== '';
      note.printButton.disabled = plan.hidden;
      if (!trip || plan.hidden) return;
      const absence = absenceFor(trip);
      before.replaceChildren(...beforeParts(absence));
      note.show(absence);
    };
    for (const input of [leave, back]) input.addEventListener('change', show);
    show();
    return [
      h(
        'div',
        { class: 'field-row' },
        field('Wann fährst du los?', leave),
        field('Wann bist du zurück?', back),
      ),
      problem,
      plan,
      dialogActions(
        h(
          'p',
          { class: 'quiet' },
          'Kein Drucker? Im nächsten Fenster kannst du den Zettel als PDF speichern.',
        ),
        closeButton('Schließen', close),
        note.printButton,
      ),
    ];
  });
  readAloud.stop();
}

function tripFrom(leave: HTMLInputElement, back: HTMLInputElement): Trip | undefined {
  const [first, last] = [fromIsoDate(leave.value), fromIsoDate(back.value)];
  return first === undefined || last === undefined ? undefined : { leave: first, back: last };
}

function problemText(trip: Trip | undefined, today: GardenDay): string {
  if (!trip) return 'Trag beide Tage ein.';
  const problem = tripProblem(trip, today);
  return problem ? TRIP_PROBLEM[problem] : '';
}

function beforeParts(absence: Absence): HTMLElement[] {
  const { trip, choresBefore, pressing, waiting } = absence;
  const preparations = preparationsFor(absence);
  const hasNothingToDo = preparations.length + choresBefore.length + pressing.length === 0;
  const date = (day: GardenDay): string => formatDayIn(day, yearOf(trip.leave));
  const planned = (chore: Chore): string => `${taskText(chore)}, geplant am ${date(chore.day)}`;
  return onlyShown(
    h('h3', {}, 'Bevor du fährst'),
    preparations.length > 0 && h('ul', { class: 'needs' }, ...preparations.map(preparationRow)),
    hasNothingToDo && h('p', {}, 'Dein Garten braucht dich gerade nicht. Pack in Ruhe deinen Koffer.'),
    choreList('Das steht bis dahin noch an', choresBefore.map(planned)),
    choreList('Das geht nach der Reise nicht mehr', pressing.map(planned), [
      'Mach es vorher, wenn es schon passt, oder bitte jemanden darum.',
    ]),
    choreList(
      'Das hat Zeit, bis du zurück bist',
      waiting.map(({ chore, catchUp }) => `${taskText(chore)}. ${catchUpNote(catchUp, trip.back).text}`),
    ),
    preparations.length > 0 && withoutHelp(),
  );
}

function preparationRow({ title, text }: Preparation): HTMLElement {
  return h('li', {}, h('strong', {}, title), ` ${text}`);
}

function choreList(title: string, rows: readonly string[], hints: readonly string[] = []): HTMLElement[] {
  if (rows.length === 0) return [];
  return [
    h('h4', {}, title),
    ...hints.map((hint) => h('p', {}, hint)),
    h('ul', { class: 'needs' }, ...rows.map((row) => h('li', {}, row))),
  ];
}

function withoutHelp(): HTMLElement {
  return h(
    'details',
    { class: 'fold-card' },
    h('summary', {}, h('strong', {}, 'Niemand da zum Gießen?')),
    h('ul', { class: 'needs' }, ...WITHOUT_HELP.map((tip) => h('li', {}, tip))),
    ...sourceList(SOURCES, ''),
  );
}

interface NoteEditor {
  readonly element: HTMLElement;
  readonly printButton: HTMLButtonElement;
  readonly show: (absence: Absence) => void;
}

/** Der Zettel und was darauf stehen soll. Den Kürbis für den Winter will vielleicht niemand hergeben. */
function createNeighbourNote(notes: readonly GardenNote[]): NoteEditor {
  const preview = h('div', { class: 'print-preview', attributes: { tabindex: '0', role: 'region' } });
  preview.setAttribute('aria-label', 'Vorschau');
  const options = h('div', { class: 'print-options' });
  const withNotes = checkbox(true);
  const printButton = button('Zettel drucken', 'primary-button', () => {
    printPages(preview);
  });
  /** Bleibt so, auch wenn sich die Reisetage noch ändern. */
  const kept = new Set<string>();

  const draw = (absence: Absence): void => {
    const sheets = neighbourSheets({
      absence,
      gifts: absence.ripeMeanwhile.filter(({ name }) => !kept.has(name)),
      notes: withNotes.checked ? notes : [],
    });
    printButton.disabled = sheets.length === 0;
    const nothing = h('p', { class: 'print-empty' }, 'In dieser Zeit braucht dein Garten niemanden.');
    preview.replaceChildren(...(sheets.length > 0 ? sheets : [nothing]));
  };
  const show = (absence: Absence): void => {
    const redraw = (): void => {
      draw(absence);
    };
    const crops = absence.ripeMeanwhile.map(({ name }) => {
      const input = checkbox(!kept.has(name));
      input.addEventListener('change', () => {
        if (input.checked) kept.delete(name);
        else kept.add(name);
        redraw();
      });
      return { label: name, input };
    });
    withNotes.onchange = redraw;
    options.replaceChildren(
      ...onlyShown(
        crops.length > 0 && choices('Was dürfen die Nachbarn ernten?', crops),
        notes.length > 0 &&
          choices('Gut zu wissen', [{ label: 'Steht mit auf dem Zettel', input: withNotes }]),
      ),
    );
    redraw();
  };
  const element = h(
    'section',
    { class: 'away-note' },
    h('h3', {}, 'Zettel für die Nachbarn'),
    h('p', {}, 'Gib ihn persönlich ab. Er verrät, wann bei dir niemand zu Hause ist.'),
    options,
    preview,
  );
  return { element, printButton, show };
}
