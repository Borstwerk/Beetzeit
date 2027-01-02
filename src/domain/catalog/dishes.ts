/** Eine Zutat aus dem Garten. Jede der genannten Pflanzen passt. */
export interface Ingredient {
  readonly name: string;
  readonly cropIds: readonly string[];
}

/** Ein einfaches Gericht, wie man es in vielen Küchen kennt. Die Mengen sind Erfahrungswerte. */
export interface Dish {
  readonly name: string;
  /** Ohne die erste Zutat ist es nicht dieses Gericht, alle anderen dürfen fehlen. */
  readonly fromGarden: readonly [Ingredient, ...Ingredient[]];
  /** Was im Garten nicht wächst. Salz und Pfeffer hat jeder. */
  readonly pantry: readonly string[];
  readonly steps: readonly string[];
}

const ingredient = (name: string, cropIds: string): Ingredient => ({ name, cropIds: cropIds.split(' ') });

const TOMATOES = ingredient('Tomaten', 'tomate cocktailtomate');
const ONIONS = ingredient(
  'Zwiebeln',
  'zwiebel gemuesezwiebel schalotte fruehlingszwiebel winterheckenzwiebel',
);
const GARLIC = ingredient('Knoblauch', 'knoblauch');
const POTATOES = ingredient('Kartoffeln', 'kartoffel');
const CARROTS = ingredient('Möhren', 'moehre');
const PARSLEY = ingredient('Petersilie', 'petersilie');
const BASIL = ingredient('Basilikum', 'basilikum');
const SAVORY = ingredient('Bohnenkraut', 'bohnenkraut bergbohnenkraut');
const GREEN_BEANS = ingredient('grüne Bohnen', 'buschbohne stangenbohne feuerbohne spargelbohne');
const SALAD = ingredient(
  'Salat',
  'kopfsalat pfluecksalat eisbergsalat romanasalat eichblattsalat lollo_rosso endivie radicchio zuckerhut chicoree feldsalat rucola asiasalat winterportulak sommerportulak loeffelkraut eiskraut',
);
const LEAFY_GREENS = ingredient(
  'Spinat oder Mangold',
  'spinat mangold neuseelaender_spinat malabarspinat gartenmelde gemueseamarant erdbeerspinat ruebstiel pak_choi',
);
const FRESH_HERBS = ingredient(
  'frische Kräuter',
  'schnittlauch petersilie dill kerbel estragon basilikum pimpinelle baerlauch gartenkresse koriander schnittsellerie sauerampfer winterheckenzwiebel fruehlingszwiebel',
);
const COOKING_HERBS = ingredient(
  'Kräuter zum Mitkochen',
  'thymian rosmarin salbei oregano majoran bohnenkraut bergbohnenkraut ysop liebstoeckel',
);
const SOFT_FRUIT = ingredient(
  'Beeren',
  'erdbeere himbeere brombeere johannisbeere schwarze_johannisbeere stachelbeere heidelbeere',
);

const KEEPS_IN_FREEZER = 'Was übrig bleibt, lässt sich gut einfrieren.';

