/**
 * Werte aus Fachquellen, so abgeschrieben, wie sie dort stehen. `referenceValues.test.ts` prüft den
 * Katalog dagegen. Fehlt eine Angabe, nennt die Quelle sie nicht.
 */

/** Monatsspanne. Ohne zweiten Wert nennt die Quelle nur den Beginn („ab Mai“). */
export type OpenMonthRange = readonly [from: number, to?: number];

export interface ReferenceValues {
  readonly source: string;
  readonly plants: readonly string[];
  readonly indoors?: OpenMonthRange;
  /** Mehrere Spannen, wenn die Quelle getrennte Zeitfenster nennt. */
  readonly sow?: readonly OpenMonthRange[];
  readonly plantOut?: readonly OpenMonthRange[];
  readonly harvest?: readonly OpenMonthRange[];
  /** Platz je Pflanze: Reihenabstand mal Abstand in der Reihe, bei Spannen kleinster und größter Wert. */
  readonly areaCm2?: readonly [min: number, max: number];
  /** Abstand in der Reihe, wenn der Reihenabstand für Maschinen gedacht ist und im Garten nichts sagt. */
  readonly inRowCm?: readonly [min: number, max: number];
  /** Tage vom Säen oder Auspflanzen im Beet bis zum Erntebeginn, genannt oder aus den Terminen gerechnet. */
  readonly days?: readonly [min: number, max: number];
  readonly heightCm?: readonly [min: number, max: number];
}

type Values = Omit<ReferenceValues, 'source' | 'plants'>;
type Rows = readonly (readonly [plants: string, values: Values])[];

function from(source: string, rows: Rows): ReferenceValues[] {
  return rows.map(([plants, values]) => ({ source, plants: plants.split(' '), ...values }));
}

function spacing(rowCm: number, inRowCm: number): Pick<Values, 'areaCm2'> {
  return { areaCm2: [rowCm * inRowCm, rowCm * inRowCm] };
}

