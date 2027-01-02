/** Ein Weg, etwas aufzuheben, und wer das sagt. */
export interface KeepingWay {
  readonly text: string;
  readonly sources: readonly string[];
}

/** Was fehlt, dazu gibt es keine Angabe aus einer verlässlichen Quelle. */
export interface Keeping {
  readonly fresh?: KeepingWay;
  readonly freeze?: KeepingWay;
  readonly dry?: KeepingWay;
}

type WayEntry = readonly [plantId: string, way: KeepingWay];

function forAll(plantIds: string, text: string, ...sources: readonly string[]): WayEntry[] {
  return plantIds.split(' ').map((id) => [id, { text, sources }]);
}

const SALADS =
  'kopfsalat pfluecksalat eisbergsalat romanasalat eichblattsalat lollo_rosso endivie radicchio zuckerhut chicoree feldsalat rucola asiasalat';
const PUMPKINS = 'kuerbis hokkaido butternut';
const WHOLE_CABBAGES = 'weisskohl rotkohl spitzkohl wirsing chinakohl';

const FRESH: ReadonlyMap<string, KeepingWay> = new Map([
  ...forAll(
    `${SALADS} spinat blumenkohl brokkoli rosenkohl gruenkohl palmkohl pak_choi lauch gruenspargel stangensellerie artischocke erbse zuckererbse mais erdbeere`,
    'Leg es ins Gemüsefach im Kühlschrank. Dort bleibt es am längsten frisch.',
    'vz-lagern',
  ),
  ...forAll(
    WHOLE_CABBAGES,
    'Im Gemüsefach im Kühlschrank hält ein ganzer Kopf einige Wochen. Schneide ihn erst an, wenn du ihn brauchst.',
    'vz-lagern',
  ),
  ...forAll('mangold', 'Leg ihn ins Gemüsefach. Er hält nur wenige Tage, also iss ihn bald.', 'vz-lagern'),
  ...forAll(
    'radieschen kohlrabi',
    'Schneide die Blätter ab, sie ziehen das Wasser heraus. Dann ab ins Gemüsefach im Kühlschrank.',
    'vz-lagern',
  ),
  ...forAll(
    'heidelbeere himbeere stachelbeere sweetCherry sourCherry plum peach apricot pear',
    'Stell es kalt, am besten an die kälteste Stelle im Kühlschrank. Was schimmelt, kommt weg.',
    'vz-lagern',
  ),
  ...forAll(
    'apple',
    'Lager Äpfel kühl, aber für sich allein. Neben ihnen werden Möhren bitter und Tomaten schneller weich.',
    'vz-lagern',
    'mlr-lagern',
    'sachsen-wurzelgemuese',
  ),
  ...forAll(
    'tomate cocktailtomate gurke zucchini paprika aubergine',
    'Nicht in den Kühlschrank! Leg sie dunkel an einen kühlen Platz, zum Beispiel in die Speisekammer.',
    'vz-lagern',
  ),
  ...forAll(
    PUMPKINS,
    'Ohne Kratzer und Druckstellen hält er einige Monate, wenn er trocken und nicht zu kalt liegt. In einem feuchten Keller fault er.',
    'dreschflegel-lagern',
    'vz-lagern',
  ),
  ...forAll(
    'kartoffel',
    'Lager Kartoffeln dunkel und kühl, aber nicht im Kühlschrank. Unter 5 Grad werden sie süß.',
    'mlr-lagern',
    'sachsen-wurzelgemuese',
  ),
  ...forAll(
    'suesskartoffel',
    'Nicht in den Kühlschrank! Sie mag es bei 12 bis 15 Grad, zum Beispiel in einem kühlen Zimmer.',
    'sachsen-wurzelgemuese',
  ),
  ...forAll(
    'zwiebel gemuesezwiebel schalotte',
    'Zwiebeln halten lange, wenn sie kühl und trocken liegen.',
    'nchfp-einfrieren',
  ),
  ...forAll('knoblauch', 'Kühl, dunkel und trocken hält Knoblauch mehrere Wochen.', 'vz-knoblauch'),
  ...forAll(
    'moehre sellerie steckruebe wurzelpetersilie',
    'Für den Winter: Dreh die Blätter ab, wasch nichts und leg alles in eine Kiste mit feuchtem Sand. Sie steht kalt, aber ohne Frost und nicht neben Äpfeln. Sieh öfter nach, ob etwas fault.',
    'sachsen-wurzelgemuese',
  ),
  ...forAll(
    'rote_bete',
    'Für den Winter: Dreh die Blätter ab, lass die Wurzelspitze dran und leg die Knollen ungewaschen in eine Kiste mit feuchtem Sand. Sie steht kalt, aber ohne Frost.',
    'sachsen-wurzelgemuese',
  ),
  ...forAll(
    'pastinake schwarzwurzel haferwurzel topinambur',
    'Lass sie einfach in der Erde und hol immer nur, was du brauchst. Sie vertragen Frost. Ist der Boden hart gefroren, musst du warten.',
    'sachsen-wurzelgemuese',
    'dreschflegel-lagern',
  ),
  ...forAll(
    'petersilie dill koriander kerbel estragon schnittlauch thymian rosmarin salbei oregano majoran minze zitronenmelisse bohnenkraut liebstoeckel',
    'Wickel die Zweige in ein feuchtes Küchentuch und leg sie ins Gemüsefach. So halten sie einige Tage.',
    'gesundheit-at-kraeuter',
  ),
  ...forAll('basilikum', 'Nicht in den Kühlschrank! Bei Zimmertemperatur hält es besser.', 'vz-lagern'),
]);

