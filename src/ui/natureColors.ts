import { NATURE_SEASONS, type NatureSeason } from '../domain/region';

/** Farben der zehn Jahreszeiten, angelehnt an ihre Zeigerpflanzen: Forsythiengelb, Apfelblüte, Eichenlaub. */
const COLORS = [
  '#a9b98a',
  '#f2cf3a',
  '#f0a9bd',
  '#cfe3a0',
  '#7fb858',
  '#d9892f',
  '#7a3f63',
  '#a8763c',
  '#c65f2e',
  '#8fa3b3',
];

export function natureColor(season: NatureSeason): string {
  return COLORS[NATURE_SEASONS.indexOf(season)] ?? '#8fa3b3';
}