/** Saat ins Freiland (`sow`) und Frühbeet (`indoors`), Pflanzung mit und ohne Folie. */
const LWG_DATES = from('lwg-termine', [
  ['kopfsalat', { ...spacing(25, 25), sow: [[5, 7]], plantOut: [[3, 8]], harvest: [[5, 9]] }],
  ['eisbergsalat', { ...spacing(30, 30), sow: [[6, 7]], plantOut: [[4, 7]], harvest: [[5, 9]] }],
  ['endivie', { ...spacing(30, 30), indoors: [5, 7], plantOut: [[6, 8]], harvest: [[9, 11]] }],
  ['zuckerhut', { ...spacing(40, 30), indoors: [6, 7], plantOut: [[6, 8]], harvest: [[10, 11]] }],
  [
    'spinat',
    {
      ...spacing(20, 10),
      sow: [
        [3, 4],
        [8, 9],
      ],
      harvest: [
        [3, 4],
        [10, 11],
      ],
    },
  ],
  ['mangold', { ...spacing(30, 30), sow: [[4, 6]], harvest: [[6, 9]] }],
  ['feldsalat', { sow: [[8, 9]], harvest: [[11, 3]] }],
  ['fenchel', { ...spacing(40, 25), indoors: [5, 6], plantOut: [[6, 7]], harvest: [[8, 10]] }],
  ['blumenkohl', { ...spacing(50, 50), plantOut: [[4, 7]], harvest: [[7, 10]] }],
  ['brokkoli', { ...spacing(50, 50), plantOut: [[5, 8]], harvest: [[7, 10]] }],
  ['chinakohl', { ...spacing(40, 35), plantOut: [[7, 8]], harvest: [[9, 11]] }],
  ['rosenkohl', { ...spacing(60, 60), plantOut: [[5, 7]], harvest: [[10, 2]] }],
  ['kohlrabi', { ...spacing(25, 20), indoors: [4, 7], plantOut: [[4, 8]], harvest: [[6, 9]] }],
  ['weisskohl', { ...spacing(50, 50), plantOut: [[4, 6]], harvest: [[6, 11]] }],
  ['rotkohl', { ...spacing(60, 50), plantOut: [[4, 6]], harvest: [[7, 11]] }],
  ['wirsing', { ...spacing(40, 40), plantOut: [[4, 6]], harvest: [[6, 11]] }],
  ['gruenkohl', { ...spacing(50, 50), indoors: [5, 6], plantOut: [[6, 7]], harvest: [[10, 12]] }],
  ['gurke', { plantOut: [[5, 6]], harvest: [[7, 8]] }],
  ['zucchini', { ...spacing(80, 80), plantOut: [[5, 6]], harvest: [[7, 9]] }],
  ['tomate cocktailtomate', { ...spacing(80, 50), plantOut: [[5, 6]], harvest: [[7, 10]] }],
  ['paprika', { ...spacing(60, 40), plantOut: [[5, 6]], harvest: [[8, 9]], days: [90, 90] }],
  ['mais', { ...spacing(45, 45), plantOut: [[5, 5]], harvest: [[8, 9]] }],
  ['radieschen', { ...spacing(15, 4), sow: [[3, 9]], harvest: [[4, 10]] }],
  ['rettich', { ...spacing(20, 15), sow: [[3, 8]], harvest: [[5, 10]] }],
  ['moehre', { sow: [[3, 6]], harvest: [[6, 10]] }],
  ['pastinake', { ...spacing(40, 10), sow: [[3, 5]], harvest: [[9, 2]] }],
  ['sellerie', { ...spacing(40, 40), plantOut: [[5, 7]], harvest: [[8, 11]] }],
  ['schwarzwurzel', { ...spacing(25, 6), sow: [[3, 4]], harvest: [[10, 12]] }],
  ['rote_bete', { ...spacing(25, 8), sow: [[5, 6]], harvest: [[7, 10]], days: [80, 80] }],
  ['kartoffel', { ...spacing(60, 30), plantOut: [[4, 5]], harvest: [[6, 9]] }],
  ['erbse zuckererbse', { ...spacing(50, 4), sow: [[3, 4]], harvest: [[5, 8]] }],
  ['buschbohne', { ...spacing(40, 6), sow: [[5, 7]], harvest: [[7, 10]], days: [60, 60] }],
  ['stangenbohne', { sow: [[5, 6]], harvest: [[7, 10]] }],
  ['fruehlingszwiebel', { sow: [[3, 3]], harvest: [[6, 10]] }],
  ['zwiebel', { ...spacing(25, 5), plantOut: [[3, 3]], harvest: [[8, 9]] }],
  ['schalotte', { ...spacing(30, 15), plantOut: [[3, 3]], harvest: [[7, 8]] }],
  ['lauch', { ...spacing(30, 15), indoors: [3, 6], plantOut: [[5, 8]], harvest: [[9, 2]] }],
]);

const LWG_SUCCESSION = from('lwg-2102', [
  ['buschbohne', { sow: [[5, 7]], harvest: [[9, 9]] }],
  ['pak_choi', { sow: [[6, 7]], harvest: [[9, 10]] }],
  ['radicchio', { sow: [[7, 7]], harvest: [[10, 10]] }],
  ['spinat', { sow: [[8, 10]], harvest: [[9, 11]] }],
  ['endivie', { indoors: [6, 7], plantOut: [[6, 8]], harvest: [[9, 11]] }],
  ['feldsalat', { sow: [[8, 9]], harvest: [[9, 3]] }],
  ['gruenkohl', { indoors: [5, 6], plantOut: [[6, 7]], harvest: [[10, 2]] }],
]);

/** Stangenbohnen: Gruppen von etwa 12 Körnern auf 60 × 50 cm. */
const LWG_LEAFLET = from('lwg-gemuese', [
  ['pfluecksalat', spacing(25, 25)],
  ['paprika', { ...spacing(60, 40), plantOut: [[5, 5]], harvest: [[8, 10]] }],
  ['moehre', spacing(25, 2)],
  ['stangenbohne', { areaCm2: [250, 250], sow: [[5, 6]], harvest: [[7, 10]] }],
]);

