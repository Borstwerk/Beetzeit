import { dayOfYear, formatDayIn, gardenDay, yearOf } from '../domain/calendar';
import { plantById } from '../domain/catalog';
import { restarted } from '../domain/catchUp';
import {
  addPlanting,
  plantingProblem,
  removeBed,
  removePlanting,
  replaceBed,
  replacePlanting,
  resizeProblem,
} from '../domain/garden';
import { withCopiedBed } from '../domain/copyBed';
import { followCover } from '../domain/followCover';
import { withWoodyChoreDone } from '../domain/woodyPlants';
import { withNote, withoutNote } from '../domain/gardenNotes';
import { withEntry, withoutEntry } from '../domain/journal';
import { withLoss } from '../domain/loss';
import { refreshed, type Chore } from '../domain/chores';
import { withOwnPlant, withoutOwnPlant } from '../domain/ownPlants';
import { withOwnTask, withOwnTaskDone, withoutOwnTask } from '../domain/ownTasks';
import { withoutAll } from '../domain/replan';
import { withDone, withNewDates, withPastDone } from '../domain/progress';
import type { Task } from '../domain/season';
import { regionInYear } from '../domain/seasonReports';
import type {
  Area,
  Bed,
  BedCover,
  Garden,
  GardenNote,
  GardenSite,
  JournalEntry,
  OwnPlant,
  OwnTask,
  Planting,
  SeedPacket,
} from '../domain/types';
import { withSeedPacket, withoutSeedPacket } from '../domain/seeds';
import { countedText } from '../domain/countedText';
import { taskText } from '../ui/wording';
import { today } from './clock';
import { EXAMPLE_GARDEN, EXAMPLE_YEAR } from './exampleGarden';
import { createId } from './id';
import { unusedName, withNewBed } from './newBed';
import { NOTHING_PICKED, currentBed, type AppState, type Store } from './state';
import { PLANNING_DAY } from './openingDay';

const UNDO_LIMIT = 50;

/** Teilt dem Nutzer mit, was geschehen ist. Mit `undo` steht „Rückgängig“ daneben. */
export type Announce = (text: string, options?: { readonly undo: boolean }) => void;

/** Alle Änderungen am Garten. Jede lässt sich rückgängig machen. */
export class GardenEditor {
  constructor(
    private readonly store: Store,
    private readonly announce: Announce,
  ) {}

  plant(draft: Planting): void {
    const { day, garden, region } = this.store.state;
    const planting = withPastDone({ ...draft, id: createId() }, today(), region);
    if (this.refuse(planting)) return;
    const isVisible = day >= planting.from && day <= planting.to;
    this.commit(addPlanting(garden, planting), {
      selectedId: planting.id,
      day: isVisible ? day : planting.from,
    });
    this.announce(`${plantById(planting.plantId).name} gepflanzt.`, { undo: true });
  }

  /**
   * Übernimmt einen fertigen Plan als einen Schritt und zeigt das Beet im Sommer dieses Jahres. `replaced` ist der
   * bisherige Plan, der dafür verschwindet.
   */
  applyPlan(drafts: readonly Planting[], year: number, replaced: readonly Planting[] = []): void {
    const { garden } = this.store.state;
    this.adoptPlan({ ...garden, plantings: withoutAll(garden.plantings, replaced) }, drafts, year);
  }

  /** Legt ein Beet samt Plan an. Beides zusammen ist ein Schritt. */
  addPlannedBed(details: Omit<Bed, 'id'>, drafts: readonly Planting[], year: number): void {
    const { garden, bed } = withNewBed(this.store.state.garden, details);
    const moved = drafts.map((draft) => ({ ...draft, bedId: bed.id }));
    this.adoptPlan(garden, moved, year, { bedId: bed.id });
  }

  /** Ändert Zeitraum oder Fläche. Gibt zurück, ob es geklappt hat. */
  changePlanting(planting: Planting): boolean {
    if (this.refuse(planting)) return false;
    const { garden } = this.store.state;
    const before = garden.plantings.find(({ id }) => id === planting.id) ?? planting;
    this.commit(replacePlanting(garden, withNewDates(before, planting, today())));
    return true;
  }

