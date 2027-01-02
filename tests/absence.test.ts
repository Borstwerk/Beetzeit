import { describe, expect, it } from 'vitest';
import { absenceFor, needsWater, tripProblem, type Absence, type Trip } from '../src/domain/absence';
import type { Chore } from '../src/domain/chores';
import { GERMANY } from '../src/domain/region';
import type { Bed, Garden, GardenDay, SiteThing } from '../src/domain/types';
import { preparationsFor } from '../src/ui/awayText';
import { taskText } from '../src/ui/wording';
import { aGarden, aPlanting, BED, on } from './builders';

const TODAY = on(1, 7);
const IN_JULY: Trip = { leave: on(10, 7), back: on(24, 7) };
const POT: Bed = { id: 'topf', name: 'Topf', kind: 'pot', cols: 2, rows: 2 };

function away(garden: Garden, trip = IN_JULY, today: GardenDay = TODAY): Absence {
  return absenceFor(trip, { garden, today, region: GERMANY });
}

const textsOf = (chores: readonly Chore[]): string[] => chores.map(taskText);
const waitingIn = ({ waiting }: Absence): string[] => textsOf(waiting.map(({ chore }) => chore));
const titlesIn = (absence: Absence): string[] => preparationsFor(absence).map(({ title }) => title);

describe('Die Reisetage', () => {
  it('liegen in der Zukunft, die Rückkehr nach der Abreise', () => {
    expect(tripProblem(IN_JULY, TODAY)).toBeUndefined();
    expect(tripProblem({ leave: TODAY, back: TODAY + 1 }, TODAY)).toBeUndefined();
    expect(tripProblem(IN_JULY, on(11, 7))).toBe('past');
    expect(tripProblem({ leave: on(10, 7), back: on(10, 7) }, TODAY)).toBe('backTooEarly');
    expect(tripProblem({ leave: on(10, 7), back: on(11, 7, 2028) }, TODAY)).toBe('tooLong');
  });
});

describe('Was in die Reise fällt', () => {
  it('geht danach noch, wenn die Zeit reicht', () => {
    const absence = away(aGarden(aPlanting({ plantId: 'radieschen', from: on(15, 7), to: on(20, 8) })));
    expect(waitingIn(absence)).toEqual(['Radieschen säen']);
    expect(absence.pressing).toEqual([]);
  });

  it('eilt, wenn es nach der Rückkehr zu spät ist', () => {
    const late: Trip = { leave: on(10, 7), back: on(20, 10) };
    const absence = away(
      aGarden(aPlanting({ plantId: 'buschbohne', from: on(12, 7), to: on(10, 10) })),
      late,
    );
    expect(textsOf(absence.pressing)).toContain('Buschbohne säen');
    expect(waitingIn(absence)).toEqual(['Buschbohne abräumen']);
  });

  it('steht nicht da, wenn es erledigt ist oder auf die Reisetage selbst fällt', () => {
    const sown = aPlanting({
      plantId: 'radieschen',
      from: on(15, 7),
      to: on(20, 8),
      done: [{ kind: 'sow', year: 2027 }],
    });
    expect(waitingIn(away(aGarden(sown)))).toEqual([]);
    const onLeaving = away(aGarden(aPlanting({ plantId: 'radieschen', from: on(10, 7), to: on(20, 8) })));
    expect(textsOf(onLeaving.choresBefore)).toEqual(['Radieschen säen']);
    expect(waitingIn(onLeaving)).toEqual([]);
    const onReturn = away(aGarden(aPlanting({ plantId: 'radieschen', from: on(24, 7), to: on(30, 8) })));
    expect(waitingIn(onReturn)).toEqual([]);
  });

  it('gilt auch für Bäume, nur die Ernte nicht', () => {
    const tree: SiteThing = { id: 'baum', kind: 'tree', area: { x: 0, y: 0, w: 8, h: 8 }, plant: 'apple' };
    const garden: Garden = { ...aGarden(), site: { cols: 40, rows: 40, places: {}, things: [tree] } };
    const autumn = away(garden, { leave: on(20, 8), back: on(20, 9) });
    expect(waitingIn(autumn)).toEqual([]);
    expect(autumn.ripeMeanwhile.map(({ name }) => name)).toEqual(['Äpfel']);
    expect(autumn.ripeMeanwhile[0]?.harvest[1]).toContain('Löst sie sich mit dem Stiel');
    const winter = away(garden, { leave: on(1, 2), back: on(1, 3) }, on(1, 1));
    expect(waitingIn(winter)).toEqual(['Apfelbaum schneiden']);
  });
});

