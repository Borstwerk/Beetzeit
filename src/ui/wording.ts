import { plantById, kindOf } from '../domain/catalog';
import { formatDay, formatDayIn, formatMonths, toDate, weekdayName, yearOf } from '../domain/calendar';
import { countedText } from '../domain/countedText';
import { measuresOf } from '../domain/bedMeasures';
import type { BedGroup } from '../domain/bedGroup';
import { recognizeShape, type BedShape } from '../domain/bedShape';
import { CELL_CM, isOpenEnded, plantCount } from '../domain/garden';
import { soilNeedOf } from '../domain/catalog/soilNeeds';
import { firstHarvestDay, growthAt } from '../domain/growth';
import { springShift, type Region } from '../domain/region';
import type { Chore } from '../domain/chores';
import { WOODY_PLANTS } from '../domain/catalog/woodyPlants';
import type { WoodyChore } from '../domain/woodyPlants';
import type {
  Area,
  Bed,
  BedMeasures,
  BedCover,
  Evidence,
  Garden,
  GardenDay,
  Harvest,
  OwnTask,
  Plant,
  PlantCalendar,
  Planting,
  SiteThing,
  SiteThingKind,
  RelationKind,
  SeasonEventKind,
  Spacing,
} from '../domain/types';

export const EVIDENCE_LABEL: Readonly<Record<Evidence, string>> = {
  proven: 'belegt',
  experience: 'Erfahrung',
  disputed: 'umstritten',
};

export const RELATION_LABEL: Readonly<Record<RelationKind, string>> = {
  good: 'Guter Nachbar',
  bad: 'Ungünstig',
  disputed: 'Umstritten',
  sameFamily: 'Gleiche Familie',
};

export const SHAPE_LABEL: Readonly<Record<BedShape, string>> = {
  rectangle: 'Rechteck',
  l: 'L-Form',
  u: 'U-Form',
  round: 'Rund',
  keyhole: 'Rund mit Weg',
  split: 'Weg in der Mitte',
};

export const FRESH_SOIL_IN_POTS =
  'Füll den Topf jedes Jahr mit frischer Erde. Dann braucht hier keine Pflanze eine Pause.';

/** Was aus der Nähe zu sehen ist: ein Beet oder alle Töpfe. */
export function gardenLabel({ kind }: Bed, { beds }: Pick<Garden, 'beds'>): string {
  if (kind !== 'pot') return 'Beet';
  return beds.filter((bed) => bed.kind === 'pot').length > 1 ? 'Töpfe' : 'Topf';
}

export function whereText({ members }: BedGroup): string {
  if (members.length > 1) return 'in deinen Töpfen';
  return members[0]?.bed.kind === 'pot' ? 'im Topf' : 'im Beet';
}

/** In welchen Töpfen etwas zu tun ist. Steht nur ein Beet im Bild, ist das klar und bleibt leer. */
export function placeText(bedIds: readonly string[], { members }: BedGroup): string {
  if (members.length < 2) return '';
  return members
    .filter(({ bed }) => bedIds.includes(bed.id))
    .map(({ bed }) => bed.name)
    .join(', ');
}

/** Wie viel Dünger eine Pflanze braucht, ohne Fachwörter. */
export const HUNGER_TEXT: Readonly<Record<Plant['demand'], string>> = {
  high: 'Hat großen Hunger und braucht viel Dünger.',
  medium: 'Braucht etwas Dünger.',
  low: 'Kommt mit wenig Dünger aus.',
  none: 'Braucht keinen Dünger und tut dem Boden gut.',
};

const TASK_TEXT: Readonly<Record<SeasonEventKind, (name: string) => string>> = {
  sow: (name) => `${name} säen`,
  plantOut: (name) => `${name} auspflanzen`,
  harvest: (name) => `${name} ernten`,
  bloom: (name) => `${name} blüht`,
  clear: (name) => `${name} abräumen`,
  cut: (name) => `${name} schneiden`,
  feed: (name) => `${name} düngen`,
  protect: (name) => `${name} vor Frost schützen`,
};

export function taskText(chore: Chore): string {
  if (chore.kind === 'own') return chore.task.text;
  if (chore.kind === 'woody') return woodyTaskText(chore);
  return TASK_TEXT[chore.kind](plantById(chore.plantings[0].plantId).name);
}