const LWG_HERBS = from('lwg-2166', [
  ['liebstoeckel', { harvest: [[5, 10]], heightCm: [100, 120] }],
  ['oregano', { harvest: [[6, 8]], heightCm: [30, 50] }],
  ['minze', { harvest: [[6, 10]], heightCm: [40, 60] }],
  ['rosmarin', { harvest: [[5, 10]], heightCm: [60, 100] }],
  ['salbei', { harvest: [[5, 10]], heightCm: [30, 50] }],
  ['schnittlauch', { sow: [[4, 4]], harvest: [[4, 11]], heightCm: [30, 30] }],
  ['thymian', { harvest: [[5, 9]], heightCm: [20, 30] }],
  ['zitronenmelisse', { harvest: [[6, 10]], heightCm: [50, 80] }],
  ['basilikum', { harvest: [[6, 9]], heightCm: [25, 50] }],
  ['bohnenkraut', { harvest: [[6, 9]], heightCm: [30, 40] }],
  ['borretsch', { sow: [[4]], heightCm: [30, 50] }],
  ['dill', { harvest: [[6, 11]], heightCm: [80, 120] }],
  ['kerbel', { harvest: [[6, 11]], heightCm: [20, 30] }],
  ['gartenkresse', { sow: [[4, 9]], harvest: [[4, 10]], heightCm: [10, 10] }],
  ['majoran', { harvest: [[7, 9]], heightCm: [30, 50] }],
  ['petersilie', { sow: [[4]], harvest: [[5, 12]], heightCm: [20, 30] }],
  ['rucola', { sow: [[4, 9]], harvest: [[5, 10]], heightCm: [10, 20] }],
]);

const LWG_OTHERS = [
  ...from('lwg-2171', [
    [
      'aubergine',
      {
        ...spacing(60, 50),
        indoors: [3],
        plantOut: [[5, 5]],
        harvest: [[8]],
        days: [84, 84],
        heightCm: [80, 100],
      },
    ],
  ]),
  ...from('lwg-2176', [['rhabarber', { areaCm2: [10000, 10000], plantOut: [[9]], harvest: [[4, 6]] }]]),
  ...from('lwg-2179', [['suesskartoffel', { areaCm2: [1800, 2400], harvest: [[9, 10]] }]]),
  ...from('lwg-3182', [['erdbeere', { areaCm2: [1000, 1200], plantOut: [[7, 8]], harvest: [[5, 7]] }]]),
  ...from('lwg-steckruebe', [['steckruebe', { harvest: [[10]] }]]),
];

/** Übersicht „Kultur verschiedener Gemüsearten im Hausgarten“. */
const RLP = from('rlp-hausgarten', [
  ['stangensellerie', { ...spacing(40, 30), indoors: [3, 4], plantOut: [[5, 5]], harvest: [[8, 10]] }],
  [
    'mairuebe',
    {
      ...spacing(20, 10),
      sow: [
        [4, 4],
        [7, 8],
      ],
    },
  ],
  ['mangold', { ...spacing(30, 20), sow: [[4, 5]], harvest: [[6]] }],
  ['pastinake', { ...spacing(30, 15), sow: [[4, 4]], harvest: [[9]] }],
  ['radicchio', { ...spacing(15, 10), sow: [[6, 6]], harvest: [[10, 11]] }],
  ['schalotte', { ...spacing(20, 12), plantOut: [[3, 3]], harvest: [[7, 7]] }],
  ['schwarzwurzel', { ...spacing(25, 7), sow: [[3, 3]], harvest: [[10, 11]] }],
  ['winterheckenzwiebel', { ...spacing(30, 30), sow: [[8, 8]], plantOut: [[9, 9]], harvest: [[3, 10]] }],
  ['zucchini', { areaCm2: [10000, 10000], indoors: [4, 4], plantOut: [[5, 5]], harvest: [[7, 10]] }],
  ['zuckererbse', { ...spacing(40, 3), sow: [[3, 3]], harvest: [[7, 7]] }],
  ['mais', { ...spacing(70, 20), harvest: [[7]] }],
]);

