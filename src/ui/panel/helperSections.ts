import { formatDay } from '../../domain/calendar';
import { plantById } from '../../domain/catalog';
import { journalOf, latestFirst } from '../../domain/journal';
import type { Garden, GardenNote, JournalEntry } from '../../domain/types';
import { noteElement } from '../noteElement';
import { button, h, withFocusKey } from '../dom';
import { harvestText } from '../wording';
import type { PanelActions } from './panel';

const SUMMARY_LENGTH = 90;

export function helpSection(actions: PanelActions, hasOwnBed: boolean): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, 'Hilfe'),
    h('p', {}, 'Gelbe Blätter, Schnecken oder nicht sicher, wie viel Wasser? Hier steht, was zu tun ist.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button('Pflanze sieht krank aus', 'plain-button', () => {
          actions.onFindCause();
        }),
        'find-cause',
      ),
      withFocusKey(
        button('Richtig gießen', 'plain-button', () => {
          actions.onExplainWatering();
        }),
        'watering',
      ),
      // Davor steht die Führung schon oben bei der Einladung.
      hasOwnBed && withFocusKey(button('Beetzeit kennenlernen', 'plain-button', actions.onTour), 'tour'),
    ),
  );
}

export function kitchenSection(actions: PanelActions): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, 'In der Küche'),
    h('p', {}, 'Was reif ist, was du daraus kochst und wohin mit der vierzigsten Zucchini.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(button('Was kann ich kochen?', 'plain-button', actions.onCook), 'cook'),
    ),
  );
}

/** Zeigt den letzten Eintrag, damit man sieht, wie es weiterging. */
export function journalSection(actions: PanelActions, garden: Garden): HTMLElement {
  const [latest] = latestFirst(journalOf(garden));
  return h(
    'section',
    {},
    h('h2', {}, 'Tagebuch'),
    h('p', {}, latest ? entrySummary(latest) : 'Halte fest, was du erlebst und erntest, gern mit Fotos.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button('Etwas aufschreiben', 'plain-button', () => {
          actions.onWriteEntry();
        }),
        'write-entry',
      ),
      latest && withFocusKey(button('Alles ansehen', 'plain-button', actions.onOpenJournal), 'journal'),
    ),
  );
}

function entrySummary({ day, plantId, harvest, text }: JournalEntry): string {
  const title = [formatDay(day), plantId && plantById(plantId).name].filter(Boolean).join(', ');
  const details = [harvest && `${harvestText(harvest)} geerntet.`, text].filter(Boolean).join(' ');
  const short = details.length > SUMMARY_LENGTH ? `${details.slice(0, SUMMARY_LENGTH).trimEnd()} …` : details;
  return short ? `${title}: ${short}` : `${title}: ein Foto`;
}

export function filmSection(actions: PanelActions, year: number): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, `Dein Jahr ${year} als Film`),
    h('p', {}, 'Lehn dich zurück und sieh zu, wie alles wächst. Oder gib deinen Garten samt Film weiter.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(button('Film ansehen', 'plain-button', actions.onWatchFilm), 'film'),
      withFocusKey(button('Garten verschenken', 'plain-button', actions.onGive), 'give'),
    ),
  );
}

/** Was über das gezeigte Beet bekannt ist. Ohne Hinweise steht hier nichts. */
export function notesSection(
  actions: PanelActions,
  notes: readonly GardenNote[],
  bedId: string,
): HTMLElement | undefined {
  const here = notes.filter((note) => note.bedId === bedId);
  if (here.length === 0) return undefined;
  return h(
    'section',
    {},
    h('h2', {}, 'Gut zu wissen'),
    ...here.map(noteElement),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(button('Ansehen und ergänzen', 'plain-button', actions.onOpenNotes), 'notes'),
    ),
  );
}

export function printSection(actions: PanelActions, canSavePicture: boolean): HTMLElement {
  return h(
    'section',
    {},
    h('h2', {}, 'Zum Mitnehmen'),
    h(
      'p',
      {},
      'Einkaufsliste und Beetplan auf Papier, die Termine in deinem Kalender, ein Zettel für die Nachbarn.',
    ),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(button('Einkaufen und Drucken', 'plain-button', actions.onPrint), 'print'),
      withFocusKey(button('Termine in den Kalender', 'plain-button', actions.onRemind), 'remind'),
      withFocusKey(button('Ich fahre weg', 'plain-button', actions.onGoAway), 'go-away'),
      canSavePicture &&
        withFocusKey(button('Bild speichern', 'plain-button', actions.onSavePicture), 'picture'),
    ),
  );
}
