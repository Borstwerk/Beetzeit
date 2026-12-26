/** Direkte Sonne am Tag, die eine Pflanze für eine gute Ernte braucht, in Stunden. */
export type LightNeed = 3 | 4 | 6;

/** Was keine der Listen nennt, braucht volle Sonne, so wie Tomaten und die meisten anderen Gemüse. */
const FULL_SUN: LightNeed = 6;

/** Vor allem Blätter und Waldpflanzen, siehe docs/PFLANZENDATEN.md. */
const LEAVES_AND_BERRIES: readonly string[] = [
  'kopfsalat',
  'pfluecksalat',
  'eichblattsalat',
  'romanasalat',
  'eisbergsalat',
  'endivie',
  'radicchio',
  'zuckerhut',
  'feldsalat',
  'winterportulak',
  'spinat',
  'mangold',
  'rucola',
  'gartenkresse',
  'asiasalat',
  'gruenkohl',
  'palmkohl',
  'sauerampfer',
  'minze',
  'baerlauch',
  'waldmeister',
  'himbeere',
  'brombeere',
  'johannisbeere',
  'stachelbeere',
];

/** Wurzeln, Kohl, Hülsenfrüchte und ein Teil der Kräuter. */
const ROOTS_AND_HERBS: readonly string[] = [
  'radieschen',
  'rettich',
  'rote_bete',
  'moehre',
  'pastinake',
  'wurzelpetersilie',
  'mairuebe',
  'herbstruebe',
  'steckruebe',
  'brokkoli',
  'blumenkohl',
  'rosenkohl',
  'kohlrabi',
  'weisskohl',
  'spitzkohl',
  'rotkohl',
  'wirsing',
  'chinakohl',
  'buschbohne',
  'stangenbohne',
  'feuerbohne',
  'erbse',
  'zuckererbse',
  'rhabarber',
  'erdbeere',
  'basilikum',
  'dill',
  'estragon',
  'fruehlingszwiebel',
  'kerbel',
  'koriander',
  'liebstoeckel',
  'petersilie',
  'schnittlauch',
  'zitronenmelisse',
];

const NEEDS = new Map<string, LightNeed>([
  ...LEAVES_AND_BERRIES.map((id) => [id, 3] as const),
  ...ROOTS_AND_HERBS.map((id) => [id, 4] as const),
]);

/** Alle Pflanzen, die mit weniger als voller Sonne auskommen. */
export const UNDEMANDING: readonly string[] = [...NEEDS.keys()];

export function lightNeedOf(plantId: string): LightNeed {
  return NEEDS.get(plantId) ?? FULL_SUN;
}
