import type { BedGroup } from '../../domain/bedGroup';
import type { BedYear } from '../../domain/bedYear';
import { overdueEvents } from '../../domain/progress';
import { natureSeasonAt, type NatureSeason } from '../../domain/region';
import { eventsBetween, standsOn, type Task } from '../../domain/season';
import type { Area, Garden, GardenDay, Planting } from '../../domain/types';
import { h } from '../dom';
import { phaseText } from '../wording';
import { plantDetails } from './plantDetails';
import { createPlantPicker } from './plantPicker';
import { seasonOverview, soilOverview } from './overview';
import { siteOverview, type SiteState } from './siteOverview';

const LOOK_AHEAD_DAYS = 14;

export interface PanelActions {
  readonly onSelect: (plantingId: string | undefined) => void;
  /** Erklären, wie eine Aufgabe geht. */
  readonly onShowGuide: (task: Task) => void;
  readonly onSetDone: (task: Task, done: boolean) => void;
  readonly onShowSoil: () => void;
  /** Den Garten von oben zum Anordnen öffnen. */
  readonly onArrangeGarden: () => void;
  readonly onSelectBed: (bedId: string) => void;
  /** Uhrzeit für Licht und Schatten. */
  readonly onChangeHour: (hour: number) => void;
  readonly onNewBed: () => void;
  readonly onBackUp: () => void;
  /** Später noch einmal ans Sichern erinnern. */
  readonly onPostponeBackup: () => void;
  readonly onFillBed: () => void;
  readonly onPrint: () => void;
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
  readonly isExample: boolean;
  /** Seit der letzten Sicherungsdatei ist viel dazugekommen. */
  readonly needsBackup: boolean;
  readonly canFillBed: boolean;
  /** Jahr, in das sich ein Plan übernehmen lässt: das gezeigte oder das danach. */
  readonly repeatInto: number | undefined;
  /** Jahreszeit, nach der gerade gefragt werden kann. */
  readonly question: NatureSeason | undefined;
}

export interface Panel {
  readonly element: HTMLElement;
  update(state: PanelState): void;
}

interface Content {
  /** Ändert sich genau dann, wenn neu gezeichnet werden muss. */
  readonly key: string;
  readonly render: () => HTMLElement[];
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

  const describe = (state: PanelState): Content => {
    const { group, bedYear, area, isMoving, canShowSoil } = state;
    const day = Math.round(state.day);
    const { site } = state;
    if (site) return { key: `site|${Math.round(state.day)}`, render: () => siteOverview(actions, site, day) };
    const selected = bedYear.plantings.find((planting) => planting.id === state.selectedId);
    if (selected) {
      const phase = phaseText(selected, day, bedYear.region);
      return {
        key: ['plant', selected.id, phase, state.today, isMoving, canShowSoil].join('|'),
        render: () => plantDetails(actions, state, selected, phase),
      };
    }
    if (area) {
      return {
        key: ['picker', day, area.x, area.y, area.w, area.h].join('|'),
        render: () =>
          picker.render({ garden: state.garden, bed: bedYear.bed, area, day, region: bedYear.region }),
      };
    }
    const present = group.plantings.filter((p) => standsOn(p, day));
    const presentKey = present.map((planting) => planting.id).join();
    if (state.isSoilView) {
      return { key: `soil|${presentKey}`, render: () => soilOverview(actions, state, present) };
    }
    const upcoming = eventsBetween(group.events, day, day + LOOK_AHEAD_DAYS);
    const { allPlantings, region } = group;
    const overdue = overdueEvents(allPlantings, Math.min(day, state.today), state.today, region);
    const nature = natureSeasonAt(region, day);
    const taskKey = [...overdue, ...upcoming].map((event) => `${event.day}${event.planting.id}`).join();
    return {
      key: [
        'season',
        state.isExample,
        state.canFillBed,
        state.needsBackup,
        nature.start,
        state.question?.name,
        presentKey,
        state.today,
        overdue.length,
        taskKey,
      ].join('|'),
      render: () => seasonOverview(actions, state, { present, overdue, upcoming, nature }),
    };
  };

  return {
    element,
    update(state) {
      const content = describe(state);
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
