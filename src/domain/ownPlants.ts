import { gardenDay } from './calendar';
import { PLANTS, learnPlant, plantById, shortName } from './catalog';
import { journalOf } from './journal';
import { GERMANY } from './region';
import { schedulePlant } from './schedule';
import type { Garden, OwnPlant, Plant } from './types';

const ANY_YEAR = 2000;

export function ownPlantsOf({ ownPlants }: Garden): readonly OwnPlant[] {
  return ownPlants ?? [];
}

/** Alles, was in diesem Garten zur Wahl steht, Eigenes zuerst. */
export function plantsFor(garden: Garden): Plant[] {
  return [...ownPlantsOf(garden).map(({ id }) => plantById(id)), ...PLANTS];
}

/** Die vollständige Pflanze: Was nicht selbst eingetragen ist, kommt von der Grundlage. */
export function completePlant(own: OwnPlant): Plant {
  const base = plantById(own.basedOn);
  const { sow, sowAgain, plantOut, ...otherMonths } = base.calendar;
  const usualStart = {
    ...(sow ? { sow } : {}),
    ...(sowAgain ? { sowAgain } : {}),
    ...(plantOut ? { plantOut } : {}),
  };
  const start = own.start && (plantOut ? { plantOut: own.start } : { sow: own.start });
  const tip = own.note ?? base.tip;
  return {
    ...base,
    id: own.id,
    name: own.name,
    basedOn: base.id,
    relationsLike: base.relationsLike ?? base.id,
    spacing: own.spacing ?? base.spacing,
    calendar: { ...otherMonths, ...(start ?? usualStart), ...(own.harvest ? { harvest: own.harvest } : {}) },
    growth: {
      ...base.growth,
      ...(own.heightCm ? { heightCm: own.heightCm } : {}),
      ...(own.daysToHarvest ? { daysToHarvest: own.daysToHarvest } : {}),
      ...(own.color ? { accent: own.color } : {}),
    },
    ...(tip ? { tip } : {}),
  };
}

/** Warum es mit diesen Angaben nicht geht – oder `undefined`. */
export function ownPlantProblem(garden: Garden, own: OwnPlant): string | undefined {
  const isSame = ({ id, name }: Plant): boolean =>
    id !== own.id && name.toLocaleLowerCase('de') === own.name.toLocaleLowerCase('de');
  if (plantsFor(garden).some(isSame)) return `„${own.name}“ gibt es schon. Nimm einen anderen Namen.`;
  const wholeYear = { from: -Infinity, to: Infinity };
  const schedule = schedulePlant(completePlant(own), gardenDay(ANY_YEAR, 1), wholeYear, { region: GERMANY });
  return 'reason' in schedule
    ? 'So wird sie nicht rechtzeitig reif. Prüf die Monate und die Tage bis zur Ernte.'
    : undefined;
}

/**
 * Nimmt eine eigene Pflanze auf. Mit `replacedId` tritt sie an die Stelle einer anderen, auch im Beet und
 * im Tagebuch. Eine geänderte Pflanze bekommt immer eine neue Kennung: So bleibt jeder frühere Stand des
 * Gartens gültig, auch beim Rückgängigmachen.
 */
export function withOwnPlant(garden: Garden, own: OwnPlant, replacedId?: string): Garden {
  learnPlant(completePlant(own));
  const known = ownPlantsOf(garden);
  if (!known.some(({ id }) => id === replacedId)) return { ...garden, ownPlants: [...known, own] };
  const rename = <T extends { readonly plantId?: string }>(entry: T): T =>
    entry.plantId === replacedId ? { ...entry, plantId: own.id } : entry;
  return {
    ...garden,
    ownPlants: known.map((other) => (other.id === replacedId ? own : other)),
    plantings: garden.plantings.map(rename),
    ...(garden.journal ? { journal: garden.journal.map(rename) } : {}),
    ...(garden.seeds ? { seeds: garden.seeds.map(rename) } : {}),
  };
}

export function withoutOwnPlant(garden: Garden, plantId: string): Garden {
  return { ...garden, ownPlants: ownPlantsOf(garden).filter(({ id }) => id !== plantId) };
}

/** Steht sie in einem Beet, im Tagebuch oder auf einer Samentüte? Dann darf sie nicht verschwinden. */
export function isInUse(garden: Garden, plantId: string): boolean {
  return [...garden.plantings, ...journalOf(garden), ...(garden.seeds ?? [])].some(
    (entry) => entry.plantId === plantId,
  );
}

/** „Harzfeuer-Tomate“ ist wohl eine Tomate. Es zählt der längste Name, der darin vorkommt. */
export function guessBase(name: string): Plant | undefined {
  const text = name.toLocaleLowerCase('de');
  return PLANTS.filter((plant) => text.includes(shortName(plant).toLocaleLowerCase('de'))).sort(
    (a, b) => shortName(b).length - shortName(a).length,
  )[0];
}
