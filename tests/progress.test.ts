import { describe, expect, it } from 'vitest';
import { OPEN_END } from '../src/domain/calendar';
import { followNature } from '../src/domain/followNature';
import { overdueEvents, withDone, withNewDates, withPastDone } from '../src/domain/progress';
import { GERMANY } from '../src/domain/region';
import type { GardenDay, Planting } from '../src/domain/types';
import { aGarden, aPlanting, on } from './builders';

/** Tomate: am 17. Mai ins Beet, ab 21. Juli zu ernten, am 10. Oktober abzuräumen. */
const tomato = aPlanting();
const open = (planting: Planting, today: GardenDay, before = today): string[] =>
  overdueEvents([planting], before, today, GERMANY).map((event) => event.kind);

describe('Verpasste Aufgaben', () => {
  it('bleiben stehen, bis sie abgehakt sind', () => {
    expect(open(tomato, on(17, 5))).toEqual([]);
    expect(open(tomato, on(18, 5))).toEqual(['plantOut']);
    expect(open(tomato, on(30, 6))).toEqual(['plantOut']);
    expect(open(withDone(tomato, { kind: 'plantOut', day: tomato.from }, true), on(30, 6))).toEqual([]);
  });

  it('gelten als erledigt, sobald ein späterer Schritt abgehakt ist', () => {
    const harvested = withDone(tomato, { kind: 'harvest', day: on(21, 7) }, true);
    expect(open(harvested, on(1, 8))).toEqual([]);
  });

  it('fragen erst nach der Ernte, wenn klar ist, dass die Pflanze im Beet steht', () => {
    expect(open(tomato, on(1, 8))).toEqual(['plantOut']);
    const planted = withDone(tomato, { kind: 'plantOut', day: tomato.from }, true);
    expect(open(planted, on(1, 8))).toEqual(['harvest']);
  });

  it('schrumpfen auf das Abräumen, wenn die Zeit im Beet vorbei ist, auch nach Neujahr', () => {
    expect(open(tomato, on(11, 10))).toEqual(['clear']);
    expect(open(tomato, on(10, 1, 2028))).toEqual(['clear']);
  });

  it('zählen nicht, was erst nach dem gezeigten Tag kommt', () => {
    expect(open(tomato, on(1, 8), on(1, 5))).toEqual([]);
    expect(open(tomato, on(1, 8), on(1, 6))).toEqual(['plantOut']);
  });

  it('erinnern jedes Jahr neu an die Ernte von Dauerkulturen', () => {
    const strawberry = aPlanting({ plantId: 'erdbeere', from: on(20, 7, 2025), to: OPEN_END });
    const picked = withDone(strawberry, { kind: 'harvest', day: on(15, 6, 2026) }, true);
    expect(open(picked, on(1, 7, 2026))).toEqual([]);
    expect(open(picked, on(1, 7, 2027))).toEqual(['harvest']);
  });
});

describe('Haken', () => {
  it('lassen sich wieder wegnehmen', () => {
    const event = { kind: 'plantOut', day: tomato.from } as const;
    expect(withDone(withDone(tomato, event, true), event, false).done).toEqual([]);
  });

  it('sind bei Nachgetragenem schon gesetzt, bei Künftigem nicht', () => {
    expect(open(withPastDone(tomato, on(1, 12), GERMANY), on(1, 12))).toEqual([]);
    expect(withPastDone(tomato, on(1, 5), GERMANY)).toBe(tomato);
  });

  it('folgen einem geänderten Termin', () => {
    const today = on(20, 5);
    const earlier = withNewDates(tomato, { ...tomato, from: on(12, 5) }, today);
    expect(open(earlier, today)).toEqual([]);
    const later = withNewDates(earlier, { ...earlier, from: on(25, 5) }, today);
    expect(open(later, on(26, 5))).toEqual(['plantOut']);
  });

  it('halten fest, was früher als geplant in die Erde kam', () => {
    const later = { ...GERMANY, starts: GERMANY.starts.map((day) => day + 10) };
    const planted = withDone(tomato, { kind: 'plantOut', day: tomato.from }, true);
    expect(followNature(aGarden(tomato), GERMANY, later, on(1, 5))).toHaveLength(1);
    expect(followNature(aGarden(planted), GERMANY, later, on(1, 5))).toEqual([]);
  });
});
