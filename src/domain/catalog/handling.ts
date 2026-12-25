/** Wie tief der Wurzelballen einer Jungpflanze in die Erde kommt. */
export type PlantingDepth = 'level' | 'deep' | 'high' | 'trench';

/** Womit die Pflanze im Beet anfängt. */
export type Start =
  | {
      readonly kind: 'seed';
      /** Saattiefe von bis. Beginnt sie bei 0, brauchen die Samen Licht. */
      readonly depthCm: readonly [min: number, max: number];
      readonly method: 'rows' | 'single' | 'scatter';
    }
  | { readonly kind: 'seedling'; readonly depth: PlantingDepth }
  /** Knollen, Zwiebeln und Wurzelstücke, die ohne Vorziehen in die Erde kommen. */
  | { readonly kind: 'piece'; readonly one: string; readonly many: string; readonly step: string };

/** Woran sich eine Pflanze festhält. */
export interface Support {
  readonly need: string;
  readonly step: string;
  /** Wie es auf der Einkaufsliste heißt. */
  readonly item: string;
  readonly isPerPlant?: boolean;
}

/** Handgriffe für Leute, die noch nie gegärtnert haben. */
export interface Handling {
  readonly start: Start;
  /** Was außer Pflanze, Schaufel und Gießkanne nötig ist, mit dem Handgriff dazu. */
  readonly support?: Support;
  /** Eigenheit beim Säen oder Pflanzen. */
  readonly startHint?: string;
  /** Was in den Wochen danach wichtig ist. */
  readonly later?: string;
  /** Woran man die Reife erkennt und wie man erntet. Bei Blumen: was zur Blüte zu tun ist. */
  readonly ready: readonly string[];
  /** Ersetzt beim Abräumen den üblichen Handgriff. */
  readonly clear?: string;
  /** Wovor man sich hüten sollte. */
  readonly caution?: string;
  /** Quellen für Tiefe, Reife und Vorsicht. Leer: Erfahrungswerte. */
  readonly sources: readonly string[];
}

const GJ_SOWING = 'gartenjournal-kalender';
const GJ_HARVEST = 'gartenjournal-ernte';
const GJ_PLANTING = 'gartenjournal-pflanztiefe';
const BIO_AUSTRIA = 'bio-austria';
const RLP = 'rlp-hausgarten';
const BZL = 'bzl-1559';
const HERBS = 'sachsen-kraeuter';
const RARE = 'sachsen-gemuese';
const LETTUCE = 'sachsen-salate';
const TOXINS = 'vz-schadstoffe';
const RAW_BEAN_WARNING = 'bfr-bohnen';
const BITTER_WARNING = 'lgl-zucchini';
const NIG = 'nig-gruenduengung';
const BERRIES = 'fibl-strauchbeeren';

const rows = (min: number, max: number): Start => ({ kind: 'seed', depthCm: [min, max], method: 'rows' });
const single = (min: number, max: number): Start => ({ kind: 'seed', depthCm: [min, max], method: 'single' });
const scatter = (min: number, max: number): Start => ({
  kind: 'seed',
  depthCm: [min, max],
  method: 'scatter',
});
const seedling = (depth: PlantingDepth): Start => ({ kind: 'seedling', depth });
const piece = (one: string, many: string, step: string): Start => ({ kind: 'piece', one, many, step });

const STAKE: Support = {
  item: 'Stäbe, etwa 1,5 m lang',
  isPerPlant: true,
  need: 'einen Stab je Pflanze, etwa 1,5 m lang',
  step: 'Steck den Stab zuerst in die Erde. So verletzt du später keine Wurzeln. Binde die Pflanze locker an, wenn sie wächst.',
};
const SHORT_STAKE: Support = {
  item: 'Stäbe, etwa 80 cm lang',
  isPerPlant: true,
  need: 'einen Stab je Pflanze, etwa 80 cm lang',
  step: 'Steck den Stab zuerst in die Erde und binde die Pflanze locker an, wenn sie wächst.',
};
const BEAN_POLE: Support = {
  item: 'Stangen, gut 2 m hoch',
  need: 'Stangen, gut 2 m hoch',
  step: 'Stell zuerst die Stangen auf und steck sie tief genug, dass sie im Wind stehen bleiben.',
};
const LOW_FENCE: Support = {
  item: 'Maschendraht oder verzweigte Äste, knapp 1 m hoch',
  need: 'ein Stück Maschendraht oder ein paar verzweigte Äste, knapp 1 m hoch',
  step: 'Stell zuerst den Draht oder die Äste auf. Daran klettern die Pflanzen hoch.',
};

const RAW_BEANS =
  'Iss die Bohnen nie roh, sie sind roh giftig. Koch sie mindestens zehn Minuten in sprudelndem Wasser. Dämpfen reicht nicht.';
const BITTER_FRUIT =
  'Schmeckt eine Frucht bitter, spuck sie aus und iss sie nicht. Bittere Früchte können giftig sein.';
const GREEN_TOMATOES =
  'Iss keine unreifen grünen Tomaten, sie enthalten Giftstoffe. Lass sie erst nachreifen.';
const PULL_TOMATOES =
  'Pflück alles ab, was noch hängt. Grüne Tomaten reifen auf der Fensterbank nach. Zieh dann die Pflanzen samt Wurzeln heraus.';
const PULL_CABBAGE =
  'Zieh die Strünke samt Wurzeln heraus. Sind die Wurzeln knollig verdickt, ist das eine Krankheit: Dann gehören sie in den Restmüll, nicht auf den Kompost.';
const CUT_LEGUMES =
  'Schneide die Pflanzen knapp über dem Boden ab und lass die Wurzeln in der Erde. Sie düngen das, was danach kommt.';
const KEEP_PICKING = 'Pflück alle paar Tage. Dann wachsen ständig neue nach.';

const BERRY_BUSH: Handling = {
  start: seedling('level'),
  startHint: 'Grab das Loch doppelt so breit wie den Wurzelballen und gieß nach dem Pflanzen kräftig.',
  later: 'Im ersten Jahr ist Wasser das Wichtigste. Gieß durchdringend, wenn es länger nicht regnet.',
  ready: [
    'Reif sind die Beeren, wenn sie ganz ausgefärbt sind und süß schmecken. Probier einfach eine.',
    'Pflück sie an einem trockenen Tag und iss sie bald.',
  ],
  sources: [BERRIES],
};

const TOMATO: Handling = {
  start: seedling('deep'),
  support: STAKE,
  ready: [
    'Reif sind Tomaten, wenn sie ganz ausgefärbt sind und auf Druck leicht nachgeben.',
    'Dreh sie vorsichtig ab oder schneide sie mit der Schere ab.',
    KEEP_PICKING,
  ],
  clear: PULL_TOMATOES,
  caution: GREEN_TOMATOES,
  sources: [GJ_PLANTING, GJ_HARVEST, BZL, TOXINS],
};

