import { describe, expect, it } from 'vitest';
import { bedGroup, type BedGroup } from '../src/domain/bedGroup';
import { GERMANY } from '../src/domain/region';
import type { YearFilm } from '../src/domain/yearFilm';
import { captionsFor, closingFor } from '../src/ui/filmText';
import { BED, aPlanting, on } from './builders';

const SALAD = aPlanting({ plantId: 'kopfsalat', from: on(1, 4), to: on(20, 6) });
const TITLE = { kicker: '2027', text: 'Testbeet' };

function group(): BedGroup {
  return bedGroup({ beds: [BED], plantings: [SALAD, aPlanting()] }, [BED], 2027, GERMANY);
}

function harvestOf(...plantIds: [string, ...string[]]): Pick<YearFilm, 'chapters'> {
  return {
    chapters: [
      { day: on(1, 4), moment: undefined },
      { day: on(1, 7), moment: { kind: 'harvest', plantIds } },
    ],
  };
}

describe('Texte im Film', () => {
  it('beginnen mit dem Namen des Beets und zählen höchstens drei Pflanzen auf', () => {
    const three = captionsFor(harvestOf('tomate', 'mangold', 'paprika'), TITLE);
    expect(three.map((caption) => caption?.text)).toEqual(['Testbeet', 'Tomate, Mangold und Paprika']);
    const many = captionsFor(harvestOf('tomate', 'mangold', 'paprika', 'kopfsalat'), TITLE);
    expect(many[1]?.text).toBe('Tomate, Mangold und noch mehr');
    expect(captionsFor(harvestOf('tomate'), TITLE)[1]?.text).toBe('Tomate');
  });

  it('nennen am Ende die erste Aufgabe und die erste Ernte', () => {
    const { title, lines } = closingFor(group(), on(2, 1));
    expect(title).toBe('Das wird dein Jahr.');
    expect(lines[0]).toBe('Am 1. April geht es los: Kopfsalat auspflanzen.');
    expect(lines[1]).toMatch(/^Die erste Ernte kommt etwa am .+: Kopfsalat\.$/);
  });

  it('sagen es, wenn es schon heute losgeht', () => {
    expect(closingFor(group(), SALAD.from).lines[0]).toMatch(/^Heute geht es los: /);
  });

  it('sprechen mitten im Jahr vom Nächsten statt vom Ersten', () => {
    const { title, lines } = closingFor(group(), on(10, 4));
    expect(title).toBe('Das ist dein Jahr.');
    expect(lines[0]).toBe('Als Nächstes, am 17. Mai: Tomate auspflanzen.');
    expect(lines[1]).toMatch(/^Die nächste Ernte/);
  });

  it('blicken auf ein vergangenes Jahr nur zurück', () => {
    expect(closingFor(group(), on(1, 3, 2028))).toEqual({
      title: 'Das war dein Jahr.',
      lines: ['So ist 2027 alles gewachsen.'],
    });
  });
});
