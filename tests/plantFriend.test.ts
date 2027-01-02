import { describe, expect, it } from 'vitest';
import { OPEN_END } from '../src/domain/calendar';
import { plantById } from '../src/domain/catalog';
import { withCopiedBed } from '../src/domain/copyBed';
import { readGarden, writeGarden } from '../src/domain/gardenFile';
import { MAX_NICKNAME, friendsIn, visitOn, withNickname } from '../src/domain/plantFriend';
import { GERMANY } from '../src/domain/region';
import type { GardenDay, Planting } from '../src/domain/types';
import { visitIdeas, visitStory } from '../src/ui/visitText';
import { BED, aGarden, aPlanting, on } from './builders';

const KARL = aPlanting({ nickname: 'Karl' });

function storyOf(planting: Planting, day: GardenDay): string {
  return visitStory(visitOn(planting, day, GERMANY), 'Karl', plantById(planting.plantId)).join(' ');
}

describe('Der Name einer Pflanze', () => {
  it('wird gekürzt und lässt sich wieder wegnehmen', () => {
    const plain = aPlanting();
    expect(withNickname(plain, '  Karl ').nickname).toBe('Karl');
    expect(withNickname(plain, 'x'.repeat(50)).nickname).toHaveLength(MAX_NICKNAME);
    expect(withNickname({ ...plain, nickname: 'Karl' }, ' ')).toEqual(plain);
  });

  it('steht in der Sicherung, und ohne Namen fehlt das Feld', () => {
    const garden = aGarden(KARL);
    expect(readGarden(writeGarden(garden))).toEqual(garden);
    expect(writeGarden(aGarden(aPlanting()))).not.toContain('nickname');
  });

  it('muss in der Sicherung ein Text sein', () => {
    const broken = writeGarden(aGarden(KARL)).replace('"Karl"', '7');
    expect(() => readGarden(broken)).toThrow('beschädigt');
  });

  it('geht nicht auf ein kopiertes Beet über', () => {
    const { plantings } = withCopiedBed({
      garden: aGarden(KARL),
      bed: BED,
      copy: { ...BED, id: 'kopie' },
      today: on(1, 6),
      region: GERMANY,
      createId: () => 'neu',
    });
    expect(plantings.map(({ nickname }) => nickname)).toEqual(['Karl', undefined]);
  });
});

describe('Besuchen', () => {
  it('kann man, wer noch kommt oder da ist, aber nicht, wer schon abgeräumt ist', () => {
    const cleared = aPlanting({ nickname: 'Uli', done: [{ kind: 'clear', year: 2027 }] });
    const garden = aGarden(KARL, aPlanting(), cleared);
    expect(friendsIn(garden, on(1, 4))).toEqual([KARL]);
    expect(friendsIn(garden, KARL.to)).toEqual([KARL]);
    expect(friendsIn(garden, KARL.to + 1)).toEqual([]);
    expect(visitOn(cleared, on(1, 8), GERMANY).kind).toBe('gone');
  });

  it('zählt vor dem Einzug die Nächte', () => {
    expect(storyOf(KARL, KARL.from - 1)).toContain('Noch 1 Mal schlafen, dann komme ich ins Beet.');
  });

  it('erzählt, wie groß sie ist und wann sie reif wird', () => {
    const visit = visitOn(KARL, KARL.from + 30, GERMANY);
    expect(visit).toMatchObject({ kind: 'awake', daysHere: 30, siblings: 0, mood: 'growing' });
    const toHarvest = plantById('tomate').growth.daysToHarvest - 30;
    expect(storyOf(KARL, KARL.from + 30)).toContain(`Noch ${toHarvest} Mal schlafen, dann bin ich reif.`);
  });

  it('schickt Kinder vor dem Probieren zu einem Großen', () => {
    expect(storyOf(KARL, on(20, 8))).toContain('Frag einen Großen, bevor du mich pflückst oder probierst.');
  });

  it('spricht bei Blumen vom Blühen, nicht vom Ernten', () => {
    const flower = aPlanting({ plantId: 'tagetes' });
    expect(storyOf(flower, flower.from + 5)).toContain('dann blühe ich.');
    expect(storyOf(flower, on(20, 8))).not.toContain('reif');
  });

  it('lässt im Winter schlafen, was wiederkommt', () => {
    const strawberry = aPlanting({ plantId: 'erdbeere', from: on(1, 8, 2024), to: OPEN_END });
    const mint = aPlanting({ plantId: 'minze', from: on(1, 5, 2024), to: OPEN_END });
    const visit = visitOn(mint, on(10, 1), GERMANY);
    expect(visit.kind).toBe('asleep');
    expect(storyOf(mint, on(10, 1))).toContain('seit 2 Jahren');
    expect(visitIdeas(visit, on(10, 1))).toEqual([]);
    expect(visitOn(strawberry, on(20, 6), GERMANY).kind).toBe('awake');
  });

  it('bringt jeden Tag etwas anderes zum Spielen', () => {
    const visit = visitOn(KARL, on(1, 7), GERMANY);
    expect(visitIdeas(visit, on(1, 7))).not.toEqual(visitIdeas(visit, on(2, 7)));
  });
});
