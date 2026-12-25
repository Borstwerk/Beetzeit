import { dayOf } from '../domain/calendar';
import type { Bed, DayOfYear, Planting } from '../domain/types';

/** Beispielgarten für den Prototyp: ein Hochbeet mit vier Jahren Geschichte. */
export const DEMO_BED: Bed = { id: 'hochbeet', name: 'Hochbeet am Zaun', cols: 8, rows: 5 };
export const DEMO_YEAR = 2027;
/** Breitengrad in der Mitte Deutschlands. Bestimmt den Sonnenstand. */
export const DEMO_LATITUDE = 51;

type Rect = readonly [x: number, y: number, w: number, h: number];

function planting(year: number, plantId: string, rect: Rect, from: string, to: string): Planting {
  const [x, y, w, h] = rect;
  return {
    id: `${year}-${plantId}-${x}-${y}`,
    bedId: DEMO_BED.id,
    plantId,
    year,
    area: { x, y, w, h },
    from: parseDay(from),
    to: parseDay(to),
  };
}

/** Von früheren Jahren zählt nur, was wo stand. */
function past(year: number, plantId: string, rect: Rect): Planting {
  return planting(year, plantId, rect, '1.1.', '31.12.');
}

/** Liest ein Datum wie `17.5.` */
function parseDay(text: string): DayOfYear {
  const [day = 1, month = 1] = text.split('.').map(Number);
  return dayOf(day, month);
}

export const DEMO_PLANTINGS: readonly Planting[] = [
  // Vorkulturen: nutzen den Platz, bis es warm genug für Tomaten ist
  planting(2027, 'radieschen', [0, 0, 4, 1], '20.3.', '8.5.'),
  planting(2027, 'spinat', [0, 1, 4, 1], '15.3.', '12.5.'),
  planting(2027, 'pfluecksalat', [4, 0, 2, 2], '25.3.', '14.5.'),
  planting(2027, 'rucola', [6, 0, 2, 2], '1.4.', '15.5.'),
  // Sommer
  planting(2027, 'tomate', [0, 0, 2, 2], '17.5.', '10.10.'),
  planting(2027, 'tomate', [2, 0, 2, 2], '17.5.', '10.10.'),
  planting(2027, 'stangenbohne', [4, 0, 2, 1], '18.5.', '30.9.'),
  planting(2027, 'basilikum', [4, 1, 2, 1], '22.5.', '20.9.'),
  planting(2027, 'paprika', [6, 0, 2, 2], '20.5.', '12.10.'),
  planting(2027, 'kopfsalat', [0, 2, 4, 1], '10.4.', '16.6.'),
  planting(2027, 'moehre', [4, 2, 4, 1], '1.4.', '20.8.'),
  planting(2027, 'mangold', [0, 3, 2, 1], '25.4.', '5.11.'),
  planting(2027, 'petersilie', [2, 3, 1, 1], '1.4.', '20.11.'),
  planting(2027, 'kohlrabi', [3, 3, 2, 2], '20.4.', '30.6.'),
  planting(2027, 'tagetes', [0, 4, 2, 1], '16.5.', '25.10.'),
  planting(2027, 'ringelblume', [2, 4, 1, 1], '15.4.', '15.10.'),
  planting(2027, 'erdbeere', [5, 3, 3, 2], '1.1.', '31.12.'),
  // Nachkulturen
  planting(2027, 'buschbohne', [0, 2, 4, 1], '20.6.', '22.9.'),
  planting(2027, 'brokkoli', [3, 3, 2, 2], '5.7.', '31.10.'),
  planting(2027, 'feldsalat', [4, 2, 4, 1], '28.8.', '30.11.'),
  planting(2027, 'winterportulak', [0, 0, 8, 2], '14.10.', '30.11.'),
];

export const DEMO_HISTORY: readonly Planting[] = [
  past(2026, 'zucchini', [0, 0, 4, 4]),
  past(2026, 'lauch', [4, 0, 4, 2]),
  past(2026, 'kopfsalat', [4, 2, 4, 1]),
  past(2026, 'basilikum', [0, 4, 5, 1]),
  past(2026, 'erdbeere', [5, 3, 3, 2]),

  past(2025, 'sonnenblume', [0, 0, 2, 2]),
  past(2025, 'kartoffel', [2, 0, 3, 2]),
  past(2025, 'suesskartoffel', [5, 0, 3, 2]),
  past(2025, 'spinat', [0, 2, 8, 1]),
  past(2025, 'erbse', [0, 3, 5, 2]),
  past(2025, 'erdbeere', [5, 3, 3, 2]),

  past(2024, 'phacelia', [0, 0, 4, 2]),
  past(2024, 'mais', [4, 0, 4, 2]),
  past(2024, 'rote_bete', [0, 2, 4, 1]),
  past(2024, 'feldsalat', [4, 2, 4, 1]),
  past(2024, 'zwiebel', [0, 3, 8, 2]),

  past(2023, 'buschbohne', [0, 0, 4, 2]),
  past(2023, 'dill', [4, 0, 4, 2]),
  past(2023, 'mangold', [0, 2, 8, 1]),
  past(2023, 'schwarzwurzel', [0, 3, 8, 2]),
];