const PEPPER: Handling = {
  start: seedling('deep'),
  support: SHORT_STAKE,
  ready: [
    'Reif sind die Früchte, wenn sie ganz rot, gelb oder orange sind, je nach Sorte. Grüne kannst du auch essen, sie schmecken herber.',
    'Schneide sie mit Schere oder Messer ab. Beim Reißen brechen leicht Äste ab.',
    KEEP_PICKING,
  ],
  sources: [GJ_PLANTING, GJ_HARVEST],
};

const PUMPKIN: Handling = {
  start: seedling('level'),
  ready: [
    'Reif ist der Kürbis, wenn der Stiel hart und braun ist und dein Fingernagel die Schale nicht mehr einritzt.',
    'Schneide ihn mit einem Stück Stiel ab. Ohne Stiel fault er schnell.',
    'Hol alle Kürbisse ins Haus, bevor es das erste Mal friert.',
  ],
  caution: BITTER_FRUIT,
  sources: ['gartenjournal-kuerbis', BITTER_WARNING],
};

const CABBAGE_HEAD: Handling = {
  start: seedling('deep'),
  ready: [
    'Drück auf den Kopf. Fühlt er sich fest an, ist er fertig.',
    'Schneide ihn mit einem großen Messer unten am Strunk ab.',
    'Warte nicht zu lange, sonst platzt er auf.',
  ],
  clear: PULL_CABBAGE,
  sources: [],
};

const WINTER_CABBAGE: Handling = {
  start: seedling('deep'),
  ready: [
    'Am besten schmeckt er, wenn es schon einmal gefroren hat. Er bleibt so lange einfach stehen.',
    'Pflück die Blätter von unten nach oben und lass die Spitze stehen. Dann wächst er weiter.',
  ],
  clear: PULL_CABBAGE,
  sources: [BZL, RLP],
};

const HEAD_LETTUCE: Handling = {
  start: seedling('high'),
  ready: [
    'Fertig ist der Salat, wenn sich ein schöner Kopf gebildet hat.',
    'Schneide ihn knapp über dem Boden ab, am besten morgens. Dann ist er am knackigsten.',
    'Ernte ihn, bevor er in die Höhe wächst. Dann wird er bitter.',
  ],
  sources: [GJ_PLANTING, LETTUCE, BZL],
};

const AUTUMN_LETTUCE: Handling = {
  start: seedling('high'),
  ready: [
    'Fertig ist er, wenn der Kopf dicht und gut gefüllt ist.',
    'Schneide ihn knapp über dem Boden ab.',
    'Hol ihn herein, bevor es stark friert. Leichter Frost schadet nicht.',
  ],
  sources: [RLP],
};

const CUT_LEAVES: Handling = {
  start: rows(1, 2),
  ready: [
    'Du kannst ernten, sobald die Blätter 10 bis 15 cm lang sind.',
    'Schneide sie mit der Schere etwa 2 cm über dem Boden ab. Dann wachsen sie noch einmal nach.',
  ],
  sources: [RARE, LETTUCE, GJ_SOWING],
};

const BUSH_BEAN: Handling = {
  start: single(3, 4),
  ready: [
    'Pflück die Bohnen, solange sie zart sind. Sie sollen glatt durchbrechen, und innen sind noch keine dicken Kerne zu fühlen.',
    'Halte mit einer Hand die Pflanze fest, damit du sie nicht ausreißt.',
    KEEP_PICKING,
  ],
  clear: CUT_LEGUMES,
  caution: RAW_BEANS,
  sources: [GJ_SOWING, RAW_BEAN_WARNING],
};

const POLE_BEAN: Handling = { ...BUSH_BEAN, support: BEAN_POLE };

const PEA: Handling = {
  start: single(4, 5),
  support: LOW_FENCE,
  ready: [
    'Pflück die Erbsen, wenn du die runden Kerne in der Hülse gut fühlst und die Hülse noch kräftig grün ist.',
    KEEP_PICKING,
    'Iss sie bald, dann sind sie am süßesten.',
  ],
  clear: CUT_LEGUMES,
  sources: [GJ_SOWING, GJ_HARVEST],
};

const ONION_READY = [
  'Fertig sind sie, wenn das Laub gelb wird und von selbst umknickt.',
  'Zieh sie an einem trockenen Tag heraus und lass sie luftig und trocken liegen, bis die Schale raschelt.',
];

const SOFT_HERB_READY = [
  'Schneide ab, was du gerade brauchst, sobald die Pflanze etwa handhoch ist.',
  'Lass immer ein paar Blätter stehen. Dann treibt sie wieder aus.',
  'Vor der Blüte ist der Geschmack am stärksten.',
];

const SHRUB_HERB: Handling = {
  start: seedling('level'),
  startHint: 'Der Boden darf eher trocken sein. Dünger braucht die Pflanze nicht.',
  ready: [
    'Schneide junge, weiche Triebspitzen ab, wann immer du sie brauchst.',
    'Schneide nicht bis ins harte, braune Holz. Dort treibt die Pflanze oft nicht wieder aus.',
  ],
  sources: [HERBS],
};

const LEAFY_PERENNIAL: Handling = {
  start: seedling('level'),
  ready: SOFT_HERB_READY,
  sources: [HERBS],
};

const greenManure = (start: Start, sources: readonly string[]): Handling => ({
  start,
  ready: [
    'Diese Pflanzen sind nicht zum Essen da. Sie schützen und verbessern den Boden.',
    'Schneide sie ab, wenn die ersten Blüten welken, und auf jeden Fall, bevor sich Samen bilden. Sonst sät sie sich überall aus.',
    'Lass das Abgeschnittene einfach auf dem Beet liegen.',
  ],
  clear:
    'Schneide die Pflanzen knapp über dem Boden ab, lass die Wurzeln in der Erde und die Reste als Schutzdecke liegen.',
  sources,
});

const FLOWER_READY = [
  'Du musst nichts tun. Bienen und andere Insekten freuen sich.',
  'Zupfst du Verblühtes ab, kommen länger neue Blüten nach.',
];

const YOUNG_FLOWER: Handling = { start: seedling('level'), ready: FLOWER_READY, sources: [] };

const LOOSE_LETTUCE: Handling = {
  start: seedling('high'),
  ready: [
    'Pflück von außen nach innen immer nur so viele Blätter, wie du brauchst. Dann wächst innen Neues nach.',
    'Oder schneide den ganzen Salat knapp über dem Boden ab.',
  ],
  sources: [LETTUCE],
};

