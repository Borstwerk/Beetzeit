/** Zusammenstellung für ein ganzes Beet. Den Platz sucht der Planer. */
export interface BedIdea {
  readonly name: string;
  readonly about: string;
  readonly plantIds: readonly string[];
}

/** Eigene Auswahl. Ob sie in ein übliches Beet passt und sich verträgt, prüft der Test. */
export const BED_IDEAS: readonly BedIdea[] = [
  {
    name: 'Naschbeet',
    about: 'Für Kinder: pflücken und gleich essen',
    plantIds: ['erdbeere', 'cocktailtomate', 'zuckererbse', 'moehre', 'radieschen'],
  },
  {
    name: 'Kräuter für den Balkon',
    about: 'Passt auch in einen Kasten',
    plantIds: ['basilikum', 'petersilie', 'schnittlauch', 'thymian'],
  },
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
    name: 'Suppentopf',
    about: 'Für Eintopf im Herbst und Winter',
    plantIds: ['moehre', 'lauch', 'sellerie', 'kartoffel', 'petersilie'],
  },
  {
    name: 'Blumenstrauß',
    about: 'Den ganzen Sommer Blumen für die Vase',
    plantIds: ['zinnie', 'kosmee', 'ringelblume', 'strohblume', 'sonnenblume'],
  },
];
