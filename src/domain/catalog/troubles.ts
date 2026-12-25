/** Woran man sieht, dass etwas nicht stimmt. Danach sucht, wer die Ursache nicht kennt. */
export type SignId =
  'yellow' | 'holes' | 'coating' | 'spots' | 'limp' | 'insects' | 'fruit' | 'tall' | 'stunted' | 'tunnels';

/** Eine mögliche Ursache und was dann hilft. */
export interface Cause {
  readonly name: string;
  /** Daran erkennt man, dass es diese ist und keine andere. */
  readonly clue: string;
  readonly now: readonly string[];
  readonly prevent: readonly string[];
  readonly caution?: string;
  /** Fachwort, unter dem man im Laden oder im Netz mehr dazu findet. */
  readonly alsoCalled?: string;
  /** Wen es trifft. Fehlt beides, kann es jede Pflanze sein. */
  readonly plants?: readonly string[];
  readonly families?: readonly string[];
  /** Leer: Erfahrungswerte ohne Beleg. */
  readonly sources: readonly string[];
}

export interface Sign {
  readonly id: SignId;
  readonly name: string;
  /** Das Wahrscheinlichste zuerst. */
  readonly causes: readonly Cause[];
}

const OUTDOORS = 'lwg-2301';
const GLASSHOUSE = 'lwg-2302';
const UBA = 'uba-gemuesegarten';
const UBA_APHIDS = 'uba-blattlaeuse';
const LWG_WATER = 'lwg-bewaesserung';
const LWG_HEAT = 'lwg-hitze';
const LWG_POTS = 'lwg-stadtgarten';
const DEFICIENCY = 'rlp-mangel';

const FRUITING = ['tomate', 'cocktailtomate', 'paprika', 'chili', 'aubergine', 'gurke', 'buschbohne'];
const LEAFY_SALADS = [
  'kopfsalat',
  'pfluecksalat',
  'eisbergsalat',
  'romanasalat',
  'eichblattsalat',
  'lollo_rosso',
  'endivie',
  'radicchio',
  'zuckerhut',
];

const MILD_SPRAY =
  'Werden es trotzdem immer mehr, frag im Gartenmarkt nach einem Mittel mit Rapsöl oder Kaliseife, das für Hausgärten zugelassen ist.';

const TOO_WET: Cause = {
  name: 'Zu viel Wasser',
  clue: 'Die Erde fühlt sich auch eine Handbreit tief nass an. In Töpfen steht Wasser im Untersetzer.',
  now: [
    'Gieß erst wieder, wenn die Erde oben trocken ist.',
    'Schütte Wasser aus dem Untersetzer weg und prüf, ob das Loch unten im Topf frei ist.',
  ],
  prevent: ['Fühl vor jedem Gießen mit dem Finger nach, statt nach festen Tagen zu gießen.'],
  sources: [LWG_POTS, LWG_HEAT],
};

const THIRST: Cause = {
  name: 'Durst',
  clue: 'Die Erde ist auch eine Handbreit tief trocken. Oft sind die Ränder der Blätter braun.',
  now: [
    'Gieß langsam und kräftig direkt auf die Erde. Wiederhol das nach einer Stunde, damit es tief einsickert.',
    'Ist ein Topf ganz ausgetrocknet, stell ihn so lange in einen Eimer Wasser, bis keine Blasen mehr aufsteigen.',
  ],
  prevent: ['Gieß lieber selten und viel als jeden Abend ein bisschen.'],
  sources: [LWG_WATER],
};

const SLUGS: Cause = {
  name: 'Schnecken',
  clue: 'Auf Blättern oder Erde glänzen silbrige Spuren. Kleine Pflanzen sind über Nacht ganz weg.',
  now: [
    'Sammle die Schnecken spät am Abend oder früh am Morgen ab, am besten nach warmem Regen. Nimm eine Taschenlampe mit.',
    'Leg ein altes Brett ins Beet. Tagsüber verstecken sich die Schnecken darunter, und du kannst sie dort einsammeln.',
  ],
  prevent: [
    'Gieß morgens und nur an die Pflanzen. Nasse Erde am Abend zieht Schnecken an.',
    'Ein Schneckenzaun aus Blech mit nach außen gebogenem Rand hält zuverlässig. Steck ihn 10 cm tief ein. Keine Pflanze darf darüberhängen.',
    'Schneckenkorn ist das letzte Mittel. Nimm eines mit dem Wirkstoff Eisen-III-Phosphat und halte dich an die Packung.',
  ],
  caution:
    'Manche Sorten Schneckenkorn können Hunde und Katzen vergiften. Streu nichts offen aus, wo sie hinkommen.',
  sources: ['bzl-schnecken', 'nabu-schnecken', OUTDOORS, 'oekotest-schnecken'],
};