/** Ohne das kurze Kochen verliert Gemüse im Gefrierfach Geschmack, Farbe und Biss. */
function boiledFirst(plantIds: string, minutes: string, preparation = 'Schneide es klein.'): WayEntry[] {
  return forAll(
    plantIds,
    `${preparation} Koch es ${minutes} Minuten in sprudelndem Wasser und leg es sofort in eiskaltes. Dann gut abtropfen lassen und einfrieren.`,
    'nchfp-zeiten',
  );
}

const SPREAD_OUT = 'Friere es erst nebeneinander auf einem Teller an, dann klebt später nichts zusammen.';

const FREEZE: ReadonlyMap<string, KeepingWay> = new Map([
  ...boiledFirst('zucchini patisson', '3', 'Schneide sie in fingerdicke Scheiben.'),
  ...boiledFirst('buschbohne stangenbohne', '3'),
  ...boiledFirst('limabohne', '2 bis 4', 'Hol die Kerne aus den Hülsen.'),
  ...boiledFirst('erbse', '1½', 'Hol die Erbsen aus den Hülsen.'),
  ...boiledFirst('zuckererbse', '1½ bis 3', 'Lass die Hülsen ganz.'),
  ...boiledFirst('brokkoli blumenkohl', '3', 'Teil ihn in kleine Röschen.'),
  ...boiledFirst('rosenkohl', '3 bis 5', 'Putz die Röschen und lass sie ganz.'),
  ...boiledFirst(WHOLE_CABBAGES, '1½', 'Schneide ihn in Streifen.'),
  ...boiledFirst('kohlrabi', '1', 'Schäl ihn und schneide ihn in kleine Würfel.'),
  ...boiledFirst(
    'gruenkohl palmkohl spinat mangold',
    '2',
    'Wasch die Blätter und schneide harte Stiele heraus.',
  ),
  ...boiledFirst('moehre', '2', 'Schneide sie in Scheiben.'),
  ...boiledFirst('pastinake mairuebe herbstruebe teltower_ruebchen', '2', 'Schneide sie in kleine Würfel.'),
  ...boiledFirst('steckruebe stangensellerie', '3'),
  ...boiledFirst('topinambur', '3 bis 5', 'Schäl die Knollen.'),
  ...boiledFirst('gruenspargel', '2 bis 4', 'Nimm für dünne Stangen die kürzere Zeit.'),
  ...boiledFirst('mais', '4', 'Nimm die Blätter ab. Die Körner schneidest du nach dem Kochen vom Kolben.'),
  ...boiledFirst('aubergine', '4', 'Schäl sie, schneide Scheiben und gib Zitronensaft ins Wasser.'),
  ...forAll(
    'tomate cocktailtomate',
    'Tauch sie 30 Sekunden in kochendes Wasser, dann geht die Haut ab. Friere sie ganz oder in Stücken ein. Danach sind sie weich und gut für Soßen.',
    'nchfp-einfrieren',
  ),
  ...forAll('paprika', 'Entkerne sie, schneide sie in Streifen und friere sie roh ein.', 'nchfp-einfrieren'),
  ...forAll('chili', 'Wasch sie, schneide den Stiel ab und friere sie ganz und roh ein.', 'nchfp-einfrieren'),
  ...forAll(
    'zwiebel gemuesezwiebel schalotte fruehlingszwiebel',
    'Schneide sie in kleine Würfel oder Ringe und friere sie roh ein. Sie taugen dann zum Kochen.',
    'nchfp-einfrieren',
  ),
  ...forAll(
    PUMPKINS,
    'Koch das Fruchtfleisch weich, zerdrück es und friere das Mus ein, wenn es kalt ist.',
    'nchfp-einfrieren',
  ),
  ...forAll(
    'rote_bete',
    'Koch kleine Knollen etwa eine halbe Stunde, größere länger. Dann schälen, schneiden und einfrieren.',
    'nchfp-einfrieren',
  ),
  ...forAll(
    'suesskartoffel',
    'Koch sie fast weich, lass sie abkühlen, schäl sie und friere sie in Stücken ein.',
    'nchfp-einfrieren',
  ),
  ...forAll(
    'kartoffel',
    'Lieber nicht. Gekochte Kartoffeln sind nach dem Auftauen matschig.',
    'boku-einfrieren',
  ),
  ...forAll(
    'sellerie lauch fenchel wurzelpetersilie schwarzwurzel haferwurzel pak_choi feuerbohne spargelbohne dicke_bohne adzukibohne kichererbse',
    'Koch daraus eine Suppe, eine Soße oder einen Eintopf. Das lässt sich fertig einfrieren.',
    'boku-einfrieren',
  ),
  ...forAll(
    'gurke radieschen kopfsalat pfluecksalat eisbergsalat romanasalat eichblattsalat lollo_rosso endivie',
    'Das klappt nicht. Nach dem Auftauen ist es matschig.',
    'nchfp-ungeeignet',
  ),
  ...forAll(
    'himbeere brombeere johannisbeere schwarze_johannisbeere stachelbeere erdbeere',
    `Wasch die Beeren und lass sie gut abtropfen. ${SPREAD_OUT}`,
    'nchfp-einfrieren',
    'boku-einfrieren',
  ),
  ...forAll(
    'heidelbeere',
    `Wasch die Beeren erst nach dem Auftauen, sonst wird die Schale zäh. ${SPREAD_OUT}`,
    'nchfp-einfrieren',
  ),
  ...forAll(
    'sweetCherry sourCherry plum apricot',
    `Hol die Steine heraus. ${SPREAD_OUT}`,
    'boku-einfrieren',
    'nchfp-einfrieren',
  ),
  ...forAll(
    'apple pear peach',
    `Schäl es, hol den Kern heraus und schneide Stücke. ${SPREAD_OUT}`,
    'boku-einfrieren',
  ),
  ...forAll('melone', 'Schneide das Fruchtfleisch in Würfel und friere sie ein.', 'nchfp-einfrieren'),
  ...forAll('rhabarber', 'Schneide die Stangen in Stücke und friere sie roh ein.', 'nchfp-einfrieren'),
  ...forAll(
    'petersilie dill basilikum thymian estragon zitronenmelisse schnittlauch',
    'Schneide die Blätter klein und friere sie mit etwas Wasser im Eiswürfelbehälter ein. So halten sie bis zu einem Jahr.',
    'gesundheit-at-kraeuter',
  ),
]);

