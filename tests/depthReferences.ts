/** Erdtiefe oder Topfhöhe laut Quelle, aus Zoll gerundet. */
interface DepthReference {
  readonly source: string;
  readonly plants: readonly string[];
  readonly cm: readonly [min: number, max: number];
}

const KALE = ['gruenkohl', 'palmkohl'];
const LETTUCE = ['kopfsalat', 'pfluecksalat', 'romanasalat'];
const PEAS = ['erbse', 'zuckererbse'];
const BEANS = ['buschbohne', 'stangenbohne'];
const PEPPERS = ['paprika', 'chili', 'aubergine'];
const TOMATOES = ['tomate', 'cocktailtomate'];
const SQUASH = ['zucchini', 'kuerbis', 'hokkaido', 'butternut'];
const HERBS = [
  ...['schnittlauch', 'basilikum', 'thymian', 'bohnenkraut', 'salbei', 'rosmarin', 'oregano', 'majoran'],
  ...['minze', 'zitronenmelisse', 'petersilie', 'dill', 'koriander', 'kerbel'],
];
/** Die Quelle nennt nur eine Untergrenze. */
const OR_MORE = Infinity;

export const DEPTH_REFERENCES: readonly DepthReference[] = [
  {
    source: 'ucanr-kuebel',
    plants: [
      ...[...LETTUCE, 'eisbergsalat', 'radieschen', 'fruehlingszwiebel', 'spinat', 'mangold'],
      ...[...KALE, ...HERBS],
    ],
    cm: [23, 30],
  },
  { source: 'ucanr-kuebel', plants: [...PEAS, 'moehre', ...PEPPERS], cm: [30, 36] },
  { source: 'ucanr-kuebel', plants: [...TOMATOES, 'kartoffel', ...SQUASH, ...BEANS, 'gurke'], cm: [41, 46] },

  { source: 'cornell-kuebel', plants: LETTUCE, cm: [10, OR_MORE] },
  { source: 'cornell-kuebel', plants: ['asiasalat', 'pak_choi', 'radieschen'], cm: [10, 15] },
  { source: 'cornell-kuebel', plants: BEANS, cm: [15, OR_MORE] },
  { source: 'cornell-kuebel', plants: PEAS, cm: [15, 30] },
  {
    source: 'cornell-kuebel',
    plants: ['basilikum', 'moehre', 'mangold', ...KALE, 'petersilie', 'spinat', 'knoblauch'],
    cm: [20, OR_MORE],
  },
  { source: 'cornell-kuebel', plants: ['rote_bete'], cm: [25, OR_MORE] },

  {
    source: 'boston-kuebel',
    plants: ['schnittlauch', ...LETTUCE, 'eisbergsalat', 'fruehlingszwiebel', 'spinat'],
    cm: [15, 23],
  },
  { source: 'boston-kuebel', plants: [...PEPPERS, 'rote_bete', 'moehre', 'brokkoli', ...KALE], cm: [30, 46] },
  { source: 'boston-kuebel', plants: [...TOMATOES, 'kartoffel', ...SQUASH, 'mais', 'gurke'], cm: [46, 61] },

  // Flache Salattische: So wenig genügt zur Not für junge Blätter.
  { source: 'umd-kuebel', plants: ['rucola', 'endivie', 'asiasalat'], cm: [9, OR_MORE] },
  // Genannt sind Zwergtomaten, kleine Paprika und Buschgurken.
  { source: 'umd-kuebel', plants: ['cocktailtomate', 'paprika', 'chili', 'gurke'], cm: [23, OR_MORE] },
  { source: 'oekotest-kuebel', plants: ['moehre', 'kartoffel'], cm: [30, OR_MORE] },
];