const LATE_BLIGHT: Cause = {
  name: 'Ein Pilz, der nasse Blätter braucht',
  clue: 'Auf den Blättern breiten sich braune Flecken aus, dann auf Stängeln und Früchten. Meist beginnt es nach Regen.',
  now: [
    'Schneide befallene Blätter sofort ab. Braune Früchte schmecken nicht mehr, nimm sie mit weg.',
    'Alles Befallene kommt in den Hausmüll oder Biomüll, nicht auf den Kompost.',
  ],
  prevent: [
    'Gieß nur auf die Erde, nie über die Blätter.',
    'Ein Dach über den Tomaten hält den Regen ab. Das hilft am meisten.',
    'Entferne die untersten Blätter und lass Platz zwischen den Pflanzen, damit alles schnell trocknet.',
  ],
  alsoCalled: 'Kraut- und Braunfäule',
  plants: ['tomate', 'cocktailtomate', 'kartoffel'],
  sources: [OUTDOORS, UBA, 'lwg-biogarten'],
};

const FLIES = 'Leg gleich nach dem Säen ein feines Netz über das Beet und dichte den Rand mit Sandsäcken ab.';

/** Was man an kranken Pflanzen sieht. Bewusst in Alltagsworten, die Fachwörter stehen nur in `alsoCalled`. */
export const SIGNS: readonly Sign[] = [
  {
    id: 'yellow',
    name: 'Blätter werden gelb',
    causes: [
      {
        name: 'Alles in Ordnung, sie wird reif',
        clue: 'Im Sommer wird das ganze Grün gelb und kippt um.',
        now: ['Hör auf zu gießen. Bald kannst du ernten, was in der Erde steckt.'],
        prevent: [],
        plants: ['kartoffel', 'zwiebel', 'gemuesezwiebel', 'schalotte', 'knoblauch'],
        sources: [],
      },
      TOO_WET,
      {
        name: 'Hunger',
        clue: 'Zuerst werden die ältesten Blätter ganz unten gleichmäßig hellgelb. Oben wächst sie noch grün weiter.',
        now: ['Gib Gemüsedünger, so viel wie auf der Packung steht, und gieß danach.'],
        prevent: ['Misch jedes Frühjahr reifen Kompost in die Erde.'],
        caution: 'Mehr hilft nicht mehr. Zu viel Dünger schadet der Pflanze und lockt Blattläuse an.',
        sources: [],
      },
      {
        name: 'Es fehlt Magnesium',
        clue: 'Ältere Blätter werden zwischen den Adern gelb und später braun. Die Adern selbst bleiben grün.',
        now: ['Nimm einen Dünger, auf dem Magnesium steht, zum Beispiel Bittersalz.'],
        prevent: ['Pflück reife Früchte bald. Trägt die Pflanze sehr viel auf einmal, reicht es oft nicht.'],
        sources: [DEFICIENCY, GLASSHOUSE],
      },
      {
        name: 'Es fehlt Eisen',
        clue: 'Die jungen Blätter ganz oben sind gelb, nur ihre Adern bleiben grün.',
        now: ['Eisendünger aus dem Gartenmarkt hilft schnell.'],
        prevent: [
          'Das passiert oft in kalkreicher Erde, etwa neben einer frisch verputzten Wand oder auf Bauschutt.',
        ],
        alsoCalled: 'Chlorose',
        sources: [DEFICIENCY],
      },
      {
        name: 'Winzige Spinnentiere',
        clue: 'Die Blätter sind fein gelb gesprenkelt. Auf der Unterseite siehst du ein zartes Gespinst. Das kommt bei Hitze und trockener Luft.',
        now: ['Sprüh die Blätter an heißen Tagen mit Wasser ab, vor allem von unten.', MILD_SPRAY],
        prevent: ['Etwas Schatten in der Mittagshitze hilft, vor allem im Gewächshaus.'],
        alsoCalled: 'Spinnmilben',
        plants: FRUITING,
        sources: [GLASSHOUSE, UBA],
      },
      {
        name: 'Müde Erde',
        clue: 'Die Pflanzen bleiben klein, werden gelb und fallen um.',
        now: ['Diese Pflanzen erholen sich nicht. Zieh sie heraus.'],
        prevent: ['Säe jedes Jahr an einer anderen Stelle oder in einen Topf mit frischer Erde.'],
        plants: ['petersilie', 'dill'],
        sources: [OUTDOORS],
      },
    ],
  },
  {
    id: 'holes',
    name: 'Löcher in den Blättern',
    causes: [
      SLUGS,
      {
        name: 'Raupen',
        clue: 'Von den Blättern bleiben manchmal nur die Rippen übrig. Darauf liegen dunkle Krümel.',
        now: [
          'Schau unter die Blätter und sammle Raupen und kleine Häufchen gelber Eier ab.',
          'Nach ein paar Tagen noch einmal nachsehen, es schlüpfen neue.',
        ],
        prevent: [
          'Ein feines Netz über dem Beet hält die Schmetterlinge fern. Leg es gleich nach dem Pflanzen auf.',
        ],
        families: ['kreuzbluetler'],
        sources: [OUTDOORS, UBA],
      },
      {
        name: 'Winzige springende Käfer',
        clue: 'Die Blätter sind wie mit einer Nadel durchstochen. Berührst du sie, hüpfen dunkle Pünktchen davon.',
        now: ['Halte die Erde feucht und lockere sie oft. Das mögen die Käfer nicht.'],
        prevent: ['Leg gleich nach dem Säen ein sehr feines Netz auf, mit Maschen unter 1 mm.'],
        alsoCalled: 'Erdflöhe',
        families: ['kreuzbluetler'],
        sources: [OUTDOORS, UBA],
      },
    ],
  },
  {
    id: 'coating',
    name: 'Weißer oder grauer Belag',
    causes: [
      {
        name: 'Pilz, der Hitze mag',
        clue: 'Der weiße Belag liegt oben auf dem Blatt und lässt sich mit dem Finger abwischen. Meist kommt er ab Juli.',
        now: [
          'Schneide die befallenen Blätter ab.',
          'Zucchini und Gurken tragen oft trotzdem noch wochenlang weiter. Ernte sie jung.',
        ],
        prevent: [
          'Lass genug Abstand, damit Luft durchkommt.',
          'Achte beim Kauf auf „widerstandsfähig gegen Echten Mehltau“.',
        ],
        alsoCalled: 'Echter Mehltau',
        sources: ['lwg-mehltau', UBA, 'lwg-biogarten'],
      },
      {
        name: 'Pilz, der Nässe mag',
        clue: 'Der Belag ist grau und sitzt unter dem Blatt. Oben siehst du gelbe, eckige Flecken. Er kommt bei kühlem, feuchtem Wetter.',
        now: ['Schneide die befallenen Blätter ab und gieß nur noch auf die Erde.'],
        prevent: ['Halte die Blätter trocken und lass genug Abstand. Im Gewächshaus oft lüften.'],
        alsoCalled: 'Falscher Mehltau',
        sources: [UBA, GLASSHOUSE],
      },
    ],
  },
  {
    id: 'spots',
    name: 'Braune oder rostrote Flecken',
    causes: [
      LATE_BLIGHT,
      {
        ...THIRST,
        clue: 'Nur die Ränder der Blätter sind braun und trocken. Die Erde ist auch eine Handbreit tief trocken.',
      },
      {
        name: 'Sonnenbrand',
        clue: 'Nach dem ersten heißen Tag sind Stellen, die zur Sonne zeigen, hell oder braun und trocken.',
        now: [
          'Die Stellen heilen nicht, neue Blätter wachsen aber gesund nach. Spann an heißen Tagen ein Tuch darüber.',
        ],
        prevent: ['Stell junge Pflanzen vor dem Einpflanzen ein paar Tage draußen in den Schatten.'],
        sources: [LWG_HEAT],
      },
      {
        name: 'Rost',
        clue: 'Auf den Blättern sind längliche, orangerote Flecken, die oft aufreißen.',
        now: ['Schneide die befallenen Blätter gleich ab.'],
        prevent: ['Räum alten Lauch weg, bevor du neuen pflanzt oder der Schnittlauch austreibt.'],
        plants: ['lauch', 'schnittlauch'],
        sources: [OUTDOORS],
      },
      {
        name: 'Fleckenpilz am Sellerie',
        clue: 'Die alten Blätter bekommen braune Flecken und sterben ab. Aus der Mitte kommt frisches Grün nach.',
        now: ['Entferne die befallenen Blätter. Gieß selten, dafür kräftig und nur auf die Erde.'],
        prevent: ['Pflanz ihn mit mehr Abstand.'],
        alsoCalled: 'Septoria',
        plants: ['sellerie', 'stangensellerie', 'schnittsellerie'],
        sources: [OUTDOORS],
      },
    ],
  },
  {
    id: 'limp',
    name: 'Blätter hängen schlaff herunter',
    causes: [
      THIRST,
      {
        name: 'Nur die Mittagshitze',
        clue: 'Mittags hängen die Blätter, am Abend stehen sie wieder. Die Erde ist noch feucht.',
        now: ['Du musst nichts tun. So schützt sich die Pflanze. Gieß nicht zusätzlich.'],
        prevent: ['Stell Töpfe an heißen Tagen in den Schatten, vor allem dunkle.'],
        sources: [LWG_HEAT],
      },
      TOO_WET,
      {
        name: 'Raupen in der Erde',
        clue: 'Einzelne junge Pflanzen welken plötzlich, obwohl die Erde feucht ist. Ihre Wurzeln sind abgefressen.',
        now: ['Grab rund um die Pflanze vorsichtig auf und sammle die dicken, grauen Raupen heraus.'],
        prevent: ['Schau im August und September öfter nach, dann kommt es am häufigsten vor.'],
        alsoCalled: 'Erdraupen',
        sources: [OUTDOORS],
      },
      {
        name: 'Maden an den Wurzeln',
        clue: 'Die Pflanze welkt. Unten am Stängel, dicht über den Wurzeln, siehst du Fraßgänge.',
        now: ['Zieh die Pflanze heraus, sie ist nicht zu retten.'],
        prevent: [FLIES],
        alsoCalled: 'Kohlfliege',
        families: ['kreuzbluetler'],
        sources: [OUTDOORS],
      },
    ],
  },
  {
    id: 'insects',
    name: 'Kleine Tiere oder klebrige Blätter',
    causes: [
      {
        name: 'Blattläuse',
        clue: 'An den jungen Spitzen sitzen viele kleine grüne, schwarze oder graue Tiere dicht beisammen. Die Blätter kleben.',
        now: [
          'Ein paar Läuse schaden nicht. Marienkäfer und andere Helfer fressen sie, wenn du ihnen etwas Zeit lässt.',
          'Sind es viele, streif sie mit den Fingern ab oder schneide die Spitze weg.',
          MILD_SPRAY,
        ],
        prevent: [
          'Dünge nicht zu viel. Weiche, schnell gewachsene Triebe mögen Läuse besonders.',
          'Lass Blumen wie Phacelia, Kamille und Kornblume stehen. Sie locken die Helfer an.',
        ],
        sources: [UBA_APHIDS, OUTDOORS],
      },
      {
        name: 'Kleine weiße Fliegen',
        clue: 'Berührst du die Pflanze, steigt eine weiße Wolke auf. Die Tiere sitzen unter den Blättern.',
        now: ['Häng im Gewächshaus gelbe Klebetafeln auf. Draußen wird es meist nicht schlimm.', MILD_SPRAY],
        prevent: ['Ein feines Netz hält sie vom Kohl fern.'],
        alsoCalled: 'Weiße Fliege',
        plants: FRUITING,
        families: ['kreuzbluetler'],
        sources: [GLASSHOUSE, UBA, 'lwg-biogarten'],
      },
    ],
  },
  {
    id: 'fruit',
    name: 'Früchte haben dunkle Stellen',
    causes: [
      {
        name: 'Ungleichmäßig gegossen',
        clue: 'Unten an der Frucht, gegenüber vom Stiel, ist ein dunkler, harter und trockener Fleck. Die Blätter sind gesund.',
        now: [
          'Pflück die betroffenen Früchte ab. Die nächsten werden wieder gut, wenn du ab jetzt gleichmäßig gießt.',
        ],
        prevent: [
          'Die Erde soll nie ganz austrocknen und nie im Wasser stehen.',
          'Dünge nicht zu viel. Kleine Tomaten haben das Problem seltener.',
        ],
        alsoCalled: 'Blütenendfäule',
        plants: ['tomate', 'cocktailtomate', 'paprika', 'chili', 'zucchini', 'patisson'],
        sources: ['lksh-bluetenendfaeule', DEFICIENCY, LWG_HEAT],
      },
      LATE_BLIGHT,
      {
        name: 'Zu viele Früchte auf einmal',
        clue: 'Ganz kleine Früchte werden gelb und vertrocknen, größere wachsen krumm.',
        now: [
          'Ernte die großen Früchte bald, dann hat die Pflanze Kraft für die kleinen.',
          'Gieß und dünge regelmäßig.',
        ],
        prevent: ['Pflück lieber oft und jung.'],
        plants: ['gurke'],
        sources: [GLASSHOUSE],
      },
      {
        name: 'Sonnenbrand',
        clue: 'Die Früchte sind auf der Sonnenseite hell und weich, als wären sie gekocht.',
        now: ['Pflück sie ab und häng an heißen Tagen ein helles Tuch über den Strauch.'],
        prevent: ['Schneide im Sommer nicht zu viele Blätter weg, sie geben Schatten.'],
        plants: ['himbeere', 'brombeere', 'johannisbeere', 'schwarze_johannisbeere', 'stachelbeere'],
        sources: [LWG_HEAT],
      },
    ],
  },
  {
    id: 'tall',
    name: 'Wächst in die Höhe und blüht',
    causes: [
      {
        name: 'Sie will Samen bilden',
        clue: 'Aus der Mitte schiebt sich ein langer Stängel. Das passiert, wenn es zu trocken oder zu heiß ist oder die Pflanze zu lange steht.',
        now: [
          'Ernte sofort, was noch gut schmeckt. Danach werden die Blätter bitter.',
          'Mach den Platz frei für das Nächste.',
        ],
        prevent: [
          'Halte die Erde feucht, vor allem, wenn sich der Kopf bildet.',
          'Ernte früh, statt auf die größte Pflanze zu warten.',
        ],
        alsoCalled: 'Schossen',
        plants: [
          ...LEAFY_SALADS,
          'spinat',
          'radieschen',
          'rettich',
          'rucola',
          'fenchel',
          'blumenkohl',
          'chinakohl',
        ],
        sources: [LWG_WATER, 'lwg-biogarten'],
      },
    ],
  },
  {
    id: 'stunted',
    name: 'Wächst einfach nicht',
    causes: [
      {
        name: 'Ihr ist kalt',
        clue: 'Die Pflanze steht seit Wochen gleich da, sieht aber gesund aus. Die Nächte sind noch kühl.',
        now: ['Warte ab. Sobald es wärmer wird, holt sie auf. Ein dünnes Vlies darüber hilft.'],
        prevent: ['Pflanz Wärmeliebendes erst ab Mitte Mai.'],
        sources: [],
      },
      {
        name: 'Zu eng oder zu dunkel',
        clue: 'Die Pflanzen stehen dicht an dicht, sind lang und dünn oder bekommen kaum Sonne.',
        now: ['Zieh die schwächsten heraus, damit die übrigen Platz haben.'],
        prevent: ['Halte die Abstände ein. Gemüse braucht etwa einen halben Tag Sonne.'],
        sources: [],
      },
      {
        name: 'Krankheit im Boden',
        clue: 'Ziehst du eine Pflanze heraus, hat sie dicke Knubbel an den Wurzeln, die innen nicht hohl sind.',
        now: [
          'Zieh alle befallenen Pflanzen samt Wurzeln heraus. Sie kommen in den Hausmüll, nicht auf den Kompost.',
          'Mach Schaufel und Schuhe sauber, damit du nichts in andere Beete trägst.',
        ],
        prevent: ['Pflanz an dieser Stelle mindestens fünf Jahre lang nichts aus der Kohlfamilie.'],
        alsoCalled: 'Kohlhernie',
        families: ['kreuzbluetler'],
        sources: [OUTDOORS, UBA],
      },
    ],
  },
  {
    id: 'tunnels',
    name: 'Gänge in Wurzel, Knolle oder Stange',
    causes: [
      {
        name: 'Maden der Möhrenfliege',
        clue: 'Außen und innen siehst du braune Fraßgänge.',
        now: ['Ernte bald. Schneide die Stellen weg, der Rest ist essbar.'],
        prevent: [FLIES, 'Säe sehr früh oder erst spät, dann verpasst die Fliege die jungen Pflanzen.'],
        plants: ['moehre', 'sellerie', 'pastinake', 'wurzelpetersilie'],
        sources: [OUTDOORS, UBA],
      },
      {
        name: 'Maden der Rettichfliege',
        clue: 'Radieschen oder Rettich haben innen Gänge.',
        now: ['Ernte bald. Schneide die Stellen weg, der Rest ist essbar.'],
        prevent: [FLIES],
        plants: ['radieschen', 'rettich', 'mairuebe', 'herbstruebe', 'steckruebe', 'teltower_ruebchen'],
        sources: [OUTDOORS],
      },
      {
        name: 'Kleine gelbgrüne Raupen',
        clue: 'Die innersten Blätter haben Löcher, Gänge führen in die Stange hinein.',
        now: ['Sammle die Raupen heraus.'],
        prevent: ['Leg ein feines Netz über das Beet.'],
        alsoCalled: 'Lauchmotte',
        plants: ['lauch', 'winterheckenzwiebel', 'fruehlingszwiebel', 'schnittlauch'],
        sources: [OUTDOORS],
      },
    ],
  },
];