const QUICK_MEALS: readonly Dish[] = [
  {
    name: 'Tomatensalat',
    fromGarden: [TOMATOES, ONIONS, BASIL],
    pantry: ['Öl', 'Essig'],
    steps: [
      'Schneide die Tomaten in Scheiben und die Zwiebel in feine Ringe.',
      'Gib Öl, wenig Essig, Salz und Pfeffer darüber.',
      'Zupf das Basilikum erst kurz vor dem Essen darauf.',
    ],
  },
  {
    name: 'Grüner Salat mit allem, was da ist',
    fromGarden: [
      SALAD,
      ingredient('Radieschen', 'radieschen rettich'),
      ingredient('Gurke', 'gurke'),
      TOMATOES,
      FRESH_HERBS,
    ],
    pantry: ['Öl', 'Essig', 'Senf'],
    steps: [
      'Wasch die Blätter, schleudere sie trocken und zupf sie klein.',
      'Verrühr drei Löffel Öl, einen Löffel Essig, etwas Senf und Salz.',
      'Misch alles erst kurz vor dem Essen, sonst fällt der Salat zusammen.',
    ],
  },
  {
    name: 'Gurkensalat',
    fromGarden: [ingredient('Gurke', 'gurke'), ingredient('Dill', 'dill'), ONIONS],
    pantry: ['Joghurt oder saure Sahne', 'Essig', 'eine Prise Zucker'],
    steps: [
      'Koste ein Stück. Ist es bitter, nimm eine andere Gurke.',
      'Hobel die Gurke fein, salze sie und lass sie zehn Minuten stehen. Dann gieß das Wasser ab.',
      'Rühr Joghurt, wenig Essig, Zucker und Dill darunter.',
    ],
  },
  {
    name: 'Radieschenbrot',
    fromGarden: [
      ingredient('Radieschen', 'radieschen rettich'),
      ingredient('Schnittlauch oder Kresse', 'schnittlauch gartenkresse'),
    ],
    pantry: ['Brot', 'Butter'],
    steps: [
      'Streich Butter auf das Brot und leg es dicht mit dünnen Scheiben voll.',
      'Etwas Salz und die Kräuter darüber, fertig.',
    ],
  },
  {
    name: 'Kräuterquark',
    fromGarden: [FRESH_HERBS, GARLIC],
    pantry: ['250 g Quark', 'ein Schluck Milch', 'Brot oder Kartoffeln'],
    steps: [
      'Hack die Kräuter fein.',
      'Rühr sie mit Milch, Salz und Pfeffer unter den Quark.',
      'Lass ihn kurz stehen, dann schmeckt er stärker.',
    ],
  },
  {
    name: 'Kräuterbutter',
    fromGarden: [{ name: 'Kräuter', cropIds: [...FRESH_HERBS.cropIds, ...COOKING_HERBS.cropIds] }, GARLIC],
    pantry: ['ein Stück weiche Butter'],
    steps: [
      'Hack die Kräuter fein und drück sie mit etwas Salz unter die weiche Butter.',
      'Roll sie in Backpapier und stell sie kalt.',
      KEEPS_IN_FREEZER,
    ],
  },
  {
    name: 'Rührei mit Grün',
    fromGarden: [
      ingredient(
        'Frühlingszwiebeln oder Kräuter',
        'fruehlingszwiebel winterheckenzwiebel schnittlauch petersilie kerbel baerlauch spinat',
      ),
      TOMATOES,
    ],
    pantry: ['Eier', 'Butter'],
    steps: [
      'Schneide das Grün klein und dünste es kurz in Butter.',
      'Gieß die verquirlten Eier darüber und schieb sie langsam zusammen, bis sie fest sind.',
    ],
  },
  {
    name: 'Nudeln mit Kräutern und Butter',
    fromGarden: [ingredient('Salbei, Thymian oder Rosmarin', 'salbei thymian rosmarin'), GARLIC],
    pantry: ['Nudeln', 'Butter', 'geriebener Käse'],
    steps: [
      'Koch die Nudeln.',
      'Lass die Blätter in reichlich Butter knusprig werden, aber nicht dunkel.',
      'Misch alles und streu Käse darüber.',
    ],
  },
  {
    name: 'Nudeln mit Knoblauch',
    fromGarden: [GARLIC, PARSLEY, ingredient('Chili', 'chili')],
    pantry: ['Nudeln', 'Öl', 'geriebener Käse'],
    steps: [
      'Koch die Nudeln und heb eine Tasse vom Kochwasser auf.',
      'Dünste dünne Scheiben Knoblauch bei kleiner Hitze in Öl, bis sie duften.',
      'Misch Nudeln, Kochwasser und Petersilie darunter.',
    ],
  },
];

