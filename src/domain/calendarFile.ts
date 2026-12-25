import { toIsoDate } from './calendar';
import type { GardenDay } from './types';

/** Ganztägiger Termin mit Erinnerung. */
export interface CalendarEntry {
  /** Bleibt gleich, wenn derselbe Termin noch einmal ausgegeben wird. */
  readonly id: string;
  readonly day: GardenDay;
  readonly title: string;
  readonly description: string;
}

/** Wann der Kalender erinnert, in Stunden ab Mitternacht des Tages. Negativ heißt am Vortag. */
export type ReminderHour = 9 | -6;

/** Länger darf eine Zeile laut RFC 5545 nicht sein, gemessen in Bytes. */
const MAX_LINE_BYTES = 75;

/** Kalenderdatei im Format iCalendar (RFC 5545), das jedes Kalenderprogramm liest. */
export function writeCalendar(
  entries: readonly CalendarEntry[],
  reminder: ReminderHour,
  writtenAt: Date,
): string {
  const stamp = writtenAt.toISOString().replace(/[-:]|\.\d+/g, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BorstWerk//Beetzeit//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...entries.flatMap((entry) => eventLines(entry, reminder, stamp)),
    'END:VCALENDAR',
  ];
  return lines.map((line) => `${folded(line)}\r\n`).join('');
}

function eventLines(
  { id, day, title, description }: CalendarEntry,
  reminder: ReminderHour,
  stamp: string,
): string[] {
  return [
    'BEGIN:VEVENT',
    `UID:${id}@beetzeit`,
    `DTSTAMP:${stamp}`,
    // Ohne Ende dauert ein Termin mit bloßem Datum genau diesen einen Tag.
    `DTSTART;VALUE=DATE:${toIsoDate(day).replaceAll('-', '')}`,
    `SUMMARY:${escaped(title)}`,
    `DESCRIPTION:${escaped(description)}`,
    // Gartenarbeit soll niemanden den ganzen Tag als beschäftigt anzeigen.
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escaped(title)}`,
    `TRIGGER:${reminder < 0 ? '-' : ''}PT${Math.abs(reminder)}H`,
    'END:VALARM',
    'END:VEVENT',
  ];
}

function escaped(text: string): string {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
}

/** Bricht lange Zeilen um. Ein Leerzeichen am Anfang heißt: Hier geht die vorige Zeile weiter. */
function folded(line: string): string {
  const encoder = new TextEncoder();
  let result = '';
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > MAX_LINE_BYTES) {
      result += '\r\n ';
      bytes = 1;
    }
    result += character;
    bytes += size;
  }
  return result;
}