function woodyTaskText({ work, plants }: WoodyChore): string {
  const { name, many, fruits = name } = WOODY_PLANTS[plants[0].plant];
  if (work === 'harvest') return TASK_TEXT.harvest(fruits);
  return TASK_TEXT[work](plants.length > 1 ? many : name);
}

/** Wie „jeden Samstag“ oder „jeden Monat am 15.“. Leer bei allem, was nur einmal vorkommt. */
export function repeatText({ day, repeat }: Pick<OwnTask, 'day' | 'repeat'>): string {
  if (!repeat) return '';
  switch (repeat) {
    case 'weekly':
      return `jeden ${weekdayName(day)}`;
    case 'everyTwoWeeks':
      return `jeden zweiten ${weekdayName(day)}`;
    case 'monthly':
      return `jeden Monat am ${toDate(day).day}.`;
    case 'yearly':
      return `jedes Jahr am ${formatDay(day)}`;
  }
}

/** Was macht die Pflanze an diesem Tag? */
export function phaseText(planting: Planting, day: GardenDay, region: Region): string {
  const plant = plantById(planting.plantId);
  const state = growthAt(plant, planting, day, region);
  if (!state) return day < planting.from ? 'Noch nicht im Beet.' : 'Schon abgeräumt.';

  const isCompanion = plant.category === 'companion';
  if (state.phase === 'growing') {
    const year = yearOf(day);
    const harvest = [year, year + 1]
      .map((candidate) => firstHarvestDay(plant, planting, candidate, region))
      .find((first) => first !== undefined);
    if (harvest === undefined) return 'Wächst.';
    if (harvest <= day) return 'Erntezeit ist vorbei.';
    return isCompanion
      ? `Blüht etwa ab ${formatDayIn(harvest, year)}.`
      : `Erste Ernte etwa am ${formatDayIn(harvest, year)}.`;
  }
  if (state.phase === 'resting') return 'Ruht gerade und treibt im Frühling wieder aus.';
  if (state.phase === 'fading') return 'Geht zu Ende und macht bald Platz.';
  return isCompanion ? 'Steht in Blüte.' : 'Kann geerntet werden.';
}

/** Zeitraum im Beet. Jahreszahlen stehen nur dabei, wenn sie vom Bezugsjahr abweichen. */
export function periodText(planting: Planting, year: number): string {
  const from = formatDayIn(planting.from, year);
  return isOpenEnded(planting.to)
    ? `ab ${from}, bleibt stehen`
    : `${from} bis ${formatDayIn(planting.to, year)}`;
}

export function countText(planting: Planting): string {
  return plantsText(plantCount(plantById(planting.plantId), planting.area));
}

export function plantsText(count: number): string {
  return countedText(count, 'Pflanze', 'Pflanzen');
}

/** Wie „Rund um Lahr kommt der Frühling meist 8 Tage früher als im deutschen Durchschnitt.“ */
export function springText(region: Region): string {
  const shift = springShift(region);
  const days = countedText(Math.abs(shift), 'Tag', 'Tage');
  const comparison = shift === 0 ? 'wie' : `${days} ${shift < 0 ? 'früher als' : 'später als'}`;
  return `Rund um ${region.name} kommt der Frühling meist ${comparison} im deutschen Durchschnitt.`;
}

/** Ab einem Kilo in Kilo, sonst in Gramm: „3,2 kg“, „450 g“ oder „5 Stück“. */
export function harvestText({ amount, unit }: Harvest): string {
  if (unit === 'piece') return `${amount.toLocaleString('de-DE')} Stück`;
  if (amount < 1000) return `${amount} g`;
  return `${(amount / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} kg`;
}

/** Anbauzeiten als Zeilen wie „Säen: März bis April“. */
export function calendarText({ indoors, sow, sowAgain, plantOut, harvest }: PlantCalendar): string[] {
  const rows = [
    ['Auf der Fensterbank ziehen', [indoors]],
    ['Ins Beet säen', [sow, sowAgain]],
    ['Ins Beet pflanzen', [plantOut]],
    ['Ernten', [harvest]],
  ] as const;
  return rows.flatMap(([label, ranges]) => {
    const spans = ranges.filter((range) => range !== undefined).map(formatMonths);
    return spans.length > 0 ? [`${label}: ${spans.join(' und ')}`] : [];
  });
}