  /** Ändert mehrere Zeiträume in einem Schritt. Dass sie ins Beet passen, hat der Aufrufer geprüft. */
  changePlantings(plantings: readonly Planting[]): void {
    this.commit(plantings.reduce(replacePlanting, this.store.state.garden));
  }

  /** Hakt eine Aufgabe ab, bei mehreren gleichen Pflanzungen für alle zusammen. */
  setDone(shown: Chore, done: boolean): void {
    const { garden } = this.store.state;
    const task = refreshed(shown, garden);
    if (!task) return;
    if (task.kind === 'own') this.commit(withOwnTask(garden, withOwnTaskDone(task, done)));
    else if (task.kind === 'woody') this.commit(withWoodyChoreDone(garden, task, done));
    else {
      const plantings = task.plantings.map((planting) => withDone(planting, task, done));
      this.commit(plantings.reduce(replacePlanting, garden));
    }
    if (done) this.announce(`Erledigt: ${taskText(task)}.`, { undo: true });
  }

  /** Holt eine verpasste Aufgabe zum nächsten guten Termin nach. */
  restart(task: Task): void {
    const { garden, region, reports } = this.store.state;
    const now = today();
    const situation = { garden, today: now, region: regionInYear(region, reports, yearOf(now)) };
    const moved = task.plantings
      .map((planting) => restarted(planting, situation))
      .filter((planting) => planting !== undefined);
    const [first] = moved;
    if (!first) return;
    this.changePlantings(moved);
    this.announce(`${taskText(task)}: jetzt geplant für den ${formatDayIn(first.from, yearOf(now))}.`, {
      undo: true,
    });
  }

  /** Räumt Eingegangenes ab und zeigt gleich, was an der Stelle noch wachsen kann. */
  losePlanting(planting: Planting): void {
    const now = today();
    this.commit(withLoss(this.store.state.garden, planting, now), {
      ...NOTHING_PICKED,
      area: planting.area,
      day: now,
      isPlaying: false,
    });
    this.announce('Das passiert auch den Besten. Hier siehst du, was an der Stelle noch wächst.', {
      undo: true,
    });
  }

  removePlanting(planting: Planting): void {
    this.removePlantings([planting]);
  }

  /** Entfernt mehrere Pflanzungen derselben Art in einem Schritt. */
  removePlantings(plantings: readonly [Planting, ...Planting[]]): void {
    const { garden } = this.store.state;
    this.commit(
      plantings.reduce((current, { id }) => removePlanting(current, id), garden),
      { selectedId: undefined },
    );
    this.announce(`${plantById(plantings[0].plantId).name} entfernt.`, { undo: true });
  }

  /**
   * Setzt die gewählte Pflanzung mit ihrer Nordwestecke auf ein Feld, notfalls etwas zum Rand gerückt.
   * Das Feld darf auch in einem anderen Topf liegen.
   */
  moveSelectedTo({ x, y }: Pick<Area, 'x' | 'y'>, bedId = currentBed(this.store.state).id): void {
    const { garden, selectedId } = this.store.state;
    const planting = garden.plantings.find((candidate) => candidate.id === selectedId);
    const bed = garden.beds.find(({ id }) => id === bedId);
    if (!planting || !bed) return;
    const { w, h } = planting.area;
    const area = { w, h, x: Math.min(x, bed.cols - w), y: Math.min(y, bed.rows - h) };
    if (this.changePlanting({ ...planting, bedId, area })) this.store.update({ bedId, isMoving: false });
  }

  addBed(details: Omit<Bed, 'id'>): void {
    const { garden, bed } = withNewBed(this.store.state.garden, details);
    this.commit(garden, {
      bedId: bed.id,
      day: gardenDay(yearOf(this.store.state.day), PLANNING_DAY),
      view: 'plan',
      isPlaying: false,
    });
    this.announce('Angelegt. Tippe auf eine freie Stelle, um etwas zu pflanzen.');
  }

