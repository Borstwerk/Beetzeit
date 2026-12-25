import type { Evidence, Relation, RelationKind } from '../types';

export interface CatalogRelation extends Relation {
  readonly plants: readonly [string, string];
}

const CABBAGES = ['weisskohl', 'brokkoli', 'blumenkohl', 'gruenkohl', 'kohlrabi'];
const BEANS = ['buschbohne', 'stangenbohne'];
const ALLIUMS = ['zwiebel', 'knoblauch', 'lauch', 'schnittlauch'];

const COMPATIBLE = 'Vertragen sich gut.';
const OFTEN_GOOD = 'Häufig als gute Nachbarschaft genannt.';
const OFTEN_BAD = 'Häufig als ungünstig genannt.';
const APHID_TRAP = 'Kapuzinerkresse lenkt Blattläuse auf sich.';
const ATTRACTS_HELPERS = 'Ringelblume lockt Insekten an, die Blattläuse fressen.';
const ATTRACTS_POLLINATORS = 'Borretsch lockt Bienen und Hummeln an, die auch das Gemüse bestäuben.';
const AGAINST_NEMATODES = 'Tagetes kann winzige Würmer im Boden verringern, die an Wurzeln fressen.';
const SHADED_SOIL = 'Klassisches Paar: Die großen Blätter geben dem Boden unter dem Mais Schatten.';

/** Ein Eintrag für jede Kombination aus beiden Listen. */
function pairs(
  kind: RelationKind,
  left: readonly string[],
  right: readonly string[],
  reason: string,
  evidence: Evidence = 'experience',
  source = 'praxis',
): CatalogRelation[] {
  return left.flatMap((a) =>
    right.map((b): CatalogRelation => ({ plants: [a, b], kind, reason, evidence, source })),
  );
}

export const RELATIONS: readonly CatalogRelation[] = [
  // Von einer Fachquelle gestützt
  ...pairs(
    'bad',
    ['tomate'],
    ['kartoffel'],
    'Beide bekommen dieselbe Krankheit, und sie springt von der Kartoffel auf die Tomate über.',
    'proven',
    'sbb-fruchtfolge',
  ),
  ...pairs(
    'disputed',
    ['zwiebel'],
    ['moehre'],
    'Oft empfohlen, weil sie Schädlinge voneinander fernhalten sollen. Die Bayerische Gartenakademie rät ab: ' +
      'Beide brauchen unterschiedlich viel Wasser und Dünger, und gegen die Schädlinge hilft es nur selten.',
    'proven',
    'lwg-2104',
  ),
  ...pairs(
    'good',
    ['erbse'],
    ['radieschen'],
    'Laut Gartenakademie passt eine Reihe Radieschen zwischen zwei Erbsenreihen.',
    'proven',
    'lwg-2104',
  ),

  // Erfahrungswerte: günstig
  ...pairs('good', ['tomate'], ['basilikum'], 'Klassisches Paar mit ähnlichen Ansprüchen an Wärme.'),
  ...pairs(
    'good',
    ['tomate'],
    ['petersilie'],
    'Vertragen sich gut: Die Tomate wächst hoch, die Petersilie bleibt niedrig.',
  ),
  ...pairs('good', ['tomate', 'kartoffel'], ['tagetes'], AGAINST_NEMATODES),
  ...pairs('good', ['tomate', ...CABBAGES], ['ringelblume'], ATTRACTS_HELPERS),
  ...pairs(
    'good',
    ['tomate'],
    ['knoblauch'],
    'Häufig empfohlen. Dass es gegen Pilzkrankheiten hilft, ist nicht nachgewiesen.',
  ),
  ...pairs('good', ['tomate'], ['kopfsalat'], 'Salat nutzt den Platz, solange die Tomaten klein sind.'),
  ...pairs('good', ['tomate'], CABBAGES, OFTEN_GOOD),
  ...pairs('good', ['moehre'], ['lauch'], 'Häufig empfohlen, die Wirkung ist umstritten.'),
  ...pairs('good', ['moehre'], ['erbse'], COMPATIBLE),
  ...pairs(
    'good',
    ['moehre'],
    ['kopfsalat'],
    'Vertragen sich gut: Ihre Wurzeln reichen unterschiedlich tief.',
  ),
  ...pairs(
    'good',
    ['moehre'],
    ['radieschen'],
    'Radieschen gehen schnell auf. So siehst du früh, wo die Möhren stehen.',
  ),
  ...pairs('good', ['moehre'], ['dill'], OFTEN_GOOD),
  ...pairs('good', BEANS, ['bohnenkraut'], 'Bohnenkraut soll Blattläuse von den Bohnen fernhalten.'),
  ...pairs('good', BEANS, ['gurke', 'kopfsalat'], COMPATIBLE),
  ...pairs('good', BEANS, ['kartoffel'], OFTEN_GOOD),
  ...pairs(
    'good',
    ['stangenbohne'],
    ['mais'],
    'Die Bohne klettert am Mais hoch, und ihre Wurzeln düngen den Boden.',
  ),
  ...pairs('good', ['zucchini', 'kuerbis'], ['mais'], SHADED_SOIL),
  ...pairs('good', ['gurke'], ['dill'], 'Klassisches Paar.'),
  ...pairs('good', ['gurke', 'zucchini'], ['borretsch'], ATTRACTS_POLLINATORS),
  ...pairs(
    'good',
    CABBAGES,
    ['sellerie'],
    'Sellerie soll die Schmetterlinge stören, deren Raupen Kohl fressen.',
  ),
  ...pairs(
    'good',
    ['kopfsalat'],
    [...CABBAGES, 'erbse', 'gurke', 'radieschen', 'spinat', 'zwiebel', 'knoblauch'],
    COMPATIBLE,
  ),
  ...pairs('good', ['radieschen'], ['spinat', 'mangold'], COMPATIBLE),
  ...pairs('good', ['tomate', 'zucchini', 'gurke', 'buschbohne', 'kuerbis'], ['kapuzinerkresse'], APHID_TRAP),

  // Erfahrungswerte: ungünstig
  ...pairs('bad', ['tomate'], ['gurke'], 'Gurken mögen es feucht, Tomaten brauchen trockene Blätter.'),
  ...pairs('bad', ['tomate'], ['fenchel'], 'Fenchel gilt als schwieriger Nachbar für viele Gemüse.'),
  ...pairs(
    'bad',
    [...BEANS, 'erbse'],
    ALLIUMS,
    'Zwiebeln, Knoblauch und Lauch sollen Bohnen und Erbsen beim Wachsen stören.',
  ),
  ...pairs(
    'bad',
    ['gurke', 'kuerbis'],
    ['kartoffel'],
    'Häufig als ungünstig genannt: Sie machen sich Konkurrenz.',
  ),
  ...pairs('bad', CABBAGES, ['zwiebel'], OFTEN_BAD),
  ...pairs('bad', ['kopfsalat'], ['petersilie', 'sellerie'], OFTEN_BAD),
];
