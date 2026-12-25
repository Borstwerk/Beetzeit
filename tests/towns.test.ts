import { describe, expect, it } from 'vitest';
import places from '../src/data/places.json';
import groups from '../src/data/towns.json';
import { createTownSearch, readTowns, type Town } from '../src/domain/towns';

const TOWNS = readTowns(groups);
const search = createTownSearch(TOWNS);

function aTown(name: string, district = 'Landkreis Harburg', thousandInhabitants = 0): Town {
  return { name, district, station: 'Testort', thousandInhabitants };
}

function namesFor(query: string, ...towns: readonly Town[]): string[] {
  return createTownSearch(towns)(query, 10).map(({ name }) => name);
}

describe('Ortsverzeichnis', () => {
  it('führt jeden Ort zu einem bekannten Beobachtungsort', () => {
    const stations = new Set(places.places.map(({ name }) => name));
    expect(TOWNS.length).toBeGreaterThan(80_000);
    expect(TOWNS.filter(({ station }) => !stations.has(station))).toEqual([]);
  });

  it('nennt jeden Ort mit Namen und Landkreis nur einmal', () => {
    expect(TOWNS.filter(({ name, district }) => !name || !district)).toEqual([]);
    expect(new Set(TOWNS.map(({ name, district }) => `${name}|${district}`)).size).toBe(TOWNS.length);
  });

  it('kennt auch Dörfer ohne eigene Beobachtungen', () => {
    expect(search('Worpswede', 5)).toMatchObject([
      { name: 'Worpswede', district: 'Landkreis Osterholz', station: 'Waakhausen' },
    ]);
  });

  it.each([
    'Berlin',
    'Hamburg',
    'München',
    'Köln',
    'Nürnberg',
    'Greifswald',
    'Freiburg',
    'Frankfurt',
    'Halle',
  ])('nennt zu %s zuerst die große Stadt', (name) => {
    const [first] = search(name, 5);
    expect(first?.name).toContain(name);
    expect(first?.thousandInhabitants).toBeGreaterThan(50);
  });
});

describe('Ort suchen', () => {
  it('ordnet nach Treffer und dann nach Größe', () => {
    const towns = [
      aTown('Bad Neustadt', undefined, 90),
      aTown('Neustadt-Glewe', undefined, 7),
      aTown('Neustadt'),
      aTown('Neustadt', 'Landkreis Celle', 5),
    ];
    expect(createTownSearch(towns)('neustadt', 10)).toEqual([towns[1], towns[3], towns[2], towns[0]]);
  });

  it('versteht den Landkreis als Zusatz', () => {
    const towns = [aTown('Neustadt'), aTown('Neustadt', 'Landkreis Celle')];
    expect(createTownSearch(towns)('neustadt celle', 10)).toEqual([towns[1]]);
    expect(createTownSearch(towns)('celle', 10)).toEqual([]);
  });

  it('sieht über Satzzeichen, Großschreibung und ß hinweg', () => {
    expect(namesFor(' HALLE saale', aTown('Halle (Saale)'))).toEqual(['Halle (Saale)']);
    expect(namesFor('giessen', aTown('Gießen'))).toEqual(['Gießen']);
  });

  it('findet nichts ohne Eingabe und nichts mitten im Wort', () => {
    expect(namesFor(' ', aTown('Lahr'))).toEqual([]);
    expect(namesFor('?', aTown('Lahr'))).toEqual([]);
    expect(namesFor('ahr', aTown('Lahr'))).toEqual([]);
  });

  it('hält sich an die gewünschte Anzahl', () => {
    expect(search('a', 5)).toHaveLength(5);
  });
});
