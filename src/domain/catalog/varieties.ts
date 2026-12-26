import type { Variety } from '../types';

const VEGETABLES = 'lwg-2103';
const TOMATOES = 'plantura-tomaten';
/** Die Sorten und ihre Reifezeit stehen in der einen Quelle, die Erntemonate dazu in der anderen. */
const POTATOES = ['kartoffel-ratgeber', 'sachsen-kartoffeln'];

/** Erntezeit und Dauer nach der Reifegruppe. Die Tage sind der kürzeste Wert der Spanne. */
const VERY_EARLY = { harvest: [6, 8], daysToHarvest: 90 } as const;
const EARLY = { harvest: [8, 9], daysToHarvest: 110 } as const;
const MID_EARLY = { harvest: [9, 10], daysToHarvest: 130 } as const;

type Details = Pick<Variety, 'color' | 'harvest' | 'daysToHarvest'>;

/** Sorten einer Pflanze: Name, Beschreibung und was von der Grundlage abweicht. */
function varietiesOf(
  basedOn: string,
  plantName: string,
  list: readonly (readonly [name: string, about: string, details?: Details])[],
  sources: readonly string[] = [VEGETABLES],
): Variety[] {
  return list.map(([name, about, details]) => ({
    id: `${basedOn}-${name.toLowerCase().replaceAll('ö', 'oe').replaceAll(' ', '-')}`,
    name: `${plantName} ${name}`,
    basedOn,
    about,
    ...details,
    sources,
  }));
}

/**
 * Bekannte Sorten für den Garten. Alles, was hier fehlt, gilt wie bei der Pflanze selbst. Farben sind nach
 * der Beschreibung der Quelle gewählt.
 */