const DRY: ReadonlyMap<string, KeepingWay> = new Map([
  ...forAll(
    'rosmarin thymian salbei majoran liebstoeckel oregano minze bohnenkraut bergbohnenkraut ysop estragon',
    'Häng kleine Sträuße luftig und warm auf, aber nicht in die Sonne. Rascheln die Blätter, kommen sie in ein dichtes Glas.',
    'gesundheit-at-kraeuter',
  ),
  ...forAll(
    'petersilie schnittlauch basilikum kerbel zitronenmelisse gartenkresse',
    'Lieber nicht. Beim Trocknen geht viel Geschmack verloren.',
    'gesundheit-at-kraeuter',
  ),
]);

/** `cropId` ist die Kennung einer Pflanze aus dem Katalog oder eines Obstbaums. */
export function keepingOf(cropId: string): Keeping {
  const [fresh, freeze, dry] = [FRESH.get(cropId), FREEZE.get(cropId), DRY.get(cropId)];
  return { ...(fresh ? { fresh } : {}), ...(freeze ? { freeze } : {}), ...(dry ? { dry } : {}) };
}

/** Jede Angabe mit der Kennung, für die sie gilt. */
export const KEEPING_ENTRIES: readonly WayEntry[] = [...FRESH, ...FREEZE, ...DRY];

/** Das Gift entsteht nur, wo wenig Säure ist. Für Beeren und Baumobst gilt das also nicht. */
export const NO_JARS: KeepingWay = {
  text: 'Leg Gemüse, Kräuter und Knoblauch nicht auf Vorrat in Öl, und koch Gemüse nicht einfach in Gläser ein. Darin kann ein gefährliches Gift entstehen, das man nicht immer sieht, riecht oder schmeckt.',
  sources: ['bfr-botulismus'],
};
