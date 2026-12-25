/** Ein Ort, den man suchen kann. Beobachtet wird die Natur meist in einem Nachbarort. */
export interface Town {
  readonly name: string;
  readonly district: string;
  /** Name des Beobachtungsorts, dessen Natur am besten passt. */
  readonly station: string;
  readonly thousandInhabitants: number;
}

/** So stehen Orte in der Datei: „Worpswede;Osterholz-Scharmbeck:31“, die Zahl nennt die Einwohner in Tausend. */
export interface TownGroup {
  readonly district: string;
  readonly station: string;
  readonly towns: string;
}

export type TownSearch = (query: string, limit: number) => Town[];

interface SearchEntry {
  readonly town: Town;
  readonly name: string;
  readonly district: string;
}

const NO_MATCH = Infinity;
const alphabetical = new Intl.Collator('de');

export function readTowns(groups: readonly TownGroup[]): Town[] {
  return groups.flatMap(({ district, station, towns }) =>
    towns.split(';').map((entry) => {
      const [name = '', thousands = '0'] = entry.split(':');
      return { name, district, station, thousandInhabitants: Number(thousands) };
    }),
  );
}

/**
 * Sucht Orte nach den Anfängen ihrer Wörter. Der Landkreis darf mit in der Eingabe stehen: „Neustadt Harburg“.
 * Die Suchtexte entstehen einmal vorab, damit auch 80.000 Orte beim Tippen nicht bremsen.
 */
export function createTownSearch(towns: readonly Town[]): TownSearch {
  const entries = towns.map((town) => ({
    town,
    name: searchText(town.name),
    district: searchText(town.district),
  }));
  return (query, limit) => {
    const wanted = searchText(query);
    if (!wanted.trim()) return [];
    return entries
      .map((entry) => ({ town: entry.town, rank: rankOf(entry, wanted) }))
      .filter(({ rank }) => rank !== NO_MATCH)
      .sort(
        (a, b) =>
          a.rank - b.rank ||
          b.town.thousandInhabitants - a.town.thousandInhabitants ||
          alphabetical.compare(a.town.name, b.town.name),
      )
      .slice(0, limit)
      .map(({ town }) => town);
  };
}

/**
 * Je kleiner, desto besser: Der Name beginnt mit genau diesen Wörtern, mit der Eingabe, enthält sie, oder erst
 * Name und Landkreis zusammen passen. So steht Frankfurt am Main vor einem Weiler namens Frankfurt.
 */
function rankOf({ name, district }: SearchEntry, wanted: string): number {
  if (name.startsWith(wanted)) return 0;
  if (name.startsWith(wanted.trimEnd())) return 1;
  const words = wanted.trim().split(' ');
  const missing = words.filter((word) => !name.includes(` ${word}`));
  if (missing.length === 0) return 2;
  const isCompleted = missing.length < words.length && missing.every((word) => district.includes(` ${word}`));
  return isCompleted ? 3 : NO_MATCH;
}

/** Nur Wörter, jedes zwischen Leerzeichen. „Halle (Saale)“ passt so auch zu „halle saale“. */
function searchText(text: string): string {
  const words =
    text
      .toLocaleLowerCase('de')
      .replaceAll('ß', 'ss')
      .match(/[\p{L}\d]+/gu) ?? [];
  return ` ${words.join(' ')} `;
}