const PAN_AND_OVEN: readonly Dish[] = [
  {
    name: 'Zucchinipuffer',
    fromGarden: [ingredient('Zucchini', 'zucchini patisson'), ONIONS],
    pantry: ['2 Eier', '4 Esslöffel Mehl', 'Öl'],
    steps: [
      'Koste ein Stück. Ist es bitter, wirf die Frucht weg.',
      'Reib 500 g grob, salze sie und drück nach zehn Minuten das Wasser heraus.',
      'Misch Eier, Mehl und die geriebene Zwiebel darunter.',
      'Brate flache Häufchen in heißem Öl, bis beide Seiten braun sind.',
    ],
  },
  {
    name: 'Zucchinikuchen',
    fromGarden: [ingredient('Zucchini', 'zucchini patisson')],
    pantry: ['250 g Mehl', '200 g Zucker', '3 Eier', '150 ml Öl', '1 Päckchen Backpulver', 'Zimt'],
    steps: [
      'Koste ein Stück. Ist es bitter, wirf die Frucht weg.',
      'Rühr Eier, Zucker und Öl schaumig. Dann kommen Mehl, Backpulver und Zimt dazu.',
      'Heb 300 g fein geriebene Zucchini darunter und füll alles in eine gefettete Form.',
      'Back ihn bei 180 Grad etwa 50 Minuten. Bleibt an einem Holzstäbchen nichts kleben, ist er fertig.',
    ],
  },
  {
    name: 'Buntes Ofengemüse',
    fromGarden: [
      ingredient(
        'Gemüse für den Ofen',
        'zucchini patisson paprika aubergine tomate cocktailtomate kuerbis hokkaido butternut moehre pastinake wurzelpetersilie rote_bete fenchel suesskartoffel blumenkohl brokkoli rosenkohl topinambur kartoffel',
      ),
      COOKING_HERBS,
      ONIONS,
      GARLIC,
    ],
    pantry: ['Öl'],
    steps: [
      'Schneide alles in Stücke. Was hart ist, kleiner, was weich ist, größer.',
      'Misch es auf dem Blech mit Öl, Salz und den Kräutern.',
      'Back es bei 200 Grad etwa 35 Minuten, bis alles weich und braun an den Rändern ist.',
    ],
  },
  {
    name: 'Gefüllte Paprika',
    fromGarden: [ingredient('Paprika', 'paprika'), TOMATOES, ONIONS],
    pantry: ['gekochter Reis', 'geriebener Käse'],
    steps: [
      'Halbiere die Paprika und hol die Kerne heraus.',
      'Füll sie mit Reis, Zwiebeln, Tomatenstücken und Käse.',
      'Back sie mit etwas Wasser in der Form bei 180 Grad etwa 40 Minuten.',
    ],
  },
  {
    name: 'Ofenkartoffeln mit Kräuterquark',
    fromGarden: [ingredient('Kartoffeln', 'kartoffel suesskartoffel'), FRESH_HERBS, COOKING_HERBS],
    pantry: ['Öl', 'Quark'],
    steps: [
      'Halbiere die Kartoffeln, misch sie mit Öl, Salz und Kräutern.',
      'Back sie bei 200 Grad etwa 40 Minuten, bis sie innen weich sind.',
      'Dazu passt Quark mit gehackten Kräutern.',
    ],
  },
  {
    name: 'Auflauf mit Käse',
    fromGarden: [
      ingredient(
        'Gemüse für den Auflauf',
        'brokkoli blumenkohl rosenkohl lauch fenchel schwarzwurzel haferwurzel zuckerwurzel cardy mangold kohlrabi',
      ),
      POTATOES,
    ],
    pantry: ['1 Becher Sahne', 'geriebener Käse'],
    steps: [
      'Koch das Gemüse in Stücken vor, bis es fast weich ist.',
      'Leg es in eine Form, gieß gewürzte Sahne darüber und streu Käse darauf.',
      'Back es bei 200 Grad etwa 25 Minuten, bis der Käse braun wird.',
    ],
  },
  {
    name: 'Kohlpfanne mit Nudeln',
    fromGarden: [
      ingredient('Kohl', 'weisskohl spitzkohl wirsing rotkohl chinakohl pak_choi asiasalat palmkohl'),
      ONIONS,
      CARROTS,
    ],
    pantry: ['Nudeln', 'Öl'],
    steps: [
      'Schneide Kohl, Zwiebel und Möhre in feine Streifen.',
      'Brate alles in Öl an, gib einen Schluck Wasser dazu und lass es zugedeckt weich werden.',
      'Misch gekochte Nudeln darunter und brate sie kurz mit.',
    ],
  },
  {
    name: 'Blattgemüse mit Kartoffeln und Ei',
    fromGarden: [LEAFY_GREENS, POTATOES, ONIONS],
    pantry: ['Eier', 'Butter'],
    steps: [
      'Setz die Kartoffeln auf.',
      'Dünste die Zwiebel in Butter und gib die nassen Blätter dazu. Sie fallen in wenigen Minuten zusammen.',
      'Würz mit Salz und leg ein Spiegelei darauf.',
    ],
  },
  {
    name: 'Grüner Spargel aus der Pfanne',
    fromGarden: [ingredient('grüner Spargel', 'gruenspargel'), POTATOES, FRESH_HERBS],
    pantry: ['Butter oder Öl'],
    steps: [
      'Schneide die trockenen Enden ab. Schälen musst du ihn nicht.',
      'Brate die Stangen etwa zehn Minuten, bis sie außen braun und innen weich sind.',
    ],
  },
  {
    name: 'Buttergemüse',
    fromGarden: [
      ingredient(
        'zartes Gemüse',
        'erbse zuckererbse kohlrabi moehre mairuebe teltower_ruebchen herbstruebe steckruebe knollenziest pastinake',
      ),
      PARSLEY,
    ],
    pantry: ['Butter'],
    steps: [
      'Schneide alles in gleich kleine Stücke.',
      'Dünste es in Butter mit wenig Wasser zugedeckt, bis es weich ist.',
      'Streu Salz und Petersilie darüber.',
    ],
  },
  {
    name: 'Maiskolben mit Butter',
    fromGarden: [ingredient('Mais', 'mais')],
    pantry: ['Butter'],
    steps: [
      'Koch die Kolben ohne Blätter etwa zehn Minuten. Salz kommt erst danach dazu, sonst werden die Körner hart.',
      'Wälz sie in Butter und Salz.',
    ],
  },
];