describe('Für die Nachbarn', () => {
  it('ist alles dabei, was irgendwann während der Reise reif wird', () => {
    const absence = away(aGarden(aPlanting()), { leave: on(10, 7), back: on(20, 8) });
    expect(absence.ripeBefore).toEqual([]);
    expect(absence.ripeMeanwhile.map(({ name }) => name)).toEqual(['Tomate']);
  });

  it('steht eine eigene Aufgabe einmal da, mit allen Tagen', () => {
    const task = { id: 't', text: 'Katze füttern', day: on(3, 7), repeat: 'weekly' } as const;
    const { duties } = away({ ...aGarden(), ownTasks: [task] });
    expect(duties).toEqual([{ task, days: [on(17, 7)] }]);
  });

  it('zählt beim Gießen der wärmste Teil der Reise', () => {
    const [bed] = away(aGarden(aPlanting()), { leave: on(20, 5), back: on(5, 6) }).tended;
    expect(bed?.watering.season).toBe('summer');
  });

  it('fehlt, was erst während der Reise gesät würde', () => {
    const radishes = { plantId: 'radieschen', area: { x: 2, y: 0, w: 4, h: 4 } };
    const garden = aGarden(aPlanting(), aPlanting({ ...radishes, from: on(12, 7), to: on(1, 9) }));
    const { tended, ripeMeanwhile } = away(garden, { leave: on(10, 7), back: on(25, 8) });
    expect(tended.flatMap(({ plantings }) => plantings.map(({ plantId }) => plantId))).toEqual(['tomate']);
    expect(ripeMeanwhile.map(({ name }) => name)).toEqual(['Tomate']);
  });

  it('fehlt ein Beet, das leer oder schon abgeräumt ist', () => {
    const cleared = aPlanting({ done: [{ kind: 'clear', year: 2027 }] });
    expect(away(aGarden(cleared)).tended).toEqual([]);
    expect(away(aGarden()).tended).toEqual([]);
  });
});

describe('Vor der Abreise', () => {
  it('steht die Ernte nur einmal da', () => {
    const { ripeBefore, choresBefore } = away(aGarden(aPlanting()), { leave: on(20, 8), back: on(30, 8) });
    expect(ripeBefore.map(({ name }) => name)).toEqual(['Tomate']);
    expect(textsOf(choresBefore)).toEqual([]);
  });

  const potted: Garden = {
    beds: [BED, POT],
    plantings: [aPlanting({ bedId: 'topf', plantId: 'basilikum' })],
  };

  it('richten sich die Ratschläge danach, worin etwas wächst', () => {
    expect(titlesIn(away(aGarden(aPlanting())))).toEqual([
      'Zupf das Unkraut heraus.',
      'Deck die Erde ab.',
      'Gieß am Tag der Abreise alles gründlich.',
    ]);
    expect(titlesIn(away(potted))).toEqual([
      'Ernte, was reif ist.',
      'Stell die Töpfe zusammen in den Schatten.',
      'Gieß am Tag der Abreise alles gründlich.',
    ]);
  });

  it('kommt im Winter nur Wasser für Töpfe infrage, auch über den Jahreswechsel', () => {
    const overNewYear: Trip = { leave: on(20, 12), back: on(5, 1, 2028) };
    const standing = { from: on(1, 9), to: on(1, 4, 2028) };
    const inBed = away(aGarden(aPlanting({ plantId: 'feldsalat', ...standing })), overNewYear);
    expect(inBed.tended.filter(needsWater)).toEqual([]);
    expect(titlesIn(inBed)).toEqual(['Ernte, was reif ist.']);
    const inPot = away(
      { ...potted, plantings: [aPlanting({ bedId: 'topf', plantId: 'rosmarin', ...standing })] },
      overNewYear,
    );
    expect(inPot.tended.filter(needsWater)).toHaveLength(1);
    expect(titlesIn(inPot)).toContain('Gieß am Tag der Abreise alles gründlich.');
  });
});
