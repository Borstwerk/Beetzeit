import { describe, expect, it } from 'vitest';
import { PLANTS } from '../src/domain/catalog';
import { guideFor } from '../src/domain/guide';
import { tasksFrom } from '../src/domain/season';
import { aPlanting, on } from './builders';

const lettuce = aPlanting({ plantId: 'kopfsalat', area: { x: 0, y: 0, w: 3, h: 1 }, from: on(22, 4) });

describe('Anleitungen', () => {
  it('nennen Stückzahl und Abstand der eigenen Pflanzung', () => {
    const { needs, steps } = guideFor({ kind: 'plantOut', plantings: [lettuce] });
    expect(needs[0]).toBe('3 junge Pflanzen, gekauft oder ab März selbst auf der Fensterbank gezogen');
    expect(steps.join(' ')).toContain('etwa 25 cm');
  });

  it('zählen Pflanzen zusammen, die am selben Tag an mehreren Stellen in die Erde kommen', () => {
    const events = [1, 2].map(() => ({ day: on(17, 5), kind: 'plantOut' as const, planting: aPlanting() }));
    const [task, ...others] = tasksFrom(events);
    expect(others).toEqual([]);
    expect(task && guideFor(task).needs[0]).toContain('2 junge Pflanzen');
  });

  it('warnen vor Frost nur, solange er droht und der Pflanze schadet', () => {
    const start = (plantId: string, day: number, month: number): string =>
      guideFor({ kind: 'plantOut', plantings: [aPlanting({ plantId, from: on(day, month) })] }).steps.join(
        ' ',
      );
    expect(start('tomate', 17, 5)).toContain('Frost');
    expect(start('tomate', 10, 6)).not.toContain('Frost');
    expect(start('kopfsalat', 22, 4)).not.toContain('Frost');
  });

  it('lassen Samen offen liegen, die Licht brauchen', () => {
    const { steps } = guideFor({ kind: 'sow', plantings: [aPlanting({ plantId: 'gartenkresse' })] });
    expect(steps.join(' ')).toContain('keine Erde darüber');
  });

  it('sagen bei Bohnen dazu, dass sie roh giftig sind', () => {
    const { caution } = guideFor({ kind: 'harvest', plantings: [aPlanting({ plantId: 'buschbohne' })] });
    expect(caution).toContain('roh giftig');
  });

  it('lassen die Wurzeln von Bohnen in der Erde', () => {
    const { steps } = guideFor({ kind: 'clear', plantings: [aPlanting({ plantId: 'buschbohne' })] });
    expect(steps[0]).toContain('lass die Wurzeln in der Erde');
  });

  it('erklären im Topf Loch, Erde und Gießen statt Harken', () => {
    const { needs, steps, sources } = guideFor({ kind: 'plantOut', plantings: [lettuce] }, { kind: 'pot' });
    expect(needs).toContain('Gemüseerde aus dem Sack');
    expect(steps.join(' ')).toContain('unten ein Loch');
    expect(steps.join(' ')).toContain('trocknet die Erde schnell');
    expect(steps.join(' ')).not.toContain('harke');
    expect(sources).toContain('cornell-kuebel');
    expect(guideFor({ kind: 'clear', plantings: [lettuce] }, { kind: 'pot' }).steps.at(-1)).toContain(
      'frische Erde',
    );
  });

  it.each(PLANTS.map((plant) => [plant.name, plant.id] as const))(
    'gibt es zu jeder Aufgabe bei %s',
    (_, plantId) => {
      for (const kind of ['sow', 'harvest', 'clear'] as const) {
        const { steps } = guideFor({ kind, plantings: [aPlanting({ plantId })] });
        expect(steps.length).toBeGreaterThan(1);
        for (const step of steps) expect(step).toMatch(/^[A-ZÄÖÜ].*[.!]$/);
      }
    },
  );
});
