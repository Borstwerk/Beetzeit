import { yearOf } from '../domain/calendar';
import { followNature } from '../domain/followNature';
import type { NatureSeason } from '../domain/region';
import {
  addReport,
  currentQuestion,
  readReports,
  regionInYear,
  reportsIn,
  seenThisWeek,
  writeReports,
  type SeasonReport,
} from '../domain/seasonReports';
import { countedText } from '../ui/wording';
import { readSetting, writeSetting } from './browserStorage';
import { EXAMPLE_GARDEN } from './exampleGarden';
import type { Announce, GardenEditor } from './gardenEditor';
import type { AppState, Store } from './state';
import { today } from './clock';

/** Getrennt vom Garten gespeichert, so wie der Ort: Blühtermine verraten ungefähr, wo jemand wohnt. */
const KEY = 'beetzeit.meldungen';

export function loadReports(): readonly SeasonReport[] {
  return readReports(readSetting(KEY));
}

/** Die freiwillige Frage zur Jahreszeit. Nur für das laufende Jahr, denn nur das lässt sich draußen sehen. */
export function questionFor({ region, reports }: AppState, year: number): NatureSeason | undefined {
  return year === yearOf(today()) ? currentQuestion(region, reports, today()) : undefined;
}

export interface Reporting {
  /** „Ja, das sehe ich“: stellt die Naturuhr für dieses Jahr nach und rückt die geplanten Termine mit. */
  readonly confirm: (season: NatureSeason) => void;
  /** Vergisst die letzte Beobachtung dieses Jahres. */
  readonly forgetLast: () => void;
}

export function createReporting(store: Store, editor: GardenEditor, announce: Announce): Reporting {
  const save = (reports: readonly SeasonReport[]): void => {
    store.update({ reports });
    writeSetting(KEY, reports.length ? writeReports(reports) : undefined);
  };
  return {
    confirm(season) {
      const { region, reports, garden } = store.state;
      const now = today();
      const updated = addReport(reports, { season, day: seenThisWeek(now) });
      const [before, after] = [reports, updated].map((known) => regionInYear(region, known, yearOf(now)));
      save(updated);
      // Das Beispiel bleibt unberührt, sonst gälte es als eigener Garten.
      const isExample = garden === EXAMPLE_GARDEN;
      const moves = isExample || !before || !after ? [] : followNature(garden, before, after, now);
      if (moves.length === 0) {
        announce('Danke! Neue Vorschläge richten sich danach.');
        return;
      }
      editor.changePlantings(moves.map((move) => move.after));
      const count = countedText(moves.length, 'geplanter Termin passt', 'geplante Termine passen');
      announce(`Danke! ${count} jetzt zu diesem Jahr.`, { undo: true });
    },
    forgetLast() {
      const { reports } = store.state;
      const last = reportsIn(reports, yearOf(today())).at(-1);
      if (!last) return;
      save(reports.filter((report) => report !== last));
      announce('Vergessen. Verschobene Termine holst du oben mit dem Pfeil zurück.');
    },
  };
}
