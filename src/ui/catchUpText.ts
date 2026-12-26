import { formatDayIn, yearOf } from '../domain/calendar';
import { plantById } from '../domain/catalog';
import type { CatchUp } from '../domain/catchUp';
import type { WoodyChore } from '../domain/woodyPlants';
import type { GardenDay, Planting } from '../domain/types';

/** Kurzer Hinweis neben einer verpassten Aufgabe. */
export interface CatchUpNote {
  readonly text: string;
  readonly isTooLate: boolean;
}

export function catchUpNote(catchUp: CatchUp, today: GardenDay): CatchUpNote {
  return {
    text: shortText(catchUp, today),
    isTooLate: catchUp.kind === 'tooLate' || catchUp.kind === 'harvestOver',
  };
}

/** An Baum und Hecke ist nichts im Weg: Es geht, bis die Zeit vorbei ist. */
export function woodyCatchUp({ work, until }: WoodyChore): CatchUp {
  return { kind: work === 'harvest' ? 'harvest' : 'care', until };
}

function shortText(catchUp: CatchUp, today: GardenDay): string {
  const date = (day: GardenDay): string => formatDayIn(day, yearOf(today));
  switch (catchUp.kind) {
    case 'start':
      if (catchUp.from > today) return `Passt erst ab ${date(catchUp.from)}`;
      return catchUp.until === today ? 'Geht nur noch heute' : `Geht noch bis ${date(catchUp.until)}`;
    case 'tooLate':
      return 'Zu spät für dieses Jahr';
    case 'care':
      return `Geht noch bis etwa ${date(catchUp.until)}`;
    case 'harvest':
      return `Geht noch bis etwa ${date(catchUp.until)}`;
    case 'harvestOver':
      return 'Für dieses Jahr vorbei';
    case 'clear':
      return catchUp.nextUp ? followerText(catchUp.nextUp, today) : 'Geht jederzeit';
  }
}

/** Was das für den Garten heißt und was jetzt zu tun ist, für das Fenster mit der Anleitung. */
export function catchUpAdvice(catchUp: CatchUp, today: GardenDay): string {
  const date = (day: GardenDay): string => formatDayIn(day, yearOf(today));
  switch (catchUp.kind) {
    case 'start': {
      const { from, until, reward } = catchUp;
      const isNow = from <= today;
      const chance = isNow
        ? `Das geht noch${until === today ? ', aber nur heute' : ` bis ${date(until)}`}.`
        : `Gerade passt es nicht, erst ab ${date(from)}.`;
      const verb = reward?.kind === 'bloom' ? 'blüht' : 'erntest';
      const result =
        reward && ` Dann ${verb} ${reward.kind === 'bloom' ? 'es' : 'du'} etwa ab ${date(reward.day)}.`;
      return `${chance}${result ?? ''} ${ALREADY_THERE}`;
    }
    case 'tooLate': {
      const reason = catchUp.nextUp
        ? `Dafür ist es zu spät: Ab ${date(catchUp.nextUp.from)} braucht ${nameOf(catchUp.nextUp)} den Platz, und so schnell wird hier nichts mehr fertig.`
        : 'Dafür ist es dieses Jahr zu spät.';
      return `${reason} ${ALREADY_THERE} Sonst nimm die Pflanze aus dem Plan. Dann ist der Platz frei für etwas anderes.`;
    }
    case 'care':
      return `Das lohnt sich noch bis etwa ${date(catchUp.until)}. Danach lass es, nächstes Jahr ist wieder Gelegenheit.`;
    case 'harvest':
      return `Du kannst noch bis etwa ${date(catchUp.until)} ernten. Sieh bald nach, ob schon etwas reif ist.`;
    case 'harvestOver':
      return 'Für dieses Jahr ist die Ernte vorbei. Die Pflanze bleibt stehen und trägt nächstes Jahr wieder. Hak die Aufgabe ab, dann verschwindet sie.';
    case 'clear':
      return catchUp.nextUp
        ? `${followerText(catchUp.nextUp, today)}. Mach den Platz vorher frei.`
        : 'Das hat Zeit und geht jederzeit. Ist hier nie etwas gewachsen, hak die Aufgabe einfach ab.';
  }
}

const ALREADY_THERE = 'Steht die Pflanze längst im Beet, hak die Aufgabe einfach ab.';

function followerText(nextUp: Planting, today: GardenDay): string {
  return nextUp.from <= today
    ? `Eilt: ${nameOf(nextUp)} soll schon hier stehen`
    : `Geht noch, ab ${formatDayIn(nextUp.from, yearOf(today))} kommt ${nameOf(nextUp)}`;
}

function nameOf({ plantId }: Planting): string {
  return plantById(plantId).name;
}
