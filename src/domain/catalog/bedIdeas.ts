import type { HarvestSeasonId } from '../harvestSeasons';

/** Zusammenstellung für ein ganzes Beet. Den Platz sucht der Planer. */
export interface BedIdea {
  readonly name: string;
  readonly about: string;
  readonly plantIds: readonly string[];
  /** Dann beginnt die Ernte. Fehlt, wenn jede Pflanze ihre übliche Zeit bekommt. */
  readonly season?: HarvestSeasonId;
}

export interface IdeaGroup {
  readonly title: string;
  readonly ideas: readonly BedIdea[];
}

const BY_SEASON: readonly BedIdea[] = [
  {
    name: 'Frühlingsbeet',
    about: 'Das erste Frische nach dem Winter',
    season: 'spring',
    plantIds: ['radieschen', 'spinat', 'pfluecksalat', 'kohlrabi', 'zuckererbse'],
  },
  {
    name: 'Sommerbeet',
    about: 'Was viel Sonne braucht',
    season: 'summer',
    plantIds: ['tomate', 'paprika', 'buschbohne', 'eisbergsalat', 'basilikum'],
  },
  {
    name: 'Herbstbeet',
    about: 'Ernten, wenn die Tomaten vorbei sind',
    season: 'autumn',
    plantIds: ['moehre', 'rote_bete', 'chinakohl', 'endivie', 'fenchel'],
  },
  {
    name: 'Winterbeet',
    about: 'Frisches Gemüse, auch wenn es friert',
    season: 'winter',
    plantIds: ['gruenkohl', 'lauch', 'feldsalat', 'winterportulak', 'pastinake'],
  },
  {
    name: 'Rund ums Jahr',
    about: 'In jeder Jahreszeit etwas zu ernten',
    plantIds: ['radieschen', 'pfluecksalat', 'buschbohne', 'moehre', 'gruenkohl', 'feldsalat'],
  },
];

const FOR_THE_KITCHEN: readonly BedIdea[] = [
  {
    name: 'Jeden Tag Salat',
    about: 'Vom Frühling bis in den Herbst',
    plantIds: ['pfluecksalat', 'rucola', 'radieschen', 'feldsalat', 'gurke'],
  },
  {
    name: 'Sommerküche',
    about: 'Tomaten, Paprika und was dazu schmeckt',
    plantIds: ['tomate', 'paprika', 'basilikum', 'zucchini', 'petersilie'],
  },
  {
    name: 'Pizzabeet',
    about: 'Alles für den Belag',
    plantIds: ['tomate', 'paprika', 'zwiebel', 'rucola', 'basilikum', 'oregano'],
  },
  {
    name: 'Grillabend',
    about: 'Maiskolben, Gemüse und Salat dazu',
    plantIds: ['mais', 'zucchini', 'paprika', 'kopfsalat', 'rosmarin'],
  },
  {
    name: 'Mittelmeer',
    about: 'Für warme, sonnige Plätze',
    plantIds: ['aubergine', 'cocktailtomate', 'paprika', 'thymian', 'salbei'],
  },
  {
    name: 'Asiatische Küche',
    about: 'Für Pfanne und Wok',
    plantIds: ['pak_choi', 'chinakohl', 'asiasalat', 'fruehlingszwiebel', 'koriander'],
  },
  {
    name: 'Suppentopf',
    about: 'Für Eintopf im Herbst und Winter',
    plantIds: ['moehre', 'lauch', 'sellerie', 'kartoffel', 'petersilie'],
  },
  {
    name: 'Vorratskeller',
    about: 'Hält sich kühl gelagert lange',
    plantIds: ['kartoffel', 'zwiebel', 'moehre', 'rote_bete', 'pastinake'],
  },
  {
    name: 'Fürs Einmachglas',
    about: 'Zum Einlegen',
    plantIds: ['gurke', 'rote_bete', 'zwiebel', 'buschbohne', 'dill'],
  },
];

const EASY_AND_FUN: readonly BedIdea[] = [
  {
    name: 'Das erste Beet',
    about: 'Macht wenig Mühe und trägt viel',
    plantIds: ['radieschen', 'pfluecksalat', 'buschbohne', 'zucchini', 'kartoffel'],
  },
  {
    name: 'Naschbeet',
    about: 'Für Kinder: pflücken und gleich essen',
    plantIds: ['erdbeere', 'cocktailtomate', 'zuckererbse', 'moehre', 'radieschen'],
  },
  {
    name: 'Brotdose',
    about: 'Rohes Gemüse für Schule und Arbeit',
    plantIds: ['moehre', 'kohlrabi', 'gurke', 'cocktailtomate', 'radieschen'],
  },
  {
    name: 'Einmal pflanzen',
    about: 'Kommt jedes Jahr von selbst wieder',
    plantIds: ['erdbeere', 'rhabarber', 'schnittlauch', 'sauerampfer', 'oregano'],
  },
  {
    name: 'Die drei Schwestern',
    about: 'Mais, Bohnen und Kürbis, ein altes Trio aus Amerika',
    plantIds: ['mais', 'stangenbohne', 'hokkaido'],
  },
  {
    name: 'Selten im Laden',
    about: 'Zum Ausprobieren und Staunen',
    plantIds: ['patisson', 'palmkohl', 'andenbeere', 'erdbeerspinat', 'knollenziest'],
  },
];

const HERBS_AND_FLOWERS: readonly BedIdea[] = [
  {
    name: 'Kräuter für den Balkon',
    about: 'Passt auch in einen Kasten',
    plantIds: ['basilikum', 'petersilie', 'schnittlauch', 'thymian'],
  },
  {
    name: 'Teegarten',
    about: 'Kräuter zum Aufbrühen',
    plantIds: ['minze', 'zitronenmelisse', 'kamille', 'thymian', 'salbei'],
  },
  {
    name: 'Blumenstrauß',
    about: 'Den ganzen Sommer Blumen für die Vase',
    plantIds: ['zinnie', 'kosmee', 'ringelblume', 'strohblume', 'sonnenblume'],
  },
  {
    name: 'Bienen und Schmetterlinge',
    about: 'Blüten mit viel Nahrung',
    plantIds: ['lavendel', 'borretsch', 'kornblume', 'phacelia', 'ringelblume'],
  },
];

/** Eigene Auswahl. Ob sie in ein übliches Beet passt und sich verträgt, prüft der Test. */
export const IDEA_GROUPS: readonly IdeaGroup[] = [
  { title: 'Nach Erntezeit', ideas: BY_SEASON },
  { title: 'Für die Küche', ideas: FOR_THE_KITCHEN },
  { title: 'Einfach und mit Spaß', ideas: EASY_AND_FUN },
  { title: 'Kräuter und Blumen', ideas: HERBS_AND_FLOWERS },
];

export const BED_IDEAS: readonly BedIdea[] = IDEA_GROUPS.flatMap(({ ideas }) => ideas);