const POTS: readonly Dish[] = [
  {
    name: 'Nudeln mit Tomatensoße',
    fromGarden: [
      TOMATOES,
      ONIONS,
      GARLIC,
      ingredient('Basilikum, Oregano oder Thymian', 'basilikum oregano thymian'),
    ],
    pantry: ['Nudeln', 'Öl'],
    steps: [
      'Dünste Zwiebel und Knoblauch in Öl.',
      'Gib 1 kg klein geschnittene Tomaten dazu und lass sie eine halbe Stunde offen kochen.',
      `Würz mit Salz und Kräutern. ${KEEPS_IN_FREEZER}`,
    ],
  },
  {
    name: 'Scharfe Tomatensoße',
    fromGarden: [ingredient('Chili', 'chili'), TOMATOES, GARLIC, ONIONS],
    pantry: ['Öl', 'eine Prise Zucker'],
    steps: [
      'Dünste Zwiebel, Knoblauch und wenig gehackte Chili in Öl. Nachschärfen geht immer.',
      'Lass klein geschnittene Tomaten eine halbe Stunde mitkochen.',
      KEEPS_IN_FREEZER,
    ],
  },
  {
    name: 'Sommertopf',
    fromGarden: [
      ingredient('Zucchini, Aubergine oder Paprika', 'zucchini patisson aubergine paprika'),
      TOMATOES,
      ONIONS,
      GARLIC,
      COOKING_HERBS,
    ],
    pantry: ['Öl', 'Brot oder Reis'],
    steps: [
      'Brate alles nacheinander in Öl an, die Tomaten zuletzt.',
      'Lass es mit den Kräutern etwa 30 Minuten leise kochen, bis alles weich ist.',
      KEEPS_IN_FREEZER,
    ],
  },
  {
    name: 'Kürbissuppe',
    fromGarden: [ingredient('Kürbis', 'kuerbis hokkaido butternut'), CARROTS, ONIONS],
    pantry: ['Brühe', 'Sahne oder Kokosmilch'],
    steps: [
      'Koste ein rohes Stück. Ist es bitter, wirf den Kürbis weg.',
      'Dünste Zwiebel, Möhre und Kürbis an, gieß Brühe darüber und koch alles weich. Hokkaido musst du nicht schälen.',
      `Püriere die Suppe und rühr Sahne darunter. ${KEEPS_IN_FREEZER}`,
    ],
  },
  {
    name: 'Kartoffelsuppe',
    fromGarden: [
      POTATOES,
      CARROTS,
      ingredient('Lauch', 'lauch'),
      ingredient('Sellerie', 'sellerie stangensellerie schnittsellerie'),
      ingredient('Majoran oder Liebstöckel', 'majoran liebstoeckel petersilie'),
    ],
    pantry: ['Brühe'],
    steps: [
      'Schneide alles in Würfel und koch es in Brühe, bis die Kartoffeln zerfallen.',
      'Zerdrück die Hälfte im Topf, dann wird die Suppe sämig.',
    ],
  },
  {
    name: 'Cremige Gemüsesuppe',
    fromGarden: [
      ingredient(
        'Gemüse für die Suppe',
        'lauch sellerie stangensellerie pastinake wurzelpetersilie topinambur blumenkohl brokkoli kohlrabi moehre erbse steckruebe schwarzwurzel haferwurzel zuckerwurzel gruenspargel rote_bete fenchel',
      ),
      ONIONS,
      POTATOES,
    ],
    pantry: ['Brühe', 'Sahne'],
    steps: [
      'Dünste Zwiebel und Gemüse an, gieß Brühe darüber und koch alles weich. Eine Kartoffel macht die Suppe dicker.',
      `Püriere sie und rühr Sahne darunter. ${KEEPS_IN_FREEZER}`,
    ],
  },
  {
    name: 'Zwiebelsuppe mit Käsebrot',
    fromGarden: [
      ingredient('Zwiebeln', 'zwiebel gemuesezwiebel schalotte'),
      ingredient('Thymian', 'thymian'),
    ],
    pantry: ['Brühe', 'Brot', 'geriebener Käse', 'Butter'],
    steps: [
      'Brate 500 g Zwiebelringe in Butter bei kleiner Hitze, bis sie goldbraun sind. Das dauert gut 20 Minuten.',
      'Gieß Brühe darüber und lass sie noch 15 Minuten kochen.',
      'Leg geröstetes Brot mit Käse darauf.',
    ],
  },
  {
    name: 'Bohnensalat',
    fromGarden: [GREEN_BEANS, ONIONS, SAVORY],
    pantry: ['Öl', 'Essig'],
    steps: [
      'Koch die Bohnen mindestens zehn Minuten in sprudelndem Wasser, bis sie weich sind. Schütte das Kochwasser weg.',
      'Misch sie noch warm mit Zwiebel, Öl, Essig und Salz.',
      'Nach einer Stunde schmecken sie am besten.',
    ],
  },
  {
    name: 'Bohneneintopf',
    fromGarden: [GREEN_BEANS, POTATOES, CARROTS, SAVORY],
    pantry: ['Brühe'],
    steps: [
      'Koch Bohnen, Kartoffeln und Möhren in Brühe, mindestens 20 Minuten und sprudelnd.',
      'Das Bohnenkraut kommt in den letzten zehn Minuten dazu.',
    ],
  },
  {
    name: 'Topf mit Bohnenkernen',
    fromGarden: [
      ingredient('Bohnenkerne oder Kichererbsen', 'dicke_bohne limabohne adzukibohne kichererbse'),
      TOMATOES,
      ONIONS,
      GARLIC,
    ],
    pantry: ['Öl', 'Brot'],
    steps: [
      'Weich getrocknete Kerne über Nacht in viel Wasser ein und schütte es weg.',
      'Koch die Kerne in frischem Wasser sprudelnd, bis sie ganz weich sind. Schütte auch dieses Wasser weg.',
      'Dünste Zwiebel, Knoblauch und Tomaten und lass die Kerne darin ziehen.',
    ],
  },
  {
    name: 'Grünkohl mit Kartoffeln',
    fromGarden: [ingredient('Grünkohl', 'gruenkohl palmkohl'), POTATOES, ONIONS],
    pantry: ['Brühe', 'Senf'],
    steps: [
      'Streif die Blätter von den harten Stielen und hack sie grob.',
      'Dünste die Zwiebel, gib Kohl und Brühe dazu und lass ihn etwa 45 Minuten leise kochen.',
      'Rühr Senf darunter und iss ihn mit Kartoffeln.',
    ],
  },
  {
    name: 'Krautsalat',
    fromGarden: [ingredient('Weißkohl oder Rotkohl', 'weisskohl rotkohl spitzkohl'), CARROTS],
    pantry: ['Essig', 'Öl', 'Zucker'],
    steps: [
      'Hobel den Kohl sehr fein und knete ihn mit Salz, bis er weich wird.',
      'Misch geriebene Möhre, Essig, Öl und etwas Zucker darunter.',
      'Lass ihn eine Stunde ziehen.',
    ],
  },
  {
    name: 'Rote Bete mit Meerrettichquark',
    fromGarden: [ingredient('Rote Bete', 'rote_bete'), ingredient('Meerrettich', 'meerrettich'), POTATOES],
    pantry: ['Quark'],
    steps: [
      'Koch die Knollen mit Schale, bis sie weich sind. Kleine brauchen etwa eine halbe Stunde.',
      'Zieh die Schale unter kaltem Wasser ab. Handschuhe halten die Finger sauber.',
      'Rühr frisch geriebenen Meerrettich unter den Quark, erst wenig, er ist scharf.',
    ],
  },
  {
    name: 'Kartoffeln mit Meerrettichquark',
    fromGarden: [
      ingredient('Meerrettich', 'meerrettich'),
      POTATOES,
      ingredient('Schnittlauch', 'schnittlauch'),
    ],
    pantry: ['Quark'],
    steps: [
      'Koch die Kartoffeln.',
      'Reib den Meerrettich am offenen Fenster, er treibt Tränen in die Augen.',
      'Rühr ihn mit Salz unter den Quark, erst wenig, dann mehr.',
    ],
  },
  {
    name: 'Artischocke zum Zupfen',
    fromGarden: [ingredient('Artischocke', 'artischocke'), GARLIC, FRESH_HERBS],
    pantry: ['Joghurt', 'Zitrone'],
    steps: [
      'Koch sie in Salzwasser mit Zitrone 30 bis 45 Minuten. Lässt sich ein Blatt leicht herausziehen, ist sie fertig.',
      'Zupf die Blätter ab, tauch sie in Joghurt mit Kräutern und zieh das Weiche mit den Zähnen heraus.',
      'Unter den Blättern sitzt feines Heu. Das kratzt du weg, darunter liegt das Beste.',
    ],
  },
];