  /** Gibt zurück, warum es nicht geht – oder `undefined`, wenn das Beet geändert ist. */
  changeBed(bed: Bed): string | undefined {
    const { garden } = this.store.state;
    const problem = resizeProblem(garden, bed);
    if (problem) return problem;
    const before = garden.beds.find(({ id }) => id === bed.id);
    const changed = replaceBed(garden, bed);
    if (before?.cover === bed.cover) this.commit(changed);
    else this.changeCover(changed, bed, before?.cover);
    return undefined;
  }

  /** Ein neuer Schutz verschiebt, was noch nicht im Beet ist. Beides zusammen ist ein Schritt. */
  private changeCover(garden: Garden, bed: Bed, before: BedCover | undefined): void {
    const { region } = this.store.state;
    const moves = followCover({ garden, bed, before, region, today: today() });
    this.commit(moves.map(({ after }) => after).reduce(replacePlanting, garden));
    if (moves.length === 0) {
      this.announce('Geändert. Neue Termine richten sich danach.', { undo: true });
      return;
    }
    const count = countedText(moves.length, 'geplanter Termin passt', 'geplante Termine passen');
    this.announce(`Geändert. ${count} jetzt zum neuen Schutz.`, { undo: true });
  }

  /** Stellt ein gleiches Beet daneben, mit allem, was darin wächst. */
  copyBed(bed: Bed): void {
    const { garden, region } = this.store.state;
    const copy = { ...bed, id: createId(), name: unusedName(bed.name, garden.beds) };
    this.commit(withCopiedBed({ garden, bed, copy, today: today(), region, createId }), { bedId: copy.id });
    this.announce(`„${copy.name}“ angelegt, genauso wie „${bed.name}“.`, { undo: true });
  }

  removeBed(bed: Bed): void {
    const remaining = removeBed(this.store.state.garden, bed.id);
    if (remaining.beds.length === 0) {
      this.showExample();
      this.announce(`„${bed.name}“ gelöscht. Du siehst wieder das Beispiel.`, { undo: true });
      return;
    }
    this.commit(remaining);
    this.announce(`„${bed.name}“ gelöscht.`, { undo: true });
  }

  /** Übernimmt, wie Beete, Haus und Bäume im Garten stehen. */
  arrange(site: GardenSite): void {
    this.commit(
      { ...this.store.state.garden, site },
      {
        ...NOTHING_PICKED,
        view: this.store.state.is3DAvailable ? 'site' : 'plan',
      },
    );
    this.announce('Garten übernommen.', { undo: true });
  }

  /** Stellt das Beispielbeet neben die eigenen Beete, ohne etwas zu ersetzen. */
  addExample(): void {
    const { garden, day } = this.store.state;
    const [example] = EXAMPLE_GARDEN.beds;
    if (!example) return;
    if (!garden.beds.some((bed) => bed.id === example.id)) {
      this.commit({
        ...garden,
        beds: [...garden.beds, example],
        plantings: [...garden.plantings, ...EXAMPLE_GARDEN.plantings],
      });
    }
    this.store.update({ ...NOTHING_PICKED, bedId: example.id, day: inExampleYear(day) });
  }

  /** Legt einen Tagebucheintrag an oder ersetzt ihn. */
  saveEntry(entry: JournalEntry): void {
    this.commit(withEntry(this.store.state.garden, entry));
    this.announce('Im Tagebuch gespeichert.', { undo: true });
  }

  removeEntry(entry: JournalEntry): void {
    this.commit(withoutEntry(this.store.state.garden, entry.id));
    this.announce('Eintrag gelöscht.', { undo: true });
  }

  /** Hält fest, was man über den Garten wissen sollte, oder ersetzt es. */
  saveNote(note: GardenNote): void {
    this.commit(withNote(this.store.state.garden, note));
    this.announce('Festgehalten.', { undo: true });
  }

  removeNote({ id }: GardenNote): void {
    this.commit(withoutNote(this.store.state.garden, id));
    this.announce('Gelöscht.', { undo: true });
  }

  /** Legt eine eigene Aufgabe an oder ersetzt sie. */
  saveOwnTask(task: OwnTask): void {
    this.commit(withOwnTask(this.store.state.garden, task));
    const first = formatDayIn(task.day, yearOf(today()));
    this.announce(`Gespeichert, zum ersten Mal am ${first}.`, { undo: true });
  }