/** Monatslisten „Dies kann im … gesät oder gepflanzt werden“ und Erntekalender für Salat. */
const BZL = from('bzl-1559', [
  ['tomate cocktailtomate paprika', { indoors: [3, 4], plantOut: [[5, 6]] }],
  ['chili', { indoors: [3, 4], plantOut: [[5]] }],
  ['aubergine', { indoors: [3, 4] }],
  ['andenbeere', { indoors: [3, 4], plantOut: [[5, 5]] }],
  ['kuerbis hokkaido butternut zucchini', { indoors: [4, 4], plantOut: [[5, 6]] }],
  ['kartoffel', { plantOut: [[4, 5]] }],
  ['weisskohl rotkohl', { indoors: [3, 4], plantOut: [[4, 6]] }],
  ['spitzkohl', { indoors: [3, 6], plantOut: [[3, 7]] }],
  ['wirsing', { indoors: [3, 5], plantOut: [[3, 7]] }],
  ['rosenkohl', { indoors: [3, 4], plantOut: [[4, 6]] }],
  ['blumenkohl brokkoli', { indoors: [3, 7], plantOut: [[4, 8]] }],
  ['kohlrabi', { indoors: [3, 6], plantOut: [[4, 7]] }],
  ['chinakohl', { indoors: [4, 7], plantOut: [[5, 8]], harvest: [[7, 11]] }],
  ['steckruebe', { indoors: [5, 5], sow: [[6, 6]], plantOut: [[7, 7]] }],
  ['fenchel', { indoors: [4, 6], plantOut: [[5, 7]] }],
  ['sellerie stangensellerie', { indoors: [3, 4], plantOut: [[5, 5]] }],
  ['lauch', { indoors: [3, 4], plantOut: [[4, 7]] }],
  ['mais', { indoors: [4, 4], plantOut: [[5, 5]] }],
  ['kopfsalat', { indoors: [3, 7], plantOut: [[4, 8]], harvest: [[5, 8]] }],
  ['eisbergsalat', { indoors: [3, 7], plantOut: [[4, 8]], harvest: [[7, 9]] }],
  ['romanasalat', { indoors: [3, 7], plantOut: [[3, 8]], harvest: [[6, 10]] }],
  ['pfluecksalat', { sow: [[3, 7]] }],
  ['radicchio', { sow: [[6, 7]], harvest: [[9, 2]] }],
  ['zuckerhut', { harvest: [[9, 11]] }],
  ['rucola', { sow: [[4, 9]], harvest: [[5, 11]] }],
  [
    'winterportulak',
    {
      sow: [[8, 9]],
      harvest: [[11, 4]],
    },
  ],
  ['dicke_bohne', { sow: [[3, 7]] }],
  ['zuckererbse erbse', { sow: [[3, 6]] }],
  ['buschbohne stangenbohne', { sow: [[5, 7]] }],
  ['feuerbohne', { sow: [[5]] }],
  ['rote_bete', { sow: [[3, 7]] }],
  ['fruehlingszwiebel', { sow: [[3, 6]] }],
  ['zwiebel', { plantOut: [[3, 4]] }],
  [
    'knoblauch',
    {
      plantOut: [
        [3, 4],
        [9, 10],
      ],
    },
  ],
  [
    'topinambur',
    {
      plantOut: [
        [3, 4],
        [10, 11],
      ],
    },
  ],
  ['basilikum', { indoors: [3, 4], plantOut: [[5, 7]] }],
  ['koriander', { sow: [[4, 5]] }],
  ['kerbel', { sow: [[3, 7]] }],
  ['kapuzinerkresse', { sow: [[4, 6]] }],
  ['gartenkresse', { sow: [[3, 9]] }],
  ['petersilie', { sow: [[3, 5]] }],
  ['liebstoeckel', { plantOut: [[3, 4]] }],
  ['thymian', { plantOut: [[4, 5]] }],
  ['rosmarin', { plantOut: [[4, 7]] }],
  ['minze', { plantOut: [[4, 5]] }],
  ['salbei', { plantOut: [[5, 8]] }],
  ['zitronenmelisse', { plantOut: [[5, 8]] }],
  ['oregano', { plantOut: [[5, 6]] }],
]);

