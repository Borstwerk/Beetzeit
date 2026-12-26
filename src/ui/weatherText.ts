import { formatDay, weekdayName } from '../domain/calendar';
import { GROUND_FROST_BELOW, type DayWeather, type FrostWarning } from '../domain/weather';
import type { GardenDay } from '../domain/types';
import { listText } from './dialogs/planLines';

/** Was zu tun ist, bevor es kalt wird. */
export function frostText({ day, lowest, plants, hasPots }: FrostWarning): readonly string[] {
  const names = listText(plants.map(({ name }) => name));
  return [
    lowest <= 0
      ? `Am ${dateText(day)} sinkt es auf ${degrees(lowest)}.`
      : `Am ${dateText(day)} sinkt es auf ${degrees(lowest)}. In einer klaren Nacht kann es dann am Boden frieren.`,
    `Das schadet: ${names}. Leg am Abend vorher ein Vlies oder ein altes Bettlaken darüber und nimm es am Morgen wieder ab. Was schon reif ist, ernte lieber vorher.`,
    ...(hasPots ? ['Töpfe stellst du über Nacht an die Hauswand oder ins Haus.'] : []),
  ];
}

/** Wenn nichts zu tun ist: warum nicht. */
export function calmText(days: readonly DayWeather[], today: GardenDay): string {
  const nights = days.filter(({ day }) => day > today);
  const coldest = Math.min(...nights.map(({ lowest }) => lowest));
  if (nights.length === 0) return 'Für die nächsten Tage gibt es noch keine Vorhersage.';
  return coldest > GROUND_FROST_BELOW
    ? `In den nächsten Tagen ist kein Frost angesagt. Kälter als ${degrees(coldest)} wird es nicht.`
    : `In den nächsten Tagen wird es bis zu ${degrees(coldest)} kalt. Pflanzen, die gar keinen Frost vertragen, stehen dann nicht draußen.`;
}

export function rainText(litres: number): string {
  return `Heute und morgen fallen etwa ${litres} Liter Regen auf jeden Quadratmeter. Das ersetzt einmal Gießen. Was unter einem Dach steht, braucht trotzdem Wasser.`;
}

function dateText(day: GardenDay): string {
  return `${weekdayName(day)}, ${formatDay(day)},`;
}

function degrees(temperature: number): string {
  const rounded = Math.round(temperature);
  return `${rounded < 0 ? `−${-rounded}` : Math.abs(rounded)}\u00a0Grad`;
}
