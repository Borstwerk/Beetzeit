import { OPEN_END, dayOf, gardenDay } from '../domain/calendar';
import { withPastWoodyChoresDone } from '../domain/woodyPlants';
import { withPastDone } from '../domain/progress';
import { GERMANY } from '../domain/region';
import type { Bed, Garden, GardenDay, GardenSite, Planting } from '../domain/types';
import { today } from './clock';

/** Beispielgarten: ein Hochbeet mit vier Jahren Geschichte. */
const BED: Bed = { id: 'beispiel', name: 'Hochbeet am Zaun', kind: 'raised', cols: 8, rows: 5 };
export const EXAMPLE_YEAR = 2027;

type Rect = readonly [x: number, y: number, w: number, h: number];

function planting(year: number, plantId: string, rect: Rect, from: string, to?: string): Planting {
  const [x, y, w, h] = rect;
  return {
    id: `${BED.id}-${year}-${plantId}-${x}-${y}`,
    bedId: BED.id,
    plantId,
    area: { x, y, w, h },
    from: parseDay(year, from),
    to: to ? parseDay(year, to) : OPEN_END,
  };
}

/** Liest ein Datum wie `17.5.` */
function parseDay(year: number, text: string): GardenDay {
  const [day = 1, month = 1] = text.split('.').map(Number);
  return gardenDay(year, dayOf(day, month));
}

const PLANTINGS: readonly Planting[] = [
  // Vorkulturen: nutzen den Platz, bis es warm genug für Tomaten ist
  planting(2027, 'radieschen', [0, 0, 4, 1], '20.3.', '8.5.'),
  planting(2027, 'spinat', [0, 1, 4, 1], '15.3.', '12.5.'),
  planting(2027, 'pfluecksalat', [4, 0, 2, 2], '15.3.', '14.5.'),
  planting(2027, 'rucola', [6, 0, 2, 2], '1.4.', '15.5.'),
  // Sommer
  planting(2027, 'tomate', [0, 0, 2, 2], '17.5.', '25.9.'),
  planting(2027, 'tomate', [2, 0, 2, 2], '17.5.', '25.9.'),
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
  // Nachkulturen
  planting(2027, 'buschbohne', [0, 2, 4, 1], '20.6.', '22.9.'),
  planting(2027, 'brokkoli', [3, 3, 2, 2], '5.7.', '31.10.'),
  planting(2027, 'feldsalat', [4, 2, 4, 1], '28.8.', '30.11.'),
  planting(2027, 'winterportulak', [0, 0, 4, 2], '26.9.', '30.11.'),

  // Vorjahre
  planting(2026, 'zucchini', [0, 0, 4, 4], '18.5.', '10.10.'),
  planting(2026, 'lauch', [4, 0, 4, 2], '1.6.', '20.11.'),
  planting(2026, 'kopfsalat', [4, 2, 4, 1], '12.4.', '20.6.'),
  planting(2026, 'basilikum', [0, 4, 5, 1], '20.5.', '20.9.'),

  planting(2025, 'sonnenblume', [0, 0, 2, 2], '25.4.', '30.9.'),
  planting(2025, 'kartoffel', [2, 0, 4, 2], '15.4.', '30.8.'),
  planting(2025, 'suesskartoffel', [6, 0, 2, 2], '20.5.', '10.10.'),
  planting(2025, 'kohlrabi', [0, 2, 8, 1], '20.4.', '30.6.'),
  planting(2025, 'erbse', [0, 3, 5, 2], '1.4.', '10.7.'),
  planting(2025, 'erdbeere', [5, 3, 3, 2], '20.7.'),

  planting(2024, 'phacelia', [0, 0, 4, 2], '1.5.', '10.9.'),
  planting(2024, 'mais', [4, 0, 4, 2], '15.5.', '20.9.'),
  planting(2024, 'rote_bete', [0, 2, 4, 1], '1.5.', '20.9.'),
  planting(2024, 'feldsalat', [4, 2, 4, 1], '25.8.', '15.12.'),
  planting(2024, 'zwiebel', [0, 3, 8, 2], '25.3.', '20.8.'),

  planting(2023, 'buschbohne', [0, 0, 4, 2], '20.5.', '20.8.'),
  planting(2023, 'dill', [4, 0, 4, 2], '15.4.', '1.8.'),
  planting(2023, 'lauch', [0, 2, 8, 1], '1.6.', '10.11.'),
  planting(2023, 'schwarzwurzel', [0, 3, 8, 2], '15.3.', '10.11.'),
];

/** Das Beet steht sonnig vor dem Haus, der Baum wirft erst am Abend Schatten. */
const SITE: GardenSite = {
  cols: 36,
  rows: 28,
  places: { [BED.id]: { x: 13, y: 15 } },
  things: [
    { id: 'haus', kind: 'house', area: { x: 6, y: 0, w: 20, h: 9 }, heightM: 3 },
    { id: 'apfelbaum', kind: 'tree', area: { x: 1, y: 12, w: 9, h: 9 }, heightM: 3, plant: 'apple' },
    { id: 'weg', kind: 'path', area: { x: 23, y: 9, w: 4, h: 14 } },
    { id: 'hecke', kind: 'hedge', area: { x: 33, y: 2, w: 2, h: 22 }, heightM: 1 },
    { id: 'zaun', kind: 'fence', area: { x: 1, y: 26, w: 34, h: 1 }, heightM: 1 },
  ],
};

/** Wer das Beispiel öffnet, soll keine versäumten Aufgaben vorfinden. */
export const EXAMPLE_GARDEN: Garden = withPastWoodyChoresDone(
  {
    beds: [BED],
    site: SITE,
    plantings: PLANTINGS.map((entry) => withPastDone(entry, today(), GERMANY)),
  },
  today(),
  GERMANY,
);

/** Auch wer im Beispiel schon etwas ausprobiert hat, hat noch kein eigenes Beet. Umbenannt gilt es als eigenes. */
export function showsOnlyExample({ beds }: Garden): boolean {
  return beds.every(({ id, name }) => id === BED.id && name === BED.name);
}
