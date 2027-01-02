import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EXAMPLE_GARDEN } from '../src/app/exampleGarden';
import { GardenEditor } from '../src/app/gardenEditor';
import { NOTHING_PICKED, Store } from '../src/app/state';
import { yearOf } from '../src/domain/calendar';
import { isDone } from '../src/domain/progress';
import { GERMANY } from '../src/domain/region';
import type { Garden } from '../src/domain/types';
import { BED, aGarden, aPlanting, on } from './builders';

const { kind, cols, rows } = BED;
const DETAILS = { name: 'Neues Beet', kind, cols, rows };

describe('Garten bearbeiten', () => {
  const announce = vi.fn();
  let store: Store;
  let editor: GardenEditor;

  const open = (garden: Garden): void => {
    store = new Store({
      garden,
      undoable: [],
      redoable: [],
      region: GERMANY,
      reports: [],
      bedId: garden.beds[0]?.id ?? '',
      day: on(15, 6),
      view: 'garden',
      ...NOTHING_PICKED,
      isPlaying: false,
      isTodayOpen: false,
      film: undefined,
      is3DAvailable: true,
      hour: 10,
      showsLife: true,
      weather: { kind: 'off' },
      unsecuredChanges: 0,
      storageProblem: '',
    });
    editor = new GardenEditor(store, announce);
  };

  beforeEach(() => {
    announce.mockClear();
    open(aGarden());
  });

  it('pflanzt, wählt die Pflanzung aus und lässt sich zurücknehmen und wiederholen', () => {
    editor.plant(aPlanting());
    const [planted] = store.state.garden.plantings;
    expect(store.state.selectedId).toBe(planted?.id);

    editor.undo();
    expect(store.state.garden.plantings).toEqual([]);
    expect(store.state.selectedId).toBeUndefined();

    editor.redo();
    expect(store.state.garden.plantings).toEqual([planted]);
  });

  it('legt eigene Pflanzen an, ohne die gewählte Stelle loszulassen, und nimmt sie zurück', () => {
    const area = { x: 1, y: 1, w: 1, h: 1 };
    store.update({ area });
    editor.saveOwnPlant({ id: 'e1', name: 'Harzfeuer', basedOn: 'tomate' });
    expect(store.state.area).toEqual(area);
    expect(store.state.garden.ownPlants).toHaveLength(1);
    editor.undo();
    expect(store.state.garden.ownPlants).toBeUndefined();
  });

  it('behält eigene Pflanzen, wenn das Beispiel dem ersten Beet Platz macht', () => {
    open(EXAMPLE_GARDEN);
    editor.saveOwnPlant({ id: 'e2', name: 'Harzfeuer', basedOn: 'tomate' });
    editor.addBed(DETAILS);
    expect(store.state.garden.beds).toHaveLength(1);
    expect(store.state.garden.ownPlants).toHaveLength(1);
  });

  it('legt ein Beet samt Plan in einem Schritt an und nimmt beides zusammen zurück', () => {
    open(EXAMPLE_GARDEN);
    editor.addPlannedBed(DETAILS, [aPlanting({ bedId: 'entwurf' }), aPlanting({ bedId: 'entwurf' })], 2027);
    const { beds, plantings } = store.state.garden;
    expect(beds.map(({ name }) => name)).toEqual(['Neues Beet']);
    expect(plantings.map(({ bedId }) => bedId)).toEqual([beds[0]?.id, beds[0]?.id]);
    expect(new Set(plantings.map(({ id }) => id)).size).toBe(2);
    expect(store.state.bedId).toBe(beds[0]?.id);
    editor.undo();
    expect(store.state.garden).toBe(EXAMPLE_GARDEN);
  });

  it('springt zum Pflanztag, wenn die Pflanze heute noch nicht zu sehen wäre', () => {
    editor.plant(aPlanting({ plantId: 'feldsalat', from: on(20, 8), to: on(30, 11) }));
    expect(store.state.day).toBe(on(20, 8));
  });

  it('übernimmt einen Plan in einem Schritt', () => {
    editor.applyPlan(
      [aPlanting(), aPlanting({ plantId: 'mangold', area: { x: 4, y: 0, w: 1, h: 1 } })],
      2028,
    );
    expect(store.state.garden.plantings).toHaveLength(2);
    expect(yearOf(store.state.day)).toBe(2028);
    editor.undo();
    expect(store.state.garden.plantings).toEqual([]);
  });

  it('ersetzt einen Plan in einem Schritt, der sich zurücknehmen lässt', () => {
    const [kept, old] = [aPlanting(), aPlanting({ area: { x: 4, y: 0, w: 2, h: 2 } })];
    open(aGarden(kept, old));
    editor.applyPlan([aPlanting({ plantId: 'paprika', area: old.area })], 2027, [old]);
    expect(store.state.garden.plantings.map(({ plantId }) => plantId)).toEqual(['tomate', 'paprika']);
    editor.undo();
    expect(store.state.garden.plantings).toEqual([kept, old]);
  });

  it('lehnt Unmögliches ab und sagt warum', () => {
    editor.plant(aPlanting());
    const { garden } = store.state;
    editor.plant(aPlanting());
    expect(store.state.garden).toBe(garden);
    expect(announce).toHaveBeenLastCalledWith(expect.stringContaining('Dort steht Tomate'));
  });

  it('hakt gleiche Aufgaben zusammen ab und nimmt es in einem Schritt zurück', () => {
    const [first, second] = [aPlanting(), aPlanting({ area: { x: 2, y: 0, w: 2, h: 2 } })];
    open(aGarden(first, second));
    const areDone = (): boolean[] =>
      store.state.garden.plantings.map((planting) => isDone(planting, 'plantOut', 2027));
    editor.setDone({ day: first.from, kind: 'plantOut', plantings: [first, second] }, true);
    expect(areDone()).toEqual([true, true]);
    editor.undo();
    expect(areDone()).toEqual([false, false]);
  });

  it('holt Verpasstes heute nach und nimmt es in einem Schritt zurück', () => {
    vi.useFakeTimers({ now: new Date(2027, 5, 10), toFake: ['Date'] });
    const [first, second] = [aPlanting(), aPlanting({ area: { x: 2, y: 0, w: 2, h: 2 } })];
    open(aGarden(first, second));
    const starts = (): number[] => store.state.garden.plantings.map(({ from }) => from);
    editor.restart({ day: first.from, kind: 'plantOut', plantings: [first, second] });
    vi.useRealTimers();
    expect(starts()).toEqual([on(10, 6), on(10, 6)]);
    expect(announce).toHaveBeenLastCalledWith(expect.stringContaining('10. Juni'), { undo: true });
    editor.undo();
    expect(starts()).toEqual([first.from, second.from]);
  });

  it('nimmt mehrere gleiche Pflanzungen zusammen aus dem Plan', () => {
    const [first, second] = [aPlanting(), aPlanting({ area: { x: 2, y: 0, w: 2, h: 2 } })];
    open(aGarden(first, second));
    editor.removePlantings([first, second]);
    expect(store.state.garden.plantings).toEqual([]);
    editor.undo();
    expect(store.state.garden.plantings).toHaveLength(2);
  });

  it('rückt beim Versetzen an den Rand, statt über ihn hinaus', () => {
    editor.plant(aPlanting());
    store.update({ isMoving: true });
    editor.moveSelectedTo({ x: 7, y: 3 });
    expect(store.state.garden.plantings[0]?.area).toEqual({ x: 6, y: 2, w: 2, h: 2 });
    expect(store.state.isMoving).toBe(false);
  });

  it('versetzt auch in einen anderen Topf', () => {
    const other = { ...BED, id: 'other', name: 'Kübel', kind: 'pot' as const, cols: 3, rows: 3 };
    const planting = aPlanting();
    open({ beds: [BED, other], plantings: [planting] });
    store.update({ selectedId: planting.id, isMoving: true });
    editor.moveSelectedTo({ x: 2, y: 2 }, other.id);
    expect(store.state.garden.plantings).toMatchObject([
      { bedId: other.id, area: { x: 1, y: 1, w: 2, h: 2 } },
    ]);
    expect(store.state).toMatchObject({ bedId: other.id, selectedId: planting.id, isMoving: false });
  });

  it('nummeriert gleich benannte Töpfe', () => {
    for (let count = 0; count < 3; count++) editor.addBed({ ...DETAILS, name: 'Mein Topf' });
    const names = store.state.garden.beds.map((bed) => bed.name);
    expect(names.slice(-3)).toEqual(['Mein Topf', 'Mein Topf 2', 'Mein Topf 3']);
  });

  it('zählt beim Kopieren weiter, statt eine zweite Nummer anzuhängen', () => {
    open({ beds: [{ ...BED, name: 'Hochbeet 1' }], plantings: [] });
    for (let count = 0; count < 2; count++) {
      const [first] = store.state.garden.beds;
      if (first) editor.copyBed(first);
    }
    const names = store.state.garden.beds.map((bed) => bed.name);
    expect(names).toEqual(['Hochbeet 1', 'Hochbeet 2', 'Hochbeet 3']);
  });

  it('macht beim ersten eigenen Beet dem Beispiel ein Ende, später nicht mehr', () => {
    open(EXAMPLE_GARDEN);
    editor.addBed(DETAILS);
    expect(store.state.garden.beds.map((bed) => bed.name)).toEqual(['Neues Beet']);
    editor.addBed({ ...DETAILS, name: 'Zweites' });
    expect(store.state.garden.beds).toHaveLength(2);
  });

  it('zeigt nach dem letzten gelöschten Beet wieder das Beispiel', () => {
    editor.removeBed(BED);
    expect(store.state.garden).toBe(EXAMPLE_GARDEN);
    editor.undo();
    expect(store.state.garden.beds).toEqual([BED]);
    expect(store.state.bedId).toBe(BED.id);
  });

  it('stellt das Beispielbeet daneben, ohne eigene Beete anzutasten', () => {
    editor.addExample();
    editor.addExample();
    expect(store.state.garden.beds).toEqual([BED, ...EXAMPLE_GARDEN.beds]);
    expect(store.state.bedId).toBe(EXAMPLE_GARDEN.beds[0]?.id);
  });
});
