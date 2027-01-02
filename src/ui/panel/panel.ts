import type { BedGroup } from '../../domain/bedGroup';
import type { BedYear } from '../../domain/bedYear';
import type { NatureSeason } from '../../domain/region';
import type { Chore } from '../../domain/chores';
import type { Area, Garden, GardenDay, Planting } from '../../domain/types';
import type { WeatherReport } from '../../domain/weather';
import { h } from '../dom';
import { contentFor } from './panelContent';
import { createPlantPicker } from './plantPicker';
import type { SiteState } from './siteOverview';

export interface PanelActions {
  readonly onSelect: (plantingId: string | undefined) => void;
  /** Erklären, wie eine Aufgabe geht. Eigene Aufgaben lassen sich dabei ändern. */
  readonly onOpenTask: (task: Chore) => void;
  readonly onSetDone: (task: Chore, done: boolean) => void;
  /** Eigene Aufgaben ansehen, eintragen und ändern. */
  readonly onOpenOwnTasks: () => void;
  readonly onShowSoil: () => void;
  /** Den Garten von oben zum Anordnen öffnen. */
  readonly onArrangeGarden: () => void;
  readonly onSelectBed: (bedId: string) => void;
  /** Uhrzeit für Licht und Schatten. */
  readonly onChangeHour: (hour: number) => void;
  readonly onNewBed: () => void;
  /** Zeigt nacheinander, was wo zu finden ist. */
  readonly onTour: () => void;
  readonly onBackUp: () => void;
  /** Später noch einmal ans Sichern erinnern. */
  readonly onPostponeBackup: () => void;
  readonly onFillBed: () => void;
  /** Verwirft den Plan für das gezeigte Jahr und macht einen neuen. */
  readonly onReplanBed: () => void;
  readonly onPrint: () => void;
  /** Lässt das Beet einmal durchs ganze Jahr wachsen. */
  readonly onWatchFilm: () => void;
  /** Das 3D-Bild als Datei ausgeben. */
  readonly onSavePicture: () => void;
  /** Termine für den eigenen Kalender ausgeben. */
  readonly onRemind: () => void;
  /** Neuer Tagebucheintrag, auf Wunsch zu einer Pflanzung. */
  readonly onWriteEntry: (planting?: Planting) => void;
  readonly onOpenJournal: () => void;
  /** Hilft herauszufinden, was einer Pflanze fehlt, auf Wunsch einer bestimmten. */
  readonly onFindCause: (planting?: Planting) => void;
  readonly onExplainWatering: () => void;
  /** Übernimmt den Plan des Vorjahrs in dieses Jahr. */
  readonly onRepeatInto: (year: number) => void;
  readonly onChooseRegion: () => void;
  readonly onTurnOnWeather: () => void;
  readonly onTurnOffWeather: () => void;
  /** Der Nutzer hat gesehen, wonach die Frage zu dieser Jahreszeit fragt. */
  readonly onConfirmSeason: (season: NatureSeason) => void;
  readonly onForgetSeason: () => void;
  readonly onPlant: (planting: Planting) => void;
  readonly onCancelPick: () => void;
  /** Fragt eine eigene Pflanze ab. `onCreate` erfährt ihren Namen, bevor sie in der Liste steht. */
  readonly onCreatePlant: (suggestedName: string, onCreate: (name: string) => void) => void;
  /** Gibt zurück, ob die Änderung möglich war. */
  readonly onChange: (planting: Planting) => boolean;
  readonly onRemove: (planting: Planting) => void;
  /** Fragt, welche Sorte im Beet steht. */
  readonly onChooseVariety: (planting: Planting) => void;
  readonly onMove: (isMoving: boolean) => void;
}

export interface PanelState {
  readonly garden: Garden;
  /** Alles, was zusammen im Bild steht. Danach richten sich die Aufgaben. */
  readonly group: BedGroup;
  /** Das gewählte Beet daraus. */
  readonly bedYear: BedYear;
  /** Der gezeigte Tag. */
  readonly day: GardenDay;
  /** Der wirkliche Tag. Verpasst ist nur, was davor liegt. */
  readonly today: GardenDay;
  readonly selectedId: string | undefined;
  readonly area: Area | undefined;
  readonly isMoving: boolean;
  readonly isSoilView: boolean;
  /** Nur, wenn der ganze Garten zu sehen ist. */
  readonly site: SiteState | undefined;
  readonly canShowSoil: boolean;
  /** Nur, solange ein 3D-Bild zu sehen ist. */
  readonly canSavePicture: boolean;
  readonly canWatchFilm: boolean;
  /** Das unveränderte Beispiel. */
  readonly isExample: boolean;
  readonly hasOwnBed: boolean;
  /** Fehlt im Beispiel, denn dort steht nichts wirklich draußen. */
  readonly weather: WeatherReport | undefined;
  /** Seit der letzten Sicherungsdatei ist viel dazugekommen. */
  readonly needsBackup: boolean;
  readonly canFillBed: boolean;
  /** Es gibt einen Plan, von dem noch nicht alles in der Erde ist. */
  readonly canReplanBed: boolean;
  /** Jahr, in das sich ein Plan übernehmen lässt: das gezeigte oder das danach. */
  readonly repeatInto: number | undefined;
  /** Jahreszeit, nach der gerade gefragt werden kann. */
  readonly question: NatureSeason | undefined;
}

interface Panel {
  readonly element: HTMLElement;
  update(state: PanelState): void;
}

/** Seitenleiste: Was ist los, was wächst hier, und was passt auf eine freie Stelle? */
export function createPanel(actions: PanelActions): Panel {
  const element = h('aside', {
    class: 'panel',
    attributes: { 'aria-label': 'Einzelheiten', tabindex: '-1' },
  });
  const picker = createPlantPicker(actions);
  let shownKey = '';
  let shown: Pick<PanelState, 'group' | 'bedYear'> | undefined;

  return {
    element,
    update(state) {
      const content = contentFor(state, actions, picker);
      // Beim Abspielen ändert sich der Tag laufend, der Inhalt aber selten.
      const isSameGarden = state.group === shown?.group && state.bedYear === shown.bedYear;
      if (content.key === shownKey && isSameGarden) return;
      const isSameTopic = topicOf(content.key) === topicOf(shownKey);
      shownKey = content.key;
      shown = state;
      const focused = element.contains(document.activeElement) ? document.activeElement : null;
      element.replaceChildren(...content.render());
      if (!isSameTopic) element.scrollTop = 0;
      if (focused) restoreFocus(element, focused);
    },
  };
}

/** Art des Inhalts samt Pflanzung, ohne die Einzelheiten dahinter. */
function topicOf(key: string): string {
  return key.split('|', 2).join('|');
}

/** Nach dem Neuzeichnen landet der Fokus wieder am selben Bedienelement, sonst an der Leiste selbst. */
function restoreFocus(panel: HTMLElement, previous: Element): void {
  const key = previous instanceof HTMLElement ? previous.dataset.focusKey : undefined;
  const same = [...panel.querySelectorAll<HTMLElement>('[data-focus-key]')].find(
    (candidate) => candidate.dataset.focusKey === key && !candidate.matches(':disabled'),
  );
  (same ?? panel).focus({ preventScroll: same !== undefined });
}
