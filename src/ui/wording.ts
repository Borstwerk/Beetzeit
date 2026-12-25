import { plantById } from '../domain/catalog';
import { formatDay } from '../domain/calendar';
import { firstHarvestDay, growthAt } from '../domain/growth';
import type { SeasonEvent, SeasonEventKind } from '../domain/season';
import type { DayOfYear, Evidence, Planting, RelationKind } from '../domain/types';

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

const EVENT_TEXT: Readonly<Record<SeasonEventKind, (name: string) => string>> = {
  sow: (name) => `${name} säen`,
  plantOut: (name) => `${name} auspflanzen`,
  harvest: (name) => `${name} ernten`,
  bloom: (name) => `${name} blüht`,
  clear: (name) => `${name} abräumen`,
};

export function eventText(event: SeasonEvent): string {
  return EVENT_TEXT[event.kind](plantById(event.planting.plantId).name);
}

/** Was macht die Pflanze an diesem Tag? */
export function phaseText(planting: Planting, day: DayOfYear): string {
  const plant = plantById(planting.plantId);
  const state = growthAt(plant, planting, day);
  if (!state) return day < planting.from ? 'Noch nicht im Beet.' : 'Schon abgeräumt.';

  const isCompanion = plant.category === 'companion';
  if (state.phase === 'growing') {
    const harvest = firstHarvestDay(plant, planting);
    if (harvest === undefined) return 'Wächst.';
    if (harvest <= day) return 'Erntezeit ist vorbei.';
    return isCompanion
      ? `Blüht etwa ab ${formatDay(harvest)}.`
      : `Erste Ernte etwa am ${formatDay(harvest)}.`;
  }
  if (state.phase === 'fading') return 'Geht zu Ende und macht bald Platz.';
  return isCompanion ? 'Steht in Blüte.' : 'Kann geerntet werden.';
}

export function standingText(planting: Planting): string {
  if (plantById(planting.plantId).perennial) return 'Dauerkultur, bleibt das ganze Jahr stehen.';
  return `Im Beet vom ${formatDay(planting.from)} bis ${formatDay(planting.to)}.`;
}

/** Name, bei mehreren gleichen Pflanzungen mit Nummer. */
export function plantingLabel(planting: Planting, all: readonly Planting[]): string {
  const { name } = plantById(planting.plantId);
  const same = all.filter((other) => other.plantId === planting.plantId);
  return same.length > 1 ? `${name} ${same.indexOf(planting) + 1}` : name;
}
