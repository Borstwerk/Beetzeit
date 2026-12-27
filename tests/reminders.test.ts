import { describe, expect, it } from 'vitest';
import { EXAMPLE_GARDEN, EXAMPLE_YEAR } from '../src/app/exampleGarden';
import { writeCalendar } from '../src/domain/calendarFile';
import { GERMANY } from '../src/domain/region';
import { openTasks } from '../src/domain/yearPlan';
import { calendarEntry } from '../src/ui/reminderText';
import { BED, aGarden, aPlanting, on } from './builders';

const WRITTEN_AT = new Date('2027-02-10T11:22:33.456Z');
const ENTRY = { id: 'a', day: on(17, 5), title: 'Tomate auspflanzen', description: 'Im Beet' };

/** Hebt den Umbruch langer Zeilen wieder auf, wie es ein Kalenderprogramm tut. */
const unfold = (file: string): string[] => file.replaceAll('\r\n ', '').split('\r\n');

describe('Offene Aufgaben', () => {
  const plantings = [aPlanting({ done: [{ kind: 'plantOut', year: 2027 }] })];

  it('lassen Vergangenes und Abgehaktes weg', () => {
    const kinds = (day: number) =>
      openTasks(aGarden(...plantings), 2027, GERMANY, day).map(({ kind }) => kind);
    expect(kinds(on(1, 1))).toEqual(['feed', 'harvest', 'clear']);
    expect(kinds(on(1, 7))).toEqual(['harvest', 'clear']);
    expect(kinds(on(1, 10))).toEqual(['clear']);
    expect(kinds(on(1, 12))).toEqual([]);
  });
});

describe('Kalenderdatei', () => {
  it('enthält ganztägige Termine mit Erinnerung', () => {
    const lines = unfold(writeCalendar([ENTRY], 9, WRITTEN_AT));
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines).toContain('DTSTART;VALUE=DATE:20270517');
    expect(lines).toContain('DTSTAMP:20270210T112233Z');
    expect(lines).toContain('TRIGGER:PT9H');
    expect(lines.slice(-2)).toEqual(['END:VCALENDAR', '']);
    expect(unfold(writeCalendar([ENTRY], -6, WRITTEN_AT))).toContain('TRIGGER:-PT6H');
  });

  it('schützt Zeichen, die im Format eine Bedeutung haben', () => {
    const file = writeCalendar([{ ...ENTRY, description: 'Eins, zwei; drei\\vier\nfünf' }], 9, WRITTEN_AT);
    expect(unfold(file)).toContain('DESCRIPTION:Eins\\, zwei\\; drei\\\\vier\\nfünf');
  });

  it('hält für jede Aufgabe des Beispielgartens die Zeilenlänge ein und vergibt jede Kennung einmal', () => {
    const tasks = openTasks(EXAMPLE_GARDEN, EXAMPLE_YEAR, GERMANY, on(1, 1, EXAMPLE_YEAR));
    const entries = tasks.map((task) => calendarEntry(task, EXAMPLE_GARDEN.beds));
    const file = writeCalendar(entries, 9, WRITTEN_AT);
    const sizes = file.split('\r\n').map((line) => new TextEncoder().encode(line).length);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(75);
    expect(new Set(entries.map(({ id }) => id)).size).toBe(tasks.length);
    expect(unfold(file).filter((line) => line === 'BEGIN:VEVENT')).toHaveLength(tasks.length);
    // Mehr nimmt Google Kalender nicht an.
    expect(file.length).toBeLessThan(1_000_000);
  });

  it('nennt im Termin den Ort und die Schritte', () => {
    const entry = calendarEntry({ day: on(17, 5), kind: 'plantOut', plantings: [aPlanting()] }, [BED]);
    expect(entry.title).toBe('Tomate auspflanzen');
    expect(entry.description).toMatch(/^Testbeet\n\nDu brauchst: .+\n\n1\. /);
  });
});