const SAXONY = [
  ...from('sachsen-gemuese', [
    [
      'andenbeere',
      { areaCm2: [3000, 4200], indoors: [3], plantOut: [[5]], harvest: [[8]], heightCm: [90, 110] },
    ],
    ['aubergine', { areaCm2: [3000, 4800], indoors: [3], plantOut: [[5]] }],
    ['asiasalat', { sow: [[4, 9]], days: [30, 40] }],
    ['pak_choi', { areaCm2: [600, 1000], plantOut: [[5, 8]], days: [42, 56] }],
    ['stangensellerie', { ...spacing(30, 30), indoors: [3], plantOut: [[5]], days: [56, 70] }],
    ['romanasalat', { areaCm2: [900, 1200] }],
    ['schalotte', { areaCm2: [200, 375], plantOut: [[3, 3]], harvest: [[7, 8]] }],
    [
      'winterportulak',
      {
        sow: [
          [8, 9],
          [3, 4],
        ],
      },
    ],
    ['mais', { areaCm2: [1200, 1400], harvest: [[8, 8]] }],
    ['melone', { indoors: [4, 5], plantOut: [[5, 6]] }],
  ]),
  ...from('sachsen-kraeuter', [
    ['basilikum', spacing(25, 25)],
    ['bohnenkraut', { ...spacing(20, 10), sow: [[5, 6]] }],
    ['majoran', { ...spacing(20, 10), indoors: [3, 3] }],
    ['lavendel', { ...spacing(30, 30), plantOut: [[5]], harvest: [[7]], heightCm: [30, 50] }],
    ['liebstoeckel', { areaCm2: [2500, 3600] }],
    ['dill', { sow: [[4]] }],
  ]),
  ...from('sachsen-fruehsaat', [
    ['radieschen', { areaCm2: [30, 60], sow: [[3]] }],
    ['zwiebel', { areaCm2: [120, 150] }],
    ['moehre', { areaCm2: [60, 90], sow: [[3]], days: [90, 110] }],
    ['dicke_bohne', { sow: [[3]] }],
  ]),
  ...from('sachsen-schnittblumen', [['ringelblume', { areaCm2: [375, 450], sow: [[3]] }]]),
];

const PALM_KALE = from('rlp-palmkohl', [['palmkohl', { plantOut: [[5]], heightCm: [60, 100] }]]);

const COVER_CROPS = [
  ...from('nig-gruenduengung', [
    ['phacelia', { sow: [[3, 9]] }],
    ['gelbsenf', { sow: [[3, 9]] }],
    ['buchweizen', { sow: [[5, 8]] }],
    ['sonnenblume', { sow: [[4, 8]] }],
  ]),
  ...from('dreschflegel', [['inkarnatklee', { sow: [[4, 9]] }]]),
];

/** Einziger Beleg für die Kulturdauer vieler Gemüse; kein amtliches Merkblatt. */
const MEINE_ERNTE = from('meine-ernte', [
  ['feldsalat', { days: [60, 60] }],
  ['fenchel', { ...spacing(25, 25), days: [70, 70] }],
  ['moehre', { ...spacing(25, 4), days: [100, 100] }],
  ['pastinake', { days: [180, 180] }],
  ['sellerie', { ...spacing(75, 40), days: [130, 130] }],
  ['petersilie', { ...spacing(20, 10), sow: [[4, 6]], days: [80, 80] }],
  ['dill', { ...spacing(20, 5), sow: [[4, 9]], days: [55, 55] }],
  ['mangold', { days: [75, 75] }],
  ['rote_bete', { ...spacing(25, 10), sow: [[4, 6]], days: [130, 130] }],
  ['spinat', { ...spacing(25, 5), days: [50, 50] }],
  ['mais', { ...spacing(60, 30), days: [100, 100] }],
  ['kopfsalat', { days: [50, 50] }],
  ['endivie', { ...spacing(30, 40), days: [70, 70] }],
  ['blumenkohl', { days: [80, 80] }],
  ['brokkoli', { days: [85, 85] }],
  ['kohlrabi', { ...spacing(30, 25), days: [45, 45] }],
  ['weisskohl rotkohl wirsing', { ...spacing(50, 50), days: [100, 100] }],
  ['gruenkohl', { ...spacing(75, 45), days: [140, 140] }],
  ['radieschen', { ...spacing(15, 3), days: [30, 30] }],
  ['rettich', { ...spacing(30, 10), days: [50, 50] }],
  ['rucola', { ...spacing(20, 3), days: [40, 40] }],
  ['kuerbis hokkaido butternut', { ...spacing(150, 65), indoors: [4, 5], days: [110, 110] }],
  ['zucchini', { ...spacing(100, 100), indoors: [4, 5], days: [50, 50] }],
  ['gurke', { ...spacing(100, 40), indoors: [4, 5], days: [70, 70] }],
  ['buschbohne stangenbohne', { days: [80, 80] }],
  ['erbse zuckererbse', { ...spacing(40, 5), days: [80, 80] }],
  ['kartoffel', { days: [120, 120] }],
  ['paprika', { ...spacing(40, 40), days: [60, 60] }],
  ['tomate cocktailtomate', { ...spacing(100, 50), days: [60, 60] }],
  ['zwiebel', { ...spacing(25, 10), days: [140, 140] }],
  ['lauch', { ...spacing(25, 15), days: [110, 110] }],
]);