export function spacingText(spacing: Spacing): string {
  if ('side' in spacing) return `Platz: 1 Pflanze auf ${sizeText({ w: spacing.side, h: spacing.side })}`;
  return `Platz: ${plantsText(spacing.perCell)} auf ${sizeText({ w: 1, h: 1 })}`;
}

/** Fläche als „50 × 25 cm“. */
export function sizeText({ w, h }: Pick<Area, 'w' | 'h'>): string {
  return `${w * CELL_CM} × ${h * CELL_CM} cm`;
}

/** Maße als „154 × 506 cm“. */
export function measuresText({ width, length }: BedMeasures): string {
  return `${width} × ${length} cm`;
}

export function soilNeedText(plant: Plant): string {
  return `Erde: mindestens etwa ${soilNeedOf(kindOf(plant)).cm} cm tief`;
}

export const THING_LABEL: Readonly<Record<SiteThingKind, string>> = {
  house: 'Haus',
  shed: 'Schuppen oder Garage',
  tree: 'Baum',
  hedge: 'Hecke',
  fence: 'Zaun oder Mauer',
  path: 'Weg oder Terrasse',
};

/** Ist bekannt, was für ein Baum oder was für eine Hecke es ist, steht das da. */
export function thingLabel({ kind, plant }: Pick<SiteThing, 'kind' | 'plant'>): string {
  return plant ? WOODY_PLANTS[plant].name : THING_LABEL[kind];
}

/** Die Sonne steht hierzulande erst gegen 12:20 Uhr am höchsten, im Sommer nach der Uhr eine Stunde später. */
export function clockText(solarHour: number, day: GardenDay): string {
  const { month } = toDate(day);
  const isSummerTime = month >= 4 && month <= 10;
  return `Etwa ${Math.round(solarHour + 0.3 + (isSummerTime ? 1 : 0))} Uhr`;
}

/** Was die Sonnenstunden für ein Beet bedeuten, für Leute ohne Vorwissen. */
export function sunText(hours: number): string {
  if (hours >= 6) return `Sonnig, etwa ${hours} Stunden am Tag. Hier wächst alles.`;
  if (hours >= 4) {
    return `Etwa ${hours} Stunden Sonne am Tag. Gut für Salat, Möhren, Erbsen und Kohl. Tomaten und Gurken brauchen mehr.`;
  }
  if (hours === 3)
    return 'Eher schattig, etwa 3 Stunden Sonne am Tag. Das reicht für Salat, Spinat und Mangold.';
  return 'Hier ist es für Gemüse zu schattig. Ein anderer Platz lohnt sich.';
}

const COVER_LABEL: Readonly<Record<BedCover, string>> = {
  fleece: 'mit Vlies',
  coldFrame: 'Frühbeet',
  greenhouse: 'im Gewächshaus',
};

/** Größe und Besonderheiten, wie „200 × 100 cm, L-Form, 30 cm tiefe Erde“. */
export function bedText(bed: Bed): string {
  const { shape } = recognizeShape(bed) ?? {};
  return [
    measuresText(measuresOf(bed)),
    ...(bed.kind === 'pot' ? ['Topf'] : []),
    ...(bed.soil ? [shape ? SHAPE_LABEL[shape] : 'eigene Form'] : []),
    ...(bed.stoneFields ? ['Rand aus Pflanzsteinen'] : []),
    ...(bed.cover ? [COVER_LABEL[bed.cover]] : []),
    ...(bed.depthCm ? [`${bed.depthCm} cm tiefe Erde`] : []),
  ].join(', ');
}

/** Name, bei mehreren gleichen Pflanzungen mit Nummer. */
export function plantingLabel(planting: Planting, all: readonly Planting[]): string {
  const { name } = plantById(planting.plantId);
  const same = all.filter((other) => other.plantId === planting.plantId);
  return same.length > 1 ? `${name} ${same.indexOf(planting) + 1}` : name;
}
