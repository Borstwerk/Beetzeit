import { describe, expect, it } from 'vitest';
import { findRelation } from '../src/domain/relations';
import { rotationIssues } from '../src/domain/rotation';
import { aPlanting, summerOf } from './builders';
import expected from './fixtures/pflanzplaner-rules.json';

/**
 * Die Regeln stammen aus dem Familien-Gartenplaner (Python). Die Fixture enthält dessen Ergebnisse
 * für alle Paare seiner 41 Pflanzen. So fällt auf, wenn sich beide Programme auseinanderentwickeln.
 */
const KIND: Record<string, string> = {
  gut: 'good',
  schlecht: 'bad',
  umstritten: 'disputed',
  familie: 'sameFamily',
};
const EVIDENCE: Record<string, string> = {
  belegt: 'proven',
  erfahrung: 'experience',
  umstritten: 'disputed',
};

const ORIGINAL_PLANTS = (
  'tomate paprika kartoffel zucchini gurke kuerbis weisskohl brokkoli blumenkohl gruenkohl kohlrabi radieschen ' +
  'rucola moehre sellerie fenchel petersilie dill kopfsalat pfluecksalat feldsalat spinat mangold rote_bete ' +
  'zwiebel knoblauch lauch schnittlauch buschbohne stangenbohne erbse mais basilikum thymian bohnenkraut ' +
  'tagetes ringelblume kapuzinerkresse borretsch phacelia gelbsenf'
).split(' ');

describe('Gleiche Ergebnisse wie der Pflanzplaner', () => {
  it('bei allen Nachbarschaften', () => {
    const actual = ORIGINAL_PLANTS.flatMap((a, index) =>
      ORIGINAL_PLANTS.slice(index + 1).flatMap((b) => {
        const relation = findRelation(a, b);
        return relation ? [[a, b, relation.kind, relation.evidence, relation.source].join(' ')] : [];
      }),
    );
    const wanted = expected.relations.map(([a, b, kind, evidence, source]) =>
      [a, b, KIND[kind ?? ''], EVIDENCE[evidence ?? ''], source].join(' '),
    );
    expect(actual.sort()).toEqual(wanted.sort());
  });

  it('bei der Fruchtfolge', () => {
    const previous = 'kartoffel weisskohl erbse moehre kopfsalat zwiebel gelbsenf schnittlauch mais'.split(
      ' ',
    );
    const actual = ORIGINAL_PLANTS.flatMap((plantId) =>
      previous.flatMap((earlierId) =>
        [1, 3, 4, 5].flatMap((gap) => {
          const earlier = aPlanting({ plantId: earlierId, ...summerOf(2027 - gap) });
          const issues = rotationIssues(aPlanting({ plantId }), [earlier]);
          return issues.length ? [`${plantId} ${earlierId} ${gap} ${issues.length}`] : [];
        }),
      ),
    );
    expect(actual.sort()).toEqual((expected.rotation as unknown[][]).map((row) => row.join(' ')).sort());
  });
});
