import { describe, expect, it } from 'vitest';
import { FAMILIES, PLANTS, SOURCES, plantById } from '../src/domain/catalog';
import { SIGNS } from '../src/domain/catalog/troubles';
import { affectedBy, signsFor } from '../src/domain/troubleshooting';

const causes = SIGNS.flatMap((sign) => sign.causes.map((cause) => ({ sign, cause })));
const causesFor = (...plantIds: readonly string[]): string[] =>
  signsFor(plantIds.map(plantById)).flatMap((sign) => sign.causes.map(({ name }) => name));

describe('Ursachen', () => {
  it('nennen nur Pflanzen, Familien und Quellen, die es gibt', () => {
    const plantIds = PLANTS.map(({ id }) => id);
    for (const { cause } of causes) {
      expect(plantIds).toEqual(expect.arrayContaining([...(cause.plants ?? [])]));
      expect(Object.keys(FAMILIES)).toEqual(expect.arrayContaining([...(cause.families ?? [])]));
      expect(Object.keys(SOURCES)).toEqual(expect.arrayContaining([...cause.sources]));
    }
  });

  it('sagen immer, woran man sie erkennt und was jetzt zu tun ist', () => {
    for (const { cause } of causes) {
      expect(cause.clue).not.toBe('');
      expect(cause.now).not.toHaveLength(0);
    }
  });

  it('lassen sich innerhalb eines Zeichens unterscheiden', () => {
    for (const sign of SIGNS) {
      expect(new Set(sign.causes.map(({ clue }) => clue)).size).toBe(sign.causes.length);
    }
  });
});

describe('Suche nach der Ursache', () => {
  it('zeigt nur, was die Pflanze treffen kann', () => {
    expect(causesFor('weisskohl')).toContain('Raupen');
    expect(causesFor('tomate')).not.toContain('Raupen');
    expect(signsFor([plantById('tomate')]).map(({ id }) => id)).not.toContain('tunnels');
  });

  it('beruhigt, wenn Kartoffeln im Sommer gelb werden', () => {
    const [yellow] = signsFor([plantById('kartoffel')]);
    expect(yellow?.causes[0]?.name).toBe('Alles in Ordnung, sie wird reif');
  });

  it('verwechselt Lauch nicht mit seiner Familie', () => {
    expect(causesFor('lauch')).toContain('Rost');
    expect(causesFor('zwiebel')).not.toContain('Rost');
  });

  it('kennt für jede Pflanze im Katalog Schnecken und Durst', () => {
    for (const { id } of PLANTS)
      expect(causesFor(id)).toEqual(expect.arrayContaining(['Schnecken', 'Durst']));
  });

  it('schließt ohne Pflanzen nichts aus', () => {
    expect(signsFor([])).toEqual(SIGNS);
  });

  it('nennt die betroffenen Pflanzen aus dem Beet', () => {
    const grown = ['tomate', 'weisskohl', 'radieschen'].map(plantById);
    const caterpillars = causes.find(({ cause }) => cause.name === 'Raupen');
    const slugs = causes.find(({ cause }) => cause.name === 'Schnecken');
    expect(caterpillars && affectedBy(caterpillars.cause, grown)?.map(({ id }) => id)).toEqual([
      'weisskohl',
      'radieschen',
    ]);
    expect(slugs && affectedBy(slugs.cause, grown)).toBeUndefined();
  });
});