export const VARIETIES: readonly Variety[] = [
  ...varietiesOf(
    'tomate',
    'Tomate',
    [
      ['Harzfeuer', 'Dunkelrot und süß. Robust, wächst auch im Topf.', { color: '#b8241f' }],
      ['Matina', 'Große, runde Früchte, viele davon. Wird seltener krank als andere.'],
    ],
    [TOMATOES],
  ),
  ...varietiesOf('tomate', 'Tomate', [
    ['Phantasia', 'Rot und rund. Wird seltener krank als andere.'],
    ['Pannovy', 'Rot, früh reif und trägt viel.'],
    ['Agro', 'Länglich, gut für Soßen und Pizza.'],
    ['Ochsenherz', 'Riesige Früchte mit wenig Saft. Braucht länger als andere.'],
    ['Green Zebra', 'Grün und orange gestreift. Trägt etwas weniger.', { color: '#a9b23c' }],
  ]),
  ...varietiesOf('cocktailtomate', 'Cocktailtomate', [
    ['Philovita', 'Rot und früh reif. Eine der robustesten Sorten.'],
    ['Black Cherry', 'Dunkelviolett mit viel Geschmack.', { color: '#54273a' }],
    ['Nugget', 'Gelb bis orange, geformt wie eine Dattel.', { color: '#f0a22c' }],
    ['Rubin Pearl', 'Rot und früh reif, gut für den Topf.'],
  ]),
  ...varietiesOf('paprika', 'Paprika', [
    ['Bontempi', 'Rot und dick. Verträgt etwas Kühle.'],
    ['Feher', 'Spitz, erst hellgelb, dann rot. Früh reif, wächst auch ungeschützt im Beet.'],
    ['Palladio', 'Gelb und spitz.', { color: '#f0bf2e' }],
    ['Topgirl', 'Rot, rund wie eine Tomate und mild. Gut für den Topf.'],
  ]),
  ...varietiesOf('gurke', 'Gurke', [
    ['Persika', 'Lange Gurke für den Salat, sehr robust.'],
    ['Saladin', 'Lange, glatte Gurke. Du kannst sie auch später pflanzen.'],
    ['Picolino', 'Kleine Gurke zum Naschen, robust.'],
    ['Iznik', 'Kleine Gurke, ideal für Balkon und Topf.'],
    ['Libelle', 'Zum Einlegen. Wird seltener krank als andere.'],
  ]),
  ...varietiesOf('moehre', 'Möhre', [
    ['Rotin', 'Wächst schnell, schmeckt süß und lässt sich lagern.'],
    ['Rodelika', 'Schmeckt sehr gut und hält sich im Keller lange.'],
    ['Rote Riesen 2', 'Der Klassiker. Wird eher spät reif.'],
    ['Caracas', 'Kurz und süß.'],
    ['Yellow Bunch', 'Gelb und sehr süß.', { color: '#f1c644' }],
    ['Purple Haze', 'Außen violett, innen orange.', { color: '#5b2d63' }],
  ]),
  ...varietiesOf('buschbohne', 'Buschbohne', [
    ['Maxi', 'Grün, trägt viel. Die Bohnen hängen über dem Laub, das macht das Pflücken leicht.'],
    ['Saxa', 'Grün und sehr früh reif, dafür nur kurz zu ernten.'],
    ['Berggold', 'Gelb, bleibt lange zart.', { color: '#e9cc50' }],
    ['Purple Teepee', 'Blauviolett. Wird beim Kochen grün.', { color: '#4e3270' }],
  ]),
  ...varietiesOf('stangenbohne', 'Stangenbohne', [
    ['Neckarkönigin', 'Grün und dick, bleibt lange zart.'],
    ['Neckargold', 'Gelb.', { color: '#e6c84a' }],
    ['Blauhilde', 'Blau. Wird beim Kochen grün.', { color: '#473a78' }],
  ]),
  ...varietiesOf('kopfsalat', 'Kopfsalat', [
    ['Mafalda', 'Geht von Frühling bis Herbst. Blattläuse mögen ihn nicht.'],
    ['Dynamite', 'Geht von Frühling bis Herbst und wird seltener krank als andere.'],
    ['Pirat', 'Rotbraune Blätter, geht von Frühling bis Herbst.', { color: '#9a5a44' }],
  ]),
  ...varietiesOf('weisskohl', 'Weißkohl', [
    ['Premiere', 'Früh reif.'],
    ['Dowinda', 'Für den Herbst, lässt sich gut lagern.'],
  ]),
  ...varietiesOf('spitzkohl', 'Spitzkohl', [
    ['Cape Horn', 'Früh reif, schmeckt auch roh.'],
    ['Filderkraut', 'Der Klassiker für Sauerkraut.'],
  ]),
  ...varietiesOf('rotkohl', 'Rotkohl', [['Reguma', 'Für den Herbst, lässt sich gut lagern.']]),
  ...varietiesOf('wirsing', 'Wirsing', [
    ['Goldvital', 'Früh reif und sehr zart.'],
    ['Wirosa', 'Für den Herbst. Verträgt Frost und lässt sich lagern.'],
  ]),
  ...varietiesOf('gruenkohl', 'Grünkohl', [
    ['Halbhoher Krauser', 'Der Klassiker mit fein gekrausten Blättern. Verträgt Frost.'],
    ['Redbor', 'Rotviolett und hübsch anzusehen. Wird beim Kochen grün.'],
  ]),
  ...varietiesOf('kohlrabi', 'Kohlrabi', [
    ['Lanro', 'Weiß, für Frühling und Herbst.'],
    ['Azur Star', 'Blau, geht das ganze Gartenjahr.', { color: '#6c4f8f' }],
  ]),
  ...varietiesOf(
    'kartoffel',
    'Kartoffel',
    [
      ['Annabelle', 'Sehr früh reif. Bleibt beim Kochen fest, gut für Salat.', VERY_EARLY],
      ['Sieglinde', 'Früh reif. Bleibt beim Kochen fest, gut für Salat und zum Braten.', EARLY],
      ['Belana', 'Früh reif. Bleibt beim Kochen fest, gut für Salat und zum Braten.', EARLY],
      ['Gunda', 'Früh reif. Wird beim Kochen weich, gut für Püree und Klöße.', EARLY],
      ['Linda', 'Bleibt beim Kochen fest, gut für Salat und zum Braten.', MID_EARLY],
      ['Laura', 'Für fast alles: Ofen, Auflauf, Pommes.', MID_EARLY],
      ['Adretta', 'Wird beim Kochen weich, gut für Püree, Klöße und Suppe.', MID_EARLY],
    ],
    POTATOES,
  ),
];