/** Die Quelle nennt nur eine Obergrenze („bis zu 1 m“). */
const UP_TO = 0;

/** Später dazugekommene Pflanzen, je Quelle. */
const LATER_ADDITIONS = [
  ...from('sachsen-gemuese', [
    ['adzukibohne', { sow: [[5]], plantOut: [[5]], heightCm: [50, 70] }],
    ['artischocke', { ...spacing(100, 100), indoors: [3, 3], plantOut: [[5]], harvest: [[7]] }],
    ['baerlauch', { ...spacing(25, 25), plantOut: [[9, 9]] }],
    ['eiskraut', { areaCm2: [450, 800], sow: [[5]], harvest: [[7]] }],
    ['gemuesezwiebel', { indoors: [2, 2], plantOut: [[4, 4]] }],
    ['haferwurzel', spacing(30, 10)],
    ['limabohne', { ...spacing(50, 25), plantOut: [[5]], harvest: [[7]] }],
    ['malabarspinat', { ...spacing(40, 20), indoors: [3, 3], plantOut: [[5]] }],
    ['neuseelaender_spinat', { areaCm2: [4000, 5000], indoors: [3, 3], plantOut: [[5]], harvest: [[7]] }],
    ['patisson', { ...spacing(100, 50), indoors: [4, 4], plantOut: [[5]], harvest: [[6, 9]] }],
    ['sommerportulak', { sow: [[5, 8]], days: [21, 28] }],
    ['spargelbohne', { indoors: [4, 4], plantOut: [[5]], harvest: [[7, 8]] }],
    ['teltower_ruebchen', { ...spacing(20, 10), sow: [[7, 8]], harvest: [[10, 11]] }],
    [
      'loeffelkraut',
      {
        sow: [
          [3, 4],
          [8, 9],
        ],
      },
    ],
    ['zuckerwurzel', { areaCm2: [300, 450], heightCm: [100, 100] }],
  ]),
  ...from('sachsen-kraeuter', [
    ['kuemmel', { heightCm: [UP_TO, 100] }],
    ['estragon', { ...spacing(40, 40), heightCm: [UP_TO, 150] }],
    ['gewuerzfenchel', { ...spacing(50, 50), heightCm: [UP_TO, 200] }],
    ['bergbohnenkraut', { ...spacing(30, 30), sow: [[5, 5]] }],
    ['ysop', { ...spacing(30, 30), heightCm: [50, 60] }],
    ['sommerportulak', { sow: [[5]], days: [28, 28] }],
  ]),
  ...from('sachsen-schnittblumen', [
    ['kornblume', { areaCm2: [375, 450], sow: [[3]] }],
    ['zinnie loewenmaul sommeraster sonnenhut strohblume', { areaCm2: [375, 450], plantOut: [[5]] }],
  ]),
  ...from('lwg-2166', [
    ['baerlauch', { harvest: [[4, 5]], heightCm: [40, 40] }],
    ['estragon', { harvest: [[6, 9]], heightCm: [60, 100] }],
    ['pimpinelle', { harvest: [[5, 10]], heightCm: [30, 50] }],
    ['sauerampfer', { harvest: [[4, 7]], heightCm: [UP_TO, 60] }],
  ]),
  ...from('rlp-hausgarten', [
    ['artischocke', { ...spacing(100, 100), indoors: [2, 2], plantOut: [[5, 5]], harvest: [[7, 10]] }],
    ['cardy', { ...spacing(100, 100), sow: [[5, 5]], harvest: [[9]] }],
    ['chicoree', { ...spacing(30, 10), sow: [[5, 5]], harvest: [[10, 11]] }],
    ['gruenspargel', { ...spacing(100, 45), plantOut: [[3, 4]], harvest: [[4, 6]] }],
    ['herbstruebe', { ...spacing(20, 10), sow: [[7, 8]] }],
    [
      'neuseelaender_spinat',
      { ...spacing(100, 100), indoors: [3, 4], plantOut: [[5, 5]], harvest: [[7, 10]] },
    ],
    [
      'ruebstiel',
      {
        ...spacing(25, 25),
        sow: [
          [4, 4],
          [7, 8],
        ],
        harvest: [
          [6, 6],
          [9, 10],
        ],
      },
    ],
  ]),
  ...from('bzl-1559', [
    ['anis', { sow: [[3, 5]] }],
    ['artischocke', { plantOut: [[5, 7]] }],
    [
      'baerlauch',
      {
        plantOut: [
          [3, 5],
          [9, 9],
        ],
      },
    ],
    ['brombeere', { plantOut: [[4, 5]] }],
    ['eichblattsalat lollo_rosso', { sow: [[3, 7]], plantOut: [[3, 8]] }],
    ['erdbeerspinat', { sow: [[3, 6]] }],
    [
      'estragon',
      {
        sow: [[4, 5]],
        plantOut: [
          [3, 4],
          [9, 10],
        ],
      },
    ],
    ['gemueseamarant', { sow: [[5, 7]] }],
    ['gruenspargel', { plantOut: [[3, 4]] }],
    ['haferwurzel', { sow: [[3, 5]] }],
    ['heidelbeere', { plantOut: [[10, 11]] }],
    [
      'himbeere',
      {
        plantOut: [
          [4, 5],
          [7, 11],
        ],
      },
    ],
    ['johannisbeere schwarze_johannisbeere', { plantOut: [[10, 11]], harvest: [[6, 7]] }],
    ['knollenziest', { plantOut: [[3, 4]], harvest: [[10, 1]] }],
    [
      'kuemmel',
      {
        sow: [
          [3, 4],
          [8, 8],
        ],
      },
    ],
    ['meerrettich', { plantOut: [[3, 7]], harvest: [[10]] }],
    ['pimpinelle', { sow: [[3, 8]] }],
    [
      'ruebstiel',
      {
        sow: [
          [4, 4],
          [9, 9],
        ],
      },
    ],
    [
      'sauerampfer',
      {
        sow: [
          [3, 4],
          [8, 8],
        ],
        plantOut: [
          [3, 4],
          [8, 8],
        ],
      },
    ],
    ['schnittsellerie', { indoors: [3, 4], sow: [[5, 5]], plantOut: [[6, 7]] }],
    ['stachelbeere', { plantOut: [[10, 11]], harvest: [[6]] }],
    ['waldmeister', { plantOut: [[8, 10]] }],
    [
      'zuckerwurzel',
      {
        sow: [
          [3, 4],
          [8, 9],
        ],
        harvest: [[11, 3]],
      },
    ],
  ]),
  ...from('nig-gruenduengung', [
    ['lupine perserklee sommerwicke', { sow: [[4, 6]] }],
    ['oelrettich', { sow: [[4, 9]] }],
    ['kichererbse', { sow: [[5, 5]] }],
  ]),
  ...from('dreschflegel', [['sommerwicke', { sow: [[4, 7]] }]]),
  ...from('fibl-strauchbeeren', [
    ['himbeere', { inRowCm: [40, 60] }],
    ['brombeere', { inRowCm: [100, 200] }],
    ['johannisbeere schwarze_johannisbeere stachelbeere', { inRowCm: [100, 130] }],
    ['heidelbeere', { inRowCm: [100, 150] }],
  ]),
  ...from('lwg-3163', [['heidelbeere', { inRowCm: [150, 150], harvest: [[6, 8]] }]]),
  ...from('gartenjournal-kosmee', [
    ['kosmee', { areaCm2: [900, 1600], sow: [[5]], indoors: [3], heightCm: [50, 150] }],
  ]),
];

export const REFERENCE_VALUES: readonly ReferenceValues[] = [
  ...LWG_DATES,
  ...LWG_SUCCESSION,
  ...LWG_LEAFLET,
  ...LWG_HERBS,
  ...LWG_OTHERS,
  ...RLP,
  ...BZL,
  ...SAXONY,
  ...PALM_KALE,
  ...COVER_CROPS,
  ...MEINE_ERNTE,
  ...LATER_ADDITIONS,
];
