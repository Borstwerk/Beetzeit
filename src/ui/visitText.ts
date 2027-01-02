import { DAYS_PER_YEAR } from '../domain/calendar';
import { countedText } from '../domain/countedText';
import type { Visit } from '../domain/plantFriend';
import type { GardenDay, Plant } from '../domain/types';

/** Woran ein Kind eine Höhe erkennt, ohne Zahlen zu kennen. Übliche Maße in Zentimetern. */
const AS_TALL_AS: readonly (readonly [heightCm: number, thing: string])[] = [
  [3, 'eine Kastanie'],
  [6, 'ein Ei'],
  [10, 'eine Tasse'],
  [18, 'ein neuer Bleistift'],
  [30, 'ein langes Lineal'],
  [45, 'der Sitz von einem Stuhl'],
  [75, 'ein Tisch'],
  [105, 'eine Türklinke'],
  [140, 'ein Kind aus der vierten Klasse'],
  [200, 'eine Tür'],
];
const BARELY_VISIBLE_CM = 2;
const TALLER_THAN_A_DOOR_CM = 230;

/** Jeden Tag etwas anderes, damit sich der nächste Besuch lohnt. */
const GAMES = [
  'Zähl meine Blätter. Sind es mehr als beim letzten Mal?',
  'Schau vorsichtig unter ein Blatt. Wohnt da jemand?',
  'Mal ein Bild von mir.',
  'Mach die Augen zu und hör hin. Was summt und raschelt hier?',
  'Such die kleinste Pflanze in meiner Nähe.',
] as const;

const WATER_TEST = 'Steck einen Finger neben mir in die Erde. Ist sie trocken? Dann habe ich Durst.';
const MEASURE = 'Miss nach: Wie groß bin ich wirklich?';

/** Was die Pflanze von sich erzählt. */
export function visitStory(visit: Visit, nickname: string, plant: Plant): string[] {
  const hello = `Hallo, ich bin ${nickname}! Die Großen nennen mich ${plant.name}.`;
  const isFlower = plant.category === 'companion';
  switch (visit.kind) {
    case 'notYet':
      return [hello, `${sleepsText(visit.daysLeft)}, dann komme ich ins Beet. Freust du dich schon?`];
    case 'gone':
      return [`${nickname} ist nicht mehr im Beet.`, 'Danke, dass du da warst und mitgeholfen hast!'];
    case 'asleep':
      return [
        hello,
        stayText(visit.daysHere),
        'Pst, ich schlafe gerade. Im Frühling wache ich auf und bekomme neue Blätter.',
      ];
    case 'awake':
      return [
        hello,
        [stayText(visit.daysHere), siblingsText(visit.siblings)].filter(Boolean).join(' '),
        heightText(visit.heightCm),
        ...outlook(visit, isFlower),
      ];
  }
}

/** Was es beim Besuch zu tun gibt. Wo nichts wächst, gibt es nichts zu tun. */
export function visitIdeas({ kind }: Visit, today: GardenDay): string[] {
  const game = GAMES[today % GAMES.length] ?? GAMES[0];
  return kind === 'awake' ? [WATER_TEST, MEASURE, game] : [];
}

function outlook(
  { mood, daysToRipe }: Extract<Visit, { readonly kind: 'awake' }>,
  isFlower: boolean,
): string[] {
  if (mood === 'fading') return ['Ich werde langsam müde und mache bald Platz für andere.'];
  if (mood === 'ripe') {
    return isFlower
      ? ['Schau mal, ich blühe!']
      : ['Ich glaube, ich bin reif! Frag einen Großen, bevor du mich pflückst oder probierst.'];
  }
  if (daysToRipe === undefined) return [];
  return [`${sleepsText(daysToRipe)}, dann ${isFlower ? 'blühe ich' : 'bin ich reif'}. Ungefähr jedenfalls.`];
}

function sleepsText(days: number): string {
  return `Noch ${days} Mal schlafen`;
}

function stayText(days: number): string {
  const years = Math.floor(days / DAYS_PER_YEAR);
  if (days === 0) return 'Heute bin ich ins Beet gekommen.';
  if (years > 0) return `Ich wohne schon seit ${countedText(years, 'Jahr', 'Jahren')} hier.`;
  return `Ich wohne schon seit ${countedText(days, 'Tag', 'Tagen')} hier.`;
}

function siblingsText(count: number): string {
  if (count === 0) return '';
  return count === 1 ? 'Neben mir wächst mein Zwilling.' : `Um mich herum wachsen ${count} Geschwister.`;
}

/** Die Höhe ist aus dem Wachstumsmodell geschätzt, und so soll es auch klingen. */
function heightText(heightCm: number): string {
  if (heightCm < BARELY_VISIBLE_CM) {
    return 'Ich bin noch winzig. Vielleicht siehst du mich gar nicht, dann bin ich noch in der Erde.';
  }
  if (heightCm > TALLER_THAN_A_DOOR_CM) return 'Ich glaube, ich bin schon höher als eine Tür.';
  const gap = ([height]: readonly [number, string]): number => Math.abs(Math.log(height / heightCm));
  const [nearest] = AS_TALL_AS.toSorted((a, b) => gap(a) - gap(b));
  return `Ich glaube, ich bin jetzt so hoch wie ${nearest?.[1] ?? 'du'}.`;
}