const SWEET_AND_DRINKS: readonly Dish[] = [
  {
    name: 'Beeren mit Joghurt',
    fromGarden: [{ name: 'Beeren', cropIds: [...SOFT_FRUIT.cropIds, 'andenbeere'] }],
    pantry: ['Joghurt', 'Haferflocken oder Honig'],
    steps: ['Wasch die Beeren kurz, lass sie abtropfen und gib sie auf den Joghurt.'],
  },
  {
    name: 'Rote Grütze',
    fromGarden: [
      ingredient(
        'rote Beeren oder Kirschen',
        'johannisbeere schwarze_johannisbeere himbeere brombeere erdbeere sourCherry sweetCherry',
      ),
    ],
    pantry: ['Zucker', 'Speisestärke', 'Saft', 'Vanillesoße'],
    steps: [
      'Koch 500 g Früchte mit einem Glas Saft und Zucker kurz auf. Kirschen vorher entsteinen.',
      'Rühr zwei Esslöffel Stärke in kaltem Saft glatt und gieß sie dazu. Noch einmal aufkochen, dann wird es dick.',
      'Kalt stellen und mit Vanillesoße essen.',
    ],
  },
  {
    name: 'Obst unter Streuseln',
    fromGarden: [
      ingredient(
        'Obst oder Rhabarber',
        'rhabarber stachelbeere johannisbeere schwarze_johannisbeere himbeere brombeere heidelbeere apple pear plum sweetCherry sourCherry peach apricot',
      ),
    ],
    pantry: ['200 g Mehl', '100 g Zucker', '100 g kalte Butter'],
    steps: [
      'Schneide das Obst klein und leg es in eine Form. Saures verträgt etwas Zucker.',
      'Verknete Mehl, Zucker und Butter mit den Fingern zu Krümeln und streu sie darüber.',
      'Back es bei 180 Grad etwa 35 Minuten, bis die Streusel goldbraun sind.',
    ],
  },
  {
    name: 'Marmelade',
    fromGarden: [
      ingredient(
        'Beeren oder Steinobst',
        `${SOFT_FRUIT.cropIds.join(' ')} sweetCherry sourCherry plum peach apricot`,
      ),
    ],
    pantry: ['Gelierzucker', 'Gläser mit Deckel'],
    steps: [
      'Spül Gläser und Deckel mit kochendem Wasser aus.',
      'Wieg Obst und Gelierzucker so ab, wie es auf der Packung steht, und koch beides nach der Zeit auf der Packung.',
      'Füll die Marmelade heiß in die Gläser und mach sie sofort zu. Schreib das Datum darauf.',
    ],
  },
  {
    name: 'Rhabarberkompott',
    fromGarden: [ingredient('Rhabarber', 'rhabarber'), ingredient('Erdbeeren', 'erdbeere')],
    pantry: ['Zucker', 'Vanillezucker'],
    steps: [
      'Schneide die Stangen in Stücke, die Blätter kommen auf den Kompost.',
      'Lass sie mit Zucker und einem Schluck Wasser etwa zehn Minuten leise kochen. Erdbeeren kommen erst am Ende dazu.',
    ],
  },
  {
    name: 'Apfelmus',
    fromGarden: [ingredient('Äpfel, Birnen oder Quitten', 'apple pear quince')],
    pantry: ['Zitrone', 'Zimt'],
    steps: [
      'Schäl das Obst und hol den Kern heraus. Quitten reibst du vorher mit einem Tuch ab.',
      'Koch es mit wenig Wasser und Zitronensaft weich. Quitten brauchen am längsten.',
      `Zerdrück es und würz mit Zimt. ${KEEPS_IN_FREEZER}`,
    ],
  },
  {
    name: 'Obstsalat',
    fromGarden: [
      ingredient('Obst', 'melone wassermelone peach apricot pear apple sweetCherry plum'),
      SOFT_FRUIT,
      ingredient('Minze', 'minze'),
    ],
    pantry: ['Zitrone'],
    steps: ['Schneide das Obst in Stücke und misch es mit Zitronensaft, dann bleibt es hell.'],
  },
  {
    name: 'Salat mit Walnüssen und Käse',
    fromGarden: [ingredient('Walnüsse', 'walnut'), SALAD, ingredient('Birne oder Apfel', 'pear apple')],
    pantry: ['Käse', 'Öl', 'Essig'],
    steps: [
      'Röste die Nüsse kurz ohne Fett in der Pfanne.',
      'Misch Salat, Obststücke und Käse mit Öl und Essig und streu die Nüsse darüber.',
    ],
  },
  {
    name: 'Tee aus frischen Kräutern',
    fromGarden: [ingredient('Minze, Melisse oder Kamille', 'minze zitronenmelisse kamille')],
    pantry: [],
    steps: [
      'Übergieß eine Handvoll Blätter oder Blüten mit einem halben Liter kochendem Wasser.',
      'Lass den Tee zugedeckt zehn Minuten stehen. Im Sommer schmeckt er auch kalt.',
    ],
  },
  {
    name: 'Tee aus Samen',
    fromGarden: [ingredient('Anis, Kümmel oder Fenchelsamen', 'anis kuemmel gewuerzfenchel')],
    pantry: [],
    steps: [
      'Zerdrück einen Teelöffel Samen mit dem Löffelrücken.',
      'Übergieß sie mit einer Tasse kochendem Wasser und lass sie zugedeckt zehn Minuten stehen.',
    ],
  },
];

export const DISHES: readonly Dish[] = [...QUICK_MEALS, ...PAN_AND_OVEN, ...POTS, ...SWEET_AND_DRINKS];