  removeOwnTask({ id }: OwnTask): void {
    this.commit(withoutOwnTask(this.store.state.garden, id));
    this.announce('Aufgabe gelöscht.', { undo: true });
  }

  /** Trägt eine Tüte Samen ein oder ersetzt sie. */
  saveSeedPacket(packet: SeedPacket): void {
    this.commit(withSeedPacket(this.store.state.garden, packet));
    this.announce(`Samen eingetragen: ${plantById(packet.plantId).name}.`, { undo: true });
  }

  removeSeedPacket({ id, plantId }: SeedPacket): void {
    this.commit(withoutSeedPacket(this.store.state.garden, id));
    this.announce(`Samen gelöscht: ${plantById(plantId).name}.`, { undo: true });
  }

  /** Legt eine eigene Pflanze an oder ersetzt eine. Die gewählte Stelle im Beet bleibt gewählt. */
  saveOwnPlant(own: OwnPlant, replacedId?: string): void {
    const { garden, area } = this.store.state;
    this.commit(withOwnPlant(garden, own, replacedId), { area });
    this.announce(`„${own.name}“ gespeichert.`, { undo: true });
  }

  removeOwnPlant({ id, name }: OwnPlant): void {
    this.commit(withoutOwnPlant(this.store.state.garden, id));
    this.announce(`„${name}“ gelöscht.`, { undo: true });
  }

  replaceGarden(garden: Garden): void {
    this.commit(garden, { bedId: garden.beds[0]?.id ?? '' });
    this.announce('Sicherung geladen.', { undo: true });
  }

  undo(): void {
    const { garden, undoable, redoable } = this.store.state;
    const previous = undoable.at(-1);
    if (!previous) return;
    this.show(previous, { undoable: undoable.slice(0, -1), redoable: [...redoable, garden] });
  }

  redo(): void {
    const { garden, undoable, redoable } = this.store.state;
    const next = redoable.at(-1);
    if (!next) return;
    this.show(next, { undoable: [...undoable, garden], redoable: redoable.slice(0, -1) });
  }

  private adoptPlan(
    garden: Garden,
    drafts: readonly Planting[],
    year: number,
    change: Pick<Partial<AppState>, 'bedId'> = {},
  ): void {
    const plantings = drafts.map((draft) => ({ ...draft, id: createId() }));
    this.commit(
      { ...garden, plantings: [...garden.plantings, ...plantings] },
      {
        ...change,
        selectedId: undefined,
        isPlaying: false,
        day: gardenDay(year, PLANNING_DAY),
        view: this.store.state.is3DAvailable ? 'garden' : 'plan',
      },
    );
    this.announce(`Plan für ${year} angelegt. Drück auf Abspielen und sieh dir das Jahr an.`, { undo: true });
  }

  private showExample(): void {
    this.commit(EXAMPLE_GARDEN, { day: inExampleYear(this.store.state.day) });
  }

  private refuse(planting: Planting): boolean {
    const problem = plantingProblem(this.store.state.garden, planting);
    if (problem) this.announce(problem);
    return problem !== undefined;
  }

  private commit(garden: Garden, change: Partial<AppState> = {}): void {
    const { garden: previous, undoable } = this.store.state;
    this.show(garden, { undoable: [...undoable, previous].slice(-UNDO_LIMIT), redoable: [], ...change });
  }

  /** Zeigt einen Stand und lässt los, was es darin nicht mehr gibt. */
  private show(garden: Garden, change: Partial<AppState>): void {
    const next = { ...this.store.state, ...change, garden };
    const isSelectionThere = garden.plantings.some((planting) => planting.id === next.selectedId);
    this.store.update({
      area: undefined,
      ...change,
      garden,
      bedId: currentBed(next).id,
      ...(isSelectionThere ? {} : { selectedId: undefined, isMoving: false }),
    });
  }
}

function inExampleYear(day: number): number {
  return gardenDay(EXAMPLE_YEAR, dayOfYear(day));
}
