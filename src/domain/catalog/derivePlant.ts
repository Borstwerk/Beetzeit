import type { OwnPlant, Plant } from '../types';

/** Die vollständige Pflanze: Was für die Sorte nicht eingetragen ist, kommt von der Grundlage. */
export function derivePlant(base: Plant, own: OwnPlant): Plant {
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
