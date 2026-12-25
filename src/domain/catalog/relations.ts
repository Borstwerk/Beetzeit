import type { Evidence, Relation, RelationKind } from '../types';

export interface CatalogRelation extends Relation {
  readonly plants: readonly [string, string];
}

const CABBAGES = ['weisskohl', 'brokkoli', 'blumenkohl', 'gruenkohl', 'kohlrabi'];
const BEANS = ['buschbohne', 'stangenbohne'];
const ALLIUMS = ['zwiebel', 'knoblauch', 'lauch', 'schnittlauch'];

const COMPATIBLE = 'Verträgliche Nachbarn.';
const OFTEN_GOOD = 'Häufig als gute Nachbarschaft genannt.';
const OFTEN_BAD = 'Häufig als ungünstig genannt.';
const APHID_TRAP = 'Kapuzinerkresse lenkt Blattläuse auf sich.';
const ATTRACTS_HELPERS = 'Ringelblume lockt Nützlinge an.';
const ATTRACTS_POLLINATORS = 'Borretsch lockt Bestäuber an.';
const AGAINST_NEMATODES = 'Tagetes kann Bodennematoden mindern.';
const SHADED_SOIL = 'Klassische Kombination: Kürbisblätter beschatten den Boden unter dem Mais.';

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
    'Beide Nachtschattengewächse: Kraut- und Braunfäule springt von der Kartoffel auf die Tomate über.',
    'proven',
    'sbb-fruchtfolge',
  ),
  ...pairs(
    'disputed',
    ['zwiebel'],
    ['moehre'],
    'Oft empfohlen gegen Möhren- und Zwiebelfliege. Die Bayerische Gartenakademie rät ab: Nährstoff- und ' +
      'Wasserbedarf passen nicht zusammen, die Fliegenabwehr wirkt nur selten.',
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
  ...pairs('good', ['tomate'], ['petersilie'], 'Verträgliche Nachbarn mit unterschiedlicher Wuchshöhe.'),
  ...pairs('good', ['tomate', 'kartoffel'], ['tagetes'], AGAINST_NEMATODES),
  ...pairs('good', ['tomate', ...CABBAGES], ['ringelblume'], ATTRACTS_HELPERS),
  ...pairs('good', ['tomate'], ['knoblauch'], 'Häufig empfohlen, Wirkung gegen Pilze nicht nachgewiesen.'),
  ...pairs('good', ['tomate'], ['kopfsalat'], 'Salat nutzt den Platz, solange die Tomaten klein sind.'),
  ...pairs('good', ['tomate'], CABBAGES, OFTEN_GOOD),
  ...pairs('good', ['moehre'], ['lauch'], 'Häufig empfohlen, die Wirkung ist umstritten.'),
  ...pairs('good', ['moehre'], ['erbse'], COMPATIBLE),
  ...pairs('good', ['moehre'], ['kopfsalat'], 'Verträgliche Nachbarn mit unterschiedlicher Wurzeltiefe.'),
  ...pairs('good', ['moehre'], ['radieschen'], 'Radieschen keimen schnell und markieren die Möhrenreihen.'),
  ...pairs('good', ['moehre'], ['dill'], OFTEN_GOOD),
  ...pairs('good', BEANS, ['bohnenkraut'], 'Bohnenkraut soll die Schwarze Bohnenlaus fernhalten.'),
  ...pairs('good', BEANS, ['gurke', 'kopfsalat'], COMPATIBLE),
  ...pairs('good', BEANS, ['kartoffel'], OFTEN_GOOD),
  ...pairs('good', ['stangenbohne'], ['mais'], 'Mais dient als Rankhilfe, die Bohne bindet Stickstoff.'),
  ...pairs('good', ['zucchini', 'kuerbis'], ['mais'], SHADED_SOIL),
  ...pairs('good', ['gurke'], ['dill'], 'Klassisches Paar.'),
  ...pairs('good', ['gurke', 'zucchini'], ['borretsch'], ATTRACTS_POLLINATORS),
  ...pairs('good', CABBAGES, ['sellerie'], 'Sellerie soll Kohlweißlinge stören.'),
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
    'Lauchgewächse sollen das Wachstum von Hülsenfrüchten hemmen.',
  ),
  ...pairs('bad', ['gurke', 'kuerbis'], ['kartoffel'], 'Häufig als ungünstig genannt: Konkurrenz.'),
  ...pairs('bad', CABBAGES, ['zwiebel'], OFTEN_BAD),
  ...pairs('bad', ['kopfsalat'], ['petersilie', 'sellerie'], OFTEN_BAD),
];