const ROOT_TURNIP: Handling = {
  start: rows(1, 2),
  ready: [
    'Fertig sind die Rüben, wenn sie oben aus der Erde schauen und so dick sind, wie du sie magst.',
    'Zieh sie heraus und dreh die Blätter ab.',
  ],
  sources: [RLP, RARE],
};

const TIPS_LIKE_SPINACH = [
  'Schneide junge Blätter und weiche Triebspitzen ab, so oft du magst. Danach treibt die Pflanze neu aus.',
  'Bereite sie zu wie Spinat.',
];

const DRY_SEEDS = [
  'Schneide die Pflanzen ab, wenn die Samen braun werden, und häng sie kopfüber über ein Tuch.',
  'Sind sie ganz trocken, fallen die Samen heraus. Bewahre sie in einem Glas auf.',
];

/** Handgriffe zu jeder Pflanze im Katalog, in derselben Reihenfolge nach Familien. */
export const HANDLING: Readonly<Record<string, Handling>> = {
  tomate: TOMATO,
  cocktailtomate: TOMATO,
  paprika: PEPPER,
  chili: {
    ...PEPPER,
    caution: 'Wasch dir nach dem Schneiden die Hände und fass dir nicht in die Augen. Das brennt stark.',
  },
  kartoffel: {
    start: piece(
      'Saatkartoffel',
      'Saatkartoffeln',
      'Leg jede Kartoffel etwa 10 cm tief, mit den kleinen Trieben nach oben, und deck sie mit Erde zu.',
    ),
    later:
      'Sind die Pflanzen etwa 15 cm hoch, zieh ringsum Erde an die Stängel heran. So bleiben die Knollen im Dunkeln und werden nicht grün.',
    ready: [
      'Warte, bis das Laub ganz welk ist, und danach noch zwei bis drei Wochen. Dann ist die Schale fest.',
      'Stich mit der Grabgabel seitlich neben der Pflanze ein und heb die Knollen heraus.',
      'Bewahre sie dunkel, kühl und trocken auf.',
    ],
    clear: 'Grab noch einmal alles durch. Vergessene Knollen treiben im nächsten Jahr wieder aus.',
    caution: 'Iss nur die Knollen, nie die grünen Beeren. Schneide grüne Stellen und Keime großzügig weg.',
    sources: ['toom-kartoffeln', BZL, TOXINS],
  },
  aubergine: {
    start: seedling('level'),
    support: SHORT_STAKE,
    ready: [
      'Reif ist die Aubergine, wenn die Schale glänzt und auf Druck leicht nachgibt. Wird sie matt, ist sie überreif.',
      'Schneide sie mit der Schere ab, der Stiel ist zäh.',
    ],
    caution: 'Iss Auberginen nicht roh.',
    sources: [],
  },
  andenbeere: {
    start: seedling('level'),
    support: STAKE,
    ready: [
      'Reif ist die Beere, wenn die Hülle braun und trocken wie Papier ist und die Frucht darin kräftig orange.',
      'Oft fallen reife Früchte von selbst ab. Dann sammelst du sie einfach auf.',
    ],
    caution:
      'Iss nur ganz orange Früchte. Unreife grüne sind leicht giftig und reifen nach dem Pflücken nicht nach.',
    sources: ['oekotest-physalis'],
  },
  zucchini: {
    start: seedling('level'),
    ready: [
      'Schneide die Zucchini ab, wenn sie 15 bis 20 cm lang sind. Größere schmecken fad.',
      'Schau alle zwei bis drei Tage nach. Sie wachsen sehr schnell.',
    ],
    caution: BITTER_FRUIT,
    sources: [RLP, GJ_HARVEST, BITTER_WARNING],
  },
  gurke: {
    start: seedling('level'),
    support: {
      item: 'Gitter oder Schnüre zum Hochklettern',
      need: 'ein Gitter oder Schnüre zum Hochklettern',
      step: 'Stell zuerst das Gitter auf. Dann liegen die Gurken nicht auf der Erde.',
    },
    ready: [
      'Schneide Salatgurken ab, wenn sie 20 bis 30 cm lang, glatt und grün sind. Werden sie gelb, sind sie überreif.',
      KEEP_PICKING,
    ],
    caution: BITTER_FRUIT,
    sources: [GJ_HARVEST],
  },
  kuerbis: PUMPKIN,
  hokkaido: PUMPKIN,
  butternut: {
    ...PUMPKIN,
    ready: ['Reif ist er, wenn die Schale rundum beige und nicht mehr grün gestreift ist.', ...PUMPKIN.ready],
  },
  melone: {
    start: seedling('level'),
    ready: [
      'Reif ist die Melone, wenn sie am Stiel süß duftet und dort feine Risse bekommt.',
      'Leg unter jede Frucht ein Brettchen. Auf nasser Erde fault sie leicht.',
    ],
    caution: BITTER_FRUIT,
    sources: [],
  },
  weisskohl: CABBAGE_HEAD,
  rotkohl: CABBAGE_HEAD,
  spitzkohl: CABBAGE_HEAD,
  wirsing: CABBAGE_HEAD,
  brokkoli: {
    start: seedling('deep'),
    ready: [
      'Schneide den Kopf ab, solange die Knospen fest geschlossen und grün sind. Siehst du gelbe Blüten, ist es zu spät.',
      'Lass die Pflanze danach stehen. An den Seiten wachsen kleinere Köpfe nach.',
    ],
    clear: PULL_CABBAGE,
    sources: [RLP],
  },
  blumenkohl: {
    start: seedling('deep'),
    later:
      'Knick später ein paar Blätter über den Kopf, sobald er zu sehen ist. Ohne Sonne bleibt er schön weiß.',
    ready: [
      'Schneide den Kopf ab, solange er weiß, fest und geschlossen ist.',
      'Nimm ein paar Blätter mit, sie schützen ihn.',
    ],
    clear: PULL_CABBAGE,
    sources: [GJ_HARVEST, BZL],
  },
  gruenkohl: WINTER_CABBAGE,
  palmkohl: {
    ...WINTER_CABBAGE,
    ready: [
      'Pflück die Blätter von unten nach oben, wenn sie etwa so lang wie deine Hand sind.',
      'Lass die Spitze stehen. Dann wächst er wie eine kleine Palme weiter.',
    ],
    sources: ['rlp-palmkohl'],
  },
  rosenkohl: {
    start: seedling('deep'),
    ready: [
      'Am besten schmeckt er, wenn es schon einmal gefroren hat.',
      'Brich die Röschen von unten nach oben ab, wenn sie fest sind und etwa so groß wie eine Walnuss.',
    ],
    clear: PULL_CABBAGE,
    sources: [GJ_HARVEST],
  },
  kohlrabi: {
    start: seedling('level'),
    ready: [
      'Ernte die Knollen, bevor sie größer als ein Tennisball sind. Danach werden sie holzig.',
      'Schneide sie unter der Knolle ab. Die jungen Blätter kannst du mitessen.',
    ],
    clear: PULL_CABBAGE,
    sources: [GJ_PLANTING, GJ_HARVEST],
  },
  chinakohl: {
    start: seedling('level'),
    ready: [
      'Drück auf den Kopf. Fühlt er sich fest an, schneide ihn knapp über dem Boden ab.',
      'Ein paar Grad Frost verträgt er. Hol ihn herein, bevor es kälter wird.',
    ],
    clear: PULL_CABBAGE,
    sources: [RLP],
  },
  pak_choi: {
    start: rows(1, 2),
    ready: [
      'Kleine Pflanzen kannst du schon ernten, große, wenn die Stiele dick und hell sind.',
      'Schneide die ganze Pflanze knapp über dem Boden ab.',
    ],
    sources: [GJ_SOWING, RARE],
  },
  radieschen: {
    start: rows(1, 1.5),
    ready: [
      'Schieb etwas Erde weg. Ist die Knolle so groß wie eine Kirsche, zieh sie am Laub heraus.',
      'Lass sie nicht zu lange stehen, sonst werden sie innen pelzig.',
    ],
    sources: ['sachsen-fruehsaat'],
  },
  rucola: CUT_LEAVES,
  asiasalat: CUT_LEAVES,
  gelbsenf: greenManure(scatter(1, 2), [BIO_AUSTRIA]),
  rettich: {
    start: rows(1, 2),
    ready: [
      'Schieb oben etwas Erde weg und schau, wie dick die Wurzel ist. Sommerrettich ist mit 3 bis 5 cm fertig.',
      'Lockere die Erde und zieh ihn am Laub heraus.',
    ],
    sources: [GJ_SOWING],
  },
  mairuebe: {
    start: rows(1, 2),
    ready: [
      'Zart sind die Rüben, wenn sie etwa so groß wie ein Tennisball sind.',
      'Zieh sie am Laub heraus. Die jungen Blätter kannst du wie Spinat essen.',
    ],
    sources: [],
  },
  steckruebe: {
    start: rows(1, 2),
    ready: [
      'Zieh die Rüben heraus, wenn sie etwa so groß wie zwei Fäuste sind.',
      'Leichten Frost vertragen sie. Hol sie herein, bevor der Boden friert.',
    ],
    sources: [],
  },
  gartenkresse: {
    start: scatter(0, 0),
    ready: [
      'Schneide die Kresse mit der Schere ab, wenn sie fingerlang ist.',
      'Säe dann einfach neu, sie wächst nicht nach.',
    ],
    sources: [GJ_SOWING],
  },
  moehre: {
    start: rows(1, 2),
    later:
      'Hab Geduld: Möhren brauchen oft drei Wochen, bis sich etwas Grünes zeigt. Halte die Erde so lange feucht.',
    ready: [
      'Schieb oben etwas Erde weg. Ist die Möhre fingerdick, kannst du sie essen, dickere geben mehr her.',
      'Lockere die Erde daneben mit der Grabgabel und zieh sie am Laub heraus.',
    ],
    sources: ['sachsen-fruehsaat', GJ_SOWING],
  },
  sellerie: {
    start: seedling('high'),
    later: 'Sellerie hat viel Durst. Gieß ihn im Sommer regelmäßig.',
    ready: [
      'Lass die Knollen so lange wie möglich stehen, sie wachsen im Herbst am meisten.',
      'Hol sie heraus, bevor es friert, und schneide Wurzeln und Laub ab.',
    ],
    sources: [GJ_PLANTING, BZL],
  },
  stangensellerie: {
    start: seedling('high'),
    later: 'Er hat viel Durst. Lass die Erde nie ganz austrocknen.',
    ready: [
      'Brich einzelne Stangen von außen ab, wenn sie kräftig sind, oder schneide die ganze Pflanze über dem Boden ab.',
      'Hol alles herein, bevor es friert.',
    ],
    sources: [GJ_PLANTING, RARE],
  },
  fenchel: {
    start: seedling('high'),
    ready: [
      'Schneide die Knolle ab, wenn sie etwa so groß wie deine Faust ist.',
      'Warte nicht zu lange. Wächst er in die Höhe, wird er zäh.',
    ],
    sources: [GJ_PLANTING],
  },
  petersilie: {
    start: rows(0.5, 1),
    later: 'Hab Geduld: Petersilie braucht drei bis vier Wochen, bis sich etwas Grünes zeigt.',
    ready: [
      'Schneide die äußeren Stiele ab, sobald die Pflanze etwa handhoch ist.',
      'Lass die Blätter in der Mitte stehen. Von dort wächst sie nach.',
    ],
    caution: 'Blüht die Petersilie im zweiten Jahr, iss sie nicht mehr.',
    sources: [GJ_SOWING],
  },
  dill: { start: rows(0, 1), ready: SOFT_HERB_READY, sources: [GJ_SOWING, HERBS] },
  koriander: { start: rows(1, 2), ready: SOFT_HERB_READY, sources: [GJ_SOWING, HERBS] },
  kerbel: { start: rows(0, 1), ready: SOFT_HERB_READY, sources: ['samenhaus-kraeuter', HERBS] },
  pastinake: {
    start: rows(1, 2),
    later: 'Hab Geduld: Pastinaken brauchen etwa drei Wochen, bis sich etwas Grünes zeigt.',
    ready: [
      'Lockere die Erde tief mit der Grabgabel und zieh die Wurzeln heraus.',
      'Du musst nicht alle auf einmal holen. Sie bleiben den Winter über in der Erde frisch.',
    ],
    sources: [GJ_SOWING, BZL],
  },
  wurzelpetersilie: {
    start: rows(0.5, 1),
    later: 'Hab Geduld: Es dauert drei bis vier Wochen, bis sich etwas Grünes zeigt.',
    ready: [
      'Lockere die Erde tief mit der Grabgabel und zieh die Wurzeln am Laub heraus.',
      'Etwas Frost vertragen sie. Hol sie herein, bevor der Boden friert.',
    ],
    sources: [BZL],
  },
  liebstoeckel: {
    ...LEAFY_PERENNIAL,
    startHint: 'Gib der Pflanze einen festen Platz. Sie wird über einen Meter hoch.',
  },
  kopfsalat: HEAD_LETTUCE,
  eisbergsalat: HEAD_LETTUCE,
  romanasalat: HEAD_LETTUCE,
  endivie: AUTUMN_LETTUCE,
  zuckerhut: AUTUMN_LETTUCE,
  radicchio: { ...AUTUMN_LETTUCE, start: rows(0.5, 1) },
  pfluecksalat: {
    start: rows(0.5, 1),
    ready: [
      'Pflück oder schneide die großen Blätter von außen ab.',
      'Lass die kleinen in der Mitte stehen. Daraus wächst die nächste Ernte.',
    ],
    sources: [GJ_SOWING, LETTUCE],
  },
  tagetes: { start: seedling('level'), ready: FLOWER_READY, sources: [] },
  ringelblume: { start: rows(1, 2), ready: FLOWER_READY, sources: [BIO_AUSTRIA] },
  schwarzwurzel: {
    start: rows(2, 3),
    ready: [
      'Heb neben der Reihe einen tiefen Graben aus und nimm die Wurzeln vorsichtig heraus. Sie brechen leicht.',
      'Du musst nicht alle auf einmal holen. Sie bleiben im Winter in der Erde frisch.',
      'Zieh beim Schälen Handschuhe an, der Saft klebt und färbt.',
    ],
    sources: [GJ_SOWING, RLP],
  },
  sonnenblume: {
    start: single(3, 4),
    later: 'Schnecken lieben die jungen Pflanzen. Schau in den ersten Wochen abends nach.',
    ready: [
      'Du musst nichts tun. Bienen und andere Insekten freuen sich.',
      'Lass die verblühten Köpfe bis in den Winter stehen. Die Kerne sind Futter für Vögel.',
    ],
    sources: [BIO_AUSTRIA],
  },
  topinambur: {
    start: piece('Knolle', 'Knollen', 'Leg jede Knolle etwa 10 cm tief und deck sie mit Erde zu.'),
    ready: [
      'Warte, bis das Laub welk ist. Dann stich mit der Grabgabel ein und heb die Knollen heraus.',
      'Hol immer nur, was du brauchst. In der Erde halten sie sich den ganzen Winter, im Kühlschrank nur wenige Tage.',
    ],
    clear: 'Grab gründlich alle Knollen aus. Aus jeder vergessenen wächst eine neue Pflanze.',
    sources: [GJ_SOWING],
  },
  kamille: {
    start: scatter(0, 0),
    ready: [
      'Pflück die Blüten an einem trockenen Tag, wenn die weißen Blättchen waagerecht stehen.',
      'Trockne sie luftig und im Schatten. Dann hast du Tee für den Winter.',
    ],
    sources: [],
  },
  buschbohne: BUSH_BEAN,
  stangenbohne: POLE_BEAN,
  feuerbohne: { ...POLE_BEAN, start: single(4, 5) },
  dicke_bohne: {
    start: single(4, 5),
    ready: [
      'Pflück die Hülsen, wenn du die Kerne darin deutlich fühlst und sie noch hellgrün und weich sind.',
      'Zum Essen holst du die Kerne aus der Hülse.',
    ],
    clear: CUT_LEGUMES,
    caution: RAW_BEANS,
    sources: [GJ_SOWING, RAW_BEAN_WARNING],
  },
  erbse: PEA,
  zuckererbse: {
    ...PEA,
    ready: [
      'Pflück die Hülsen, solange sie flach und zart sind und die Kerne darin kaum zu sehen. Du isst sie im Ganzen.',
      KEEP_PICKING,
    ],
    sources: [RLP, RARE],
  },
  inkarnatklee: greenManure(scatter(1, 2), [BIO_AUSTRIA]),
  zwiebel: {
    start: piece(
      'Steckzwiebel',
      'Steckzwiebeln',
      'Drück jede Zwiebel mit der Spitze nach oben in die Erde, bis die Spitze gerade noch herausschaut.',
    ),
    ready: ONION_READY,
    sources: [GJ_HARVEST],
  },
  schalotte: {
    start: piece(
      'Steckschalotte',
      'Steckschalotten',
      'Drück jede Schalotte mit der Spitze nach oben in die Erde, bis die Spitze gerade noch herausschaut.',
    ),
    ready: ['Aus jeder gesteckten Schalotte ist ein ganzes Büschel geworden.', ...ONION_READY],
    sources: [GJ_HARVEST],
  },
  knoblauch: {
    start: piece(
      'Knoblauchzehe',
      'Knoblauchzehen',
      'Brich die Knolle in Zehen und lass die Haut dran. Steck jede Zehe mit der Spitze nach oben etwa 5 cm tief in die Erde.',
    ),
    ready: [
      'Fertig ist er, wenn die Blätter gelb werden und umknicken. Gieß ab dann nicht mehr.',
      'Lockere die Erde, zieh die Knollen heraus und häng sie zum Trocknen luftig auf.',
    ],
    sources: ['gartenjournal-knoblauch'],
  },
  lauch: {
    start: seedling('trench'),
    ready: [
      'Du kannst ernten, sobald die Stangen etwa so dick wie dein Daumen sind. Dickere geben mehr her.',
      'Lockere die Erde mit der Grabgabel und zieh die Stange heraus.',
      'Du musst nicht alle auf einmal holen. Wintersorten bleiben bei Frost stehen.',
    ],
    sources: ['lfl-lauch', BZL],
  },
  schnittlauch: {
    start: rows(0, 1),
    ready: [
      'Schneide die Halme etwa 2 cm über dem Boden ab, sobald sie handlang sind.',
      'Er wächst nach. Du kannst ihn vom Frühjahr bis in den Herbst immer wieder schneiden.',
    ],
    sources: [GJ_SOWING, HERBS],
  },
  fruehlingszwiebel: {
    start: rows(1, 2),
    ready: [
      'Zieh die Zwiebeln heraus, sobald sie etwa so dick wie ein Bleistift sind.',
      'Du isst das Weiße und das Grüne.',
    ],
    sources: [GJ_SOWING, 'sachsen-fruehsaat'],
  },
  winterheckenzwiebel: {
    start: seedling('level'),
    ready: [
      'Schneide das Grün ab wie bei Schnittlauch, sobald es handlang ist.',
      'Die Pflanze bleibt stehen und wächst jedes Jahr wieder.',
    ],
    sources: [RLP, HERBS],
  },
  basilikum: {
    start: seedling('level'),
    ready: [
      'Schneide ganze Triebspitzen über einem Blattpaar ab, statt einzelne Blätter zu zupfen. Dann wird die Pflanze buschig.',
      'Schneide Blüten früh ab, sonst lässt der Geschmack nach.',
    ],
    sources: [HERBS],
  },
  majoran: { start: seedling('level'), ready: SOFT_HERB_READY, sources: [HERBS] },
  bohnenkraut: { start: rows(0, 0), ready: SOFT_HERB_READY, sources: [GJ_SOWING, HERBS] },
  thymian: SHRUB_HERB,
  salbei: SHRUB_HERB,
  rosmarin: SHRUB_HERB,
  oregano: SHRUB_HERB,
  minze: {
    ...LEAFY_PERENNIAL,
    startHint:
      'Setz die Minze samt einem großen Topf ohne Boden in die Erde. Sonst breitet sie sich im ganzen Beet aus.',
  },
  zitronenmelisse: LEAFY_PERENNIAL,
  lavendel: {
    ...SHRUB_HERB,
    ready: [
      'Schneide Blütenstiele für einen Strauß ab, wenn die ersten Blüten offen sind, oder lass sie den Bienen.',
      'Schneide nach der Blüte etwa ein Drittel ab, aber nicht bis ins harte Holz.',
    ],
    sources: [],
  },
  feldsalat: {
    start: rows(1, 2),
    ready: [
      'Schneide die ganzen Büschel knapp über der Erde ab, sobald sie handtellergroß sind.',
      'Frost macht ihm nichts. Fass ihn nur nicht an, solange er gefroren ist.',
    ],
    sources: [GJ_SOWING, LETTUCE],
  },
  spinat: {
    start: rows(1, 2),
    ready: [
      'Pflück die äußeren Blätter, wenn sie etwa so lang wie dein Finger sind, oder schneide alles über dem Boden ab.',
      'Ernte ihn, bevor er in die Höhe wächst und blüht, am besten nachmittags.',
    ],
    sources: [GJ_SOWING, GJ_HARVEST],
  },
  mangold: {
    start: rows(2, 3),
    ready: [
      'Brich die äußeren Blätter unten ab, wenn sie etwa so lang wie deine Hand sind.',
      'Lass die Mitte stehen. Dann erntest du bis in den Herbst.',
    ],
    sources: [GJ_SOWING, RLP],
  },
  rote_bete: {
    start: rows(2, 3),
    ready: [
      'Zieh die Knollen heraus, wenn sie etwa so groß wie ein Tennisball sind. Kleine sind besonders zart.',
      'Dreh das Laub ab, statt es zu schneiden. Sonst verlieren sie beim Kochen den roten Saft.',
    ],
    sources: [GJ_SOWING],
  },
  mais: {
    start: seedling('level'),
    startHint:
      'Setz ihn in einen Block statt in eine lange Reihe. Der Wind bestäubt ihn, und nur dann werden die Kolben voll.',
    ready: [
      'Reif ist der Mais, wenn die Fäden an der Spitze braun und trocken sind.',
      'Drück mit dem Fingernagel in ein Korn. Kommt milchiger Saft, passt es.',
      'Brich den Kolben nach unten ab und iss ihn möglichst am selben Tag.',
    ],
    sources: [RLP, RARE],
  },
  gartenmelde: {
    start: rows(1, 2),
    ready: [
      'Pflück junge Blätter und Triebspitzen und koch sie wie Spinat.',
      'Schneide die Blüten ab, sonst sät sie sich überall aus.',
    ],
    sources: [],
  },
  kapuzinerkresse: {
    start: single(2, 3),
    ready: [
      'Du kannst Blüten und junge Blätter pflücken und in den Salat geben. Sie schmecken scharf.',
      'Sitzen Blattläuse daran, lass sie dort. Dann bleiben sie vom Gemüse weg.',
    ],
    sources: [],
  },
  borretsch: {
    start: single(1, 2),
    ready: [
      ...FLOWER_READY,
      'Willst du nächstes Jahr keinen Borretsch, schneide ihn ab, bevor die Samen ausfallen.',
    ],
    sources: [],
  },
  phacelia: greenManure(scatter(1, 2), [BIO_AUSTRIA]),
  buchweizen: greenManure(scatter(1, 1), [BIO_AUSTRIA]),
  erdbeere: {
    start: seedling('level'),
    startHint:
      'Die Mitte, aus der die neuen Blätter kommen, muss über der Erde bleiben. Liegt sie zu tief, fault die Pflanze.',
    ready: [
      'Pflück nur ganz rote Beeren, denn Erdbeeren reifen nicht nach.',
      'Knips sie mit dem Stiel ab, am besten morgens, wenn sie trocken sind.',
      'Leg vorher etwas Stroh unter die Früchte. Dann bleiben sie sauber und faulen nicht.',
    ],
    sources: ['lwg-3182', BZL],
  },
  suesskartoffel: {
    start: seedling('level'),
    ready: [
      'Warte bis zum Herbst, wenn das Laub gelb wird, aber hol sie vor dem ersten Frost heraus.',
      'Stich weit neben der Pflanze ein und heb die Knollen vorsichtig heraus. Die Schale ist empfindlich.',
    ],
    sources: [],
  },
  rhabarber: {
    start: piece(
      'Rhabarberpflanze',
      'Rhabarberpflanzen',
      'Setz das Wurzelstück so tief, dass die Knospen gerade eben mit Erde bedeckt sind.',
    ),
    later: 'Er bleibt über zehn Jahre stehen. Im ersten Jahr erntest du noch nichts, damit er kräftig wird.',
    ready: [
      'Fass die Stange unten an, dreh sie und zieh sie heraus. Nicht abschneiden.',
      'Lass immer mindestens die Hälfte der Stangen stehen.',
      'Hör am 24. Juni auf. Danach braucht die Pflanze ihre Kraft für das nächste Jahr.',
    ],
    caution: 'Iss nur die Stangen. Die Blätter sind giftig.',
    sources: ['lwg-2176', 'oekotest-rhabarber'],
  },
  winterportulak: {
    start: rows(0, 1),
    ready: [
      'Schneide die Blätter mit den Stielen etwa 2 cm über dem Boden ab, sobald sie handhoch sind.',
      'Er wächst nach, sogar im Winter.',
    ],
    sources: [RARE],
  },

  patisson: {
    start: seedling('level'),
    ready: [
      'Ernte sie jung, wenn sie etwa so groß wie deine Handfläche sind. Dann isst du sie mit Schale.',
      KEEP_PICKING,
    ],
    caution: BITTER_FRUIT,
    sources: [RARE, BITTER_WARNING],
  },
  wassermelone: {
    start: seedling('level'),
    ready: [
      'Reif ist sie, wenn der kleine Trieb direkt am Stiel vertrocknet ist und der Fleck, auf dem sie liegt, gelb wird.',
      'Klopf daran: Eine reife Melone klingt dumpf.',
    ],
    sources: [],
  },
  adzukibohne: {
    ...BUSH_BEAN,
    start: single(3, 4),
    ready: [
      'Lass die Bohnen hängen, bis die Hülsen braun und trocken sind.',
      'Hol die Bohnen heraus und lass sie noch ein paar Tage trocknen.',
    ],
    sources: [RARE, RAW_BEAN_WARNING],
  },
  limabohne: {
    ...BUSH_BEAN,
    start: seedling('level'),
    ready: ['Pflück die Hülsen jung, solange die Kerne darin noch weich sind.', KEEP_PICKING],
    caution:
      'Roh sind diese Bohnen giftig, besonders die bunten. Koch sie gründlich in viel Wasser und schütte das Kochwasser weg.',
    sources: [RARE, RAW_BEAN_WARNING],
  },
  spargelbohne: {
    ...POLE_BEAN,
    start: seedling('level'),
    ready: ['Pflück die Bohnen, wenn sie etwa bleistiftdick und noch biegsam sind.', KEEP_PICKING],
    sources: [RARE, RAW_BEAN_WARNING],
  },
  kichererbse: {
    ...BUSH_BEAN,
    start: single(4, 5),
    ready: [
      'Warte, bis die Hülsen braun und trocken sind. In jeder stecken nur ein oder zwei Erbsen.',
      'Schneide die ganze Pflanze ab und lass sie an einem trockenen Ort nachtrocknen.',
    ],
    caution: 'Iss Kichererbsen nie roh. Weiche getrocknete über Nacht ein und koch sie dann weich.',
    sources: [],
  },
  perserklee: greenManure(scatter(1, 2), [NIG]),
  lupine: {
    ...greenManure(scatter(2, 3), [NIG, 'bfr-lupinen']),
    caution: 'Iss die Samen nicht. Viele Lupinen enthalten bittere Giftstoffe.',
  },
  sommerwicke: greenManure(scatter(2, 3), [NIG]),

  zuckerwurzel: {
    start: rows(1, 2),
    startHint:
      'Leg die Samen vorher über Nacht in Wasser. Trotzdem kann es vier Wochen dauern, bis etwas zu sehen ist.',
    ready: [
      'Grab die Wurzeln ab dem Spätherbst aus, immer wenn der Boden nicht gefroren ist.',
      'In der Mitte sitzt oft eine holzige Ader. Zieh sie nach dem Kochen heraus.',
    ],
    sources: [RARE, BZL],
  },
  kuemmel: { start: rows(1, 2), ready: DRY_SEEDS, sources: [HERBS] },
  anis: { start: rows(1, 2), ready: DRY_SEEDS, sources: [] },
  gewuerzfenchel: {
    start: rows(1, 2),
    ready: ['Schneide frische Blätter ab, wann immer du sie brauchst.', ...DRY_SEEDS],
    sources: [HERBS],
  },
  schnittsellerie: { start: seedling('high'), ready: SOFT_HERB_READY, sources: [BZL] },

  eichblattsalat: LOOSE_LETTUCE,
  lollo_rosso: LOOSE_LETTUCE,
  chicoree: {
    start: rows(1, 2),
    ready: [
      'Grab die Wurzeln im Oktober oder November aus und lass sie drei Tage liegen. Schneide die Blätter 3 cm über der Wurzel ab.',
      'Stell die Wurzeln in einem Eimer mit feuchtem Sand in einen dunklen, kühlen Raum. Nach einigen Wochen wachsen daraus die hellen Sprossen.',
      'Halte es wirklich dunkel. Im Licht werden die Sprossen grün und bitter.',
    ],
    sources: [RLP],
  },
  haferwurzel: {
    start: rows(1, 2),
    later: 'Gieß bei Trockenheit. Sonst wächst sie in die Höhe, und die Wurzeln werden holzig.',
    ready: [
      'Warte mit der Ernte bis in den Spätherbst, dann sind die Wurzeln dicker.',
      'Grab tief und vorsichtig, sie brechen leicht. Was du nicht brauchst, darf im Winter im Boden bleiben.',
    ],
    sources: [RARE],
  },
  artischocke: {
    start: seedling('level'),
    ready: [
      'Schneide die dicken Knospen ab, solange sie noch fest geschlossen sind.',
      'Lässt du eine stehen, öffnet sie sich zu einer großen lila Blüte.',
    ],
    clear:
      'Schneide sie ab und deck sie dick mit Laub oder Reisig zu. Mit Glück treibt sie im Frühling wieder aus.',
    sources: [RLP, RARE],
  },
  cardy: {
    start: single(2, 3),
    later:
      'Binde die Blätter ab Ende August zusammen und wickle Pappe darum. Ohne Licht werden die Stiele hell und zart.',
    ready: [
      'Schneide die Pflanze nach einigen Wochen knapp über dem Boden ab.',
      'Gegessen werden nur die dicken Blattstiele, gekocht.',
    ],
    sources: [RLP],
  },
  estragon: LEAFY_PERENNIAL,
  kornblume: { start: rows(1, 2), ready: FLOWER_READY, sources: [] },
  zinnie: YOUNG_FLOWER,
  kosmee: { start: rows(0, 1), ready: FLOWER_READY, sources: ['gartenjournal-kosmee'] },
  sommeraster: YOUNG_FLOWER,
  sonnenhut: YOUNG_FLOWER,
  strohblume: YOUNG_FLOWER,
  dahlie: {
    start: piece(
      'Knolle',
      'Knollen',
      'Leg jede Knolle etwa 5 cm tief, mit dem alten Stängel nach oben, und deck sie mit Erde zu.',
    ),
    support: SHORT_STAKE,
    ready: FLOWER_READY,
    clear:
      'Schneide die Stängel nach dem ersten Frost auf eine Handbreit ab. Grab die Knollen aus und bewahre sie trocken und kühl auf, aber ohne Frost.',
    sources: [],
  },

  ruebstiel: { ...CUT_LEAVES, sources: [RLP] },
  herbstruebe: ROOT_TURNIP,
  teltower_ruebchen: ROOT_TURNIP,
  loeffelkraut: { ...CUT_LEAVES, start: rows(0.5, 1), sources: [RARE] },
  oelrettich: greenManure(scatter(1, 2), [NIG]),
  meerrettich: {
    start: piece(
      'Wurzelstück',
      'Wurzelstücke',
      'Leg jedes Wurzelstück schräg in die Erde, das dickere Ende oben und etwa 5 cm unter der Oberfläche.',
    ),
    ready: [
      'Grab ab Oktober eine dicke Wurzel aus. Dünne Seitenwurzeln steckst du wieder in die Erde.',
      'Aus jedem Rest wächst eine neue Pflanze. Das ist praktisch, aber auch der Grund, warum er sich ausbreitet.',
    ],
    sources: [BZL],
  },

  baerlauch: {
    start: piece(
      'Zwiebel',
      'Zwiebeln',
      'Steck jede Zwiebel etwa 5 cm tief, mit der Spitze nach oben, und deck sie mit Erde zu.',
    ),
    ready: [
      'Schneide im Frühling einzelne Blätter ab, von jeder Pflanze höchstens zwei.',
      'Sobald er blüht, schmecken die Blätter kaum noch.',
    ],
    caution:
      'Bärlauch sieht giftigen Maiglöckchen und Herbstzeitlosen sehr ähnlich. Zerreib jedes Blatt: Nur Bärlauch riecht nach Knoblauch. Bist du unsicher, iss es nicht.',
    sources: [RARE, 'bfr-baerlauch'],
  },
  gemuesezwiebel: { start: seedling('level'), ready: ONION_READY, sources: [RARE] },

  bergbohnenkraut: { ...SHRUB_HERB, start: rows(0, 0.5) },
  ysop: { ...SHRUB_HERB, start: rows(0, 1) },
  knollenziest: {
    start: piece('Knolle', 'Knollen', 'Leg jede Knolle etwa 5 cm tief und deck sie mit Erde zu.'),
    ready: [
      'Grab die Knollen aus, wenn das Laub im Herbst welk ist, und zwar immer nur so viele, wie du gleich isst.',
      'Bürste sie unter Wasser ab. Schälen musst du sie nicht.',
    ],
    sources: [BZL],
  },

  erdbeerspinat: { start: rows(0, 1), ready: TIPS_LIKE_SPINACH, sources: [] },
  gemueseamarant: { start: rows(0, 1), ready: TIPS_LIKE_SPINACH, sources: [] },
  sauerampfer: {
    ...LEAFY_PERENNIAL,
    start: rows(1, 2),
    caution: 'Iss ihn nur in kleinen Mengen, er enthält viel Oxalsäure.',
  },
  pimpinelle: { ...LEAFY_PERENNIAL, start: rows(1, 2), sources: [] },
  neuseelaender_spinat: { start: seedling('level'), ready: TIPS_LIKE_SPINACH, sources: [RARE, RLP] },
  eiskraut: {
    start: rows(0, 0),
    ready: [
      'Pflück einzelne Blätter und junge Triebspitzen. Sie schmecken roh im Salat am besten.',
      KEEP_PICKING,
    ],
    sources: [RARE],
  },
  sommerportulak: {
    start: rows(0, 0),
    ready: [
      'Schneide die Triebe etwa 3 cm über dem Boden ab. Dann wachsen sie noch einmal nach.',
      'Ernte vor der Blüte, danach wird er bitter.',
    ],
    sources: [RARE, HERBS],
  },
  malabarspinat: {
    start: seedling('level'),
    support: BEAN_POLE,
    ready: ['Schneide junge Triebe ab, etwa so lang wie deine Hand.', 'Bereite sie zu wie Spinat.'],
    sources: [RARE],
  },
  gruenspargel: {
    start: piece(
      'Spargelpflanze (nur Wurzeln)',
      'Spargelpflanzen (nur Wurzeln)',
      'Zieh einen gut 20 cm tiefen Graben. Breite die Wurzeln darin aus und deck sie erst nur handbreit mit Erde zu.',
    ),
    later: 'Füll den Graben im Laufe des Sommers nach und nach auf.',
    ready: [
      'Ernte erst ab dem dritten Jahr, sonst wird die Pflanze zu schwach.',
      'Schneide die Stangen knapp über dem Boden ab, wenn sie etwa 20 cm lang und die Spitzen noch geschlossen sind.',
      'Hör Mitte Juni auf und lass das grüne Kraut bis zum Herbst stehen. Es sammelt Kraft für das nächste Jahr.',
    ],
    sources: [RLP],
  },
  waldmeister: {
    ...LEAFY_PERENNIAL,
    ready: [
      'Schneide ein paar Stängel, bevor er blüht, und lass sie einen Tag welken. Erst dann duftet er.',
      'Lass immer genug stehen. Dann breitet er sich langsam aus.',
    ],
    caution:
      'Nimm nur wenige Stängel. In großen Mengen kann sein Duftstoff Kopfweh machen und der Leber schaden.',
  },
  loewenmaul: YOUNG_FLOWER,

  himbeere: {
    ...BERRY_BUSH,
    support: {
      item: 'Pfosten und Draht zum Anbinden',
      need: 'zwei Pfosten und Draht dazwischen, etwa 1,5 m hoch',
      step: 'Stell zuerst die Pfosten auf und spann den Draht. Binde die langen Triebe später daran fest.',
    },
    ready: ['Reif sind Himbeeren, wenn sie sich ganz leicht vom Zapfen ziehen lassen.', KEEP_PICKING],
  },
  brombeere: {
    ...BERRY_BUSH,
    support: {
      item: 'Pfosten und Draht zum Anbinden',
      need: 'zwei Pfosten und Draht dazwischen, etwa 1,8 m hoch',
      step: 'Stell zuerst die Pfosten auf und spann den Draht. Binde die langen Triebe später wie einen Fächer daran fest.',
    },
    ready: [
      'Reif sind sie erst, wenn sie ganz schwarz sind und fast von selbst abfallen. Vorher schmecken sie sauer.',
      KEEP_PICKING,
    ],
  },
  johannisbeere: BERRY_BUSH,
  schwarze_johannisbeere: BERRY_BUSH,
  stachelbeere: {
    ...BERRY_BUSH,
    ready: [
      'Zum Kochen pflückst du sie noch fest und grün. Zum Naschen wartest du, bis sie weich und süß sind.',
      'Zieh dir Handschuhe an, die Äste haben Stacheln.',
    ],
  },
  heidelbeere: {
    ...BERRY_BUSH,
    startHint:
      'Normale Gartenerde ist nichts für sie. Grab ein Loch, etwa 80 cm breit und 60 cm tief, und füll es mit Rhododendronerde aus dem Sack.',
    later: 'Gieß am besten mit Regenwasser und leg gehäckselte Nadelbaumzweige um die Pflanze.',
    ready: ['Warte nach dem Blauwerden noch ein paar Tage, dann sind sie süß.', KEEP_PICKING],
    sources: ['lwg-3163'],
  },
};

export function handlingOf(plantId: string): Handling {
  const handling = HANDLING[plantId];
  if (!handling) throw new Error(`Keine Anleitung für: ${plantId}`);
  return handling;
}
