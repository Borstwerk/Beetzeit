import { describe, expect, it } from 'vitest';
import { FAMILIES, PLANTS, RELATIONS } from '../src/domain/catalog';
import { guideFor } from '../src/domain/guide';
import { aPlanting } from './builders';

/** Wörter, die nur versteht, wer schon gärtnert. */
const JARGON =
  /eisheilig|gründüngung|vorkultur|nachkultur|dauerkultur|mischkultur|fruchtfolge|zehrer|stickstoff|nährstoff|nitrat|nematod|nützling|bestäuber|kohlhernie|braunfäule|rankhilfe|ranken|schießt|vorziehen|pikier|ausgeiz|lichtkeimer|dunkelkeimer|keimen|breitwürfig|anhäufeln|mulch|organisch|humus|überwinter|gewächse|blütler/i;

const texts = [
  ...PLANTS.flatMap(({ name, tip }) => [name, tip ?? '']),
  ...Object.values(FAMILIES).flatMap(({ name, breakText }) => [name, breakText]),
  ...RELATIONS.map(({ reason }) => reason),
  ...PLANTS.flatMap(({ id }) =>
    (['ground', 'pot'] as const).flatMap((bedKind) =>
      (['sow', 'plantOut', 'harvest', 'clear'] as const).flatMap((kind) => {
        const plantings = [aPlanting({ plantId: id })] as const;
        const { needs, steps, caution } = guideFor({ kind, plantings }, bedKind);
        return [...needs, ...steps, caution ?? ''];
      }),
    ),
  ),
];

describe('Texte zu Pflanzen, Nachbarn und Aufgaben', () => {
  it('kommen ohne Fachwörter aus', () => {
    expect(texts.filter((text) => JARGON.test(text))).toEqual([]);
  });
});
