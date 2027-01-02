import type { Garden, GardenNote } from './types';

export function notesOf({ notes }: Garden): readonly GardenNote[] {
  return notes ?? [];
}

/** Legt die Notiz an oder ersetzt die mit derselben Kennung. */
export function withNote(garden: Garden, note: GardenNote): Garden {
  const notes = notesOf(garden);
  const isKnown = notes.some(({ id }) => id === note.id);
  return {
    ...garden,
    notes: isKnown ? notes.map((other) => (other.id === note.id ? note : other)) : [...notes, note],
  };
}

export function withoutNote(garden: Garden, noteId: string): Garden {
  return { ...garden, notes: notesOf(garden).filter(({ id }) => id !== noteId) };
}

/** Wird ein Beet gelöscht, gilt das Wissen darüber weiter, nur eben für den ganzen Garten. */
export function notesWithoutBed({ notes }: Garden, bedId: string): Pick<Garden, 'notes'> {
  if (!notes) return {};
  return {
    notes: notes.map((note) => {
      const { bedId: home, ...rest } = note;
      return home === bedId ? rest : note;
    }),
  };
}

/** Schreibt dazu, von wem das Wissen stammt. Was schon einen Namen trägt, behält ihn über alle Besitzer hinweg. */
export function signedBy(name: string, notes: readonly GardenNote[]): GardenNote[] {
  return notes.map((note) => (name && !note.by ? { ...note, by: name } : note));
}
