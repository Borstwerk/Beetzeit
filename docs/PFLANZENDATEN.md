# Pflanzendaten

Der Katalog umfasst 151 Pflanzen aus 26 Familien. 145 davon sind mit Fachquellen abgeglichen, vor allem mit Merkblättern
der Bayerischen und der Sächsischen Gartenakademie, der Gartenakademie Rheinland-Pfalz und des
Bundesinformationszentrums Landwirtschaft. Die Quellen stehen bei jeder Pflanze in der Seitenleiste.

## Was belegt ist

Nicht jede Quelle nennt jeden Wert. So viele der 151 Pflanzen haben für eine Angabe mindestens einen Beleg:

| Angabe                    |     Belegt | Sonst                                                   |
| ------------------------- | ---------: | ------------------------------------------------------- |
| Saat- oder Pflanzmonate   |        142 | Richtwert                                               |
| Erntemonate               | 90 von 130 | Richtwert; Blumen und Gründüngung haben keine Erntezeit |
| Platz je Pflanze          |         93 | Richtwert                                               |
| Nötige Erdtiefe           |         48 | Richtwert, geschätzt nach ähnlichen Pflanzen            |
| Tage bis zur ersten Ernte |         43 | Richtwert, passend zu den Erntemonaten                  |
| Höhe                      |         31 | Richtwert für die Darstellung                           |
| Breite, Dauer der Ernte   |          0 | Richtwerte für Darstellung und Terminvorschläge         |

Ganz ohne Quelle sind Tagetes, Kamille, Dahlie, Gartenmelde, Wurzelpetersilie und Wassermelone. Die Seitenleiste sagt
das auch.

Ob eine mehrjährige Pflanze im Winter grün bleibt (`evergreen`) und wie viele Jahre Beerensträucher bis zur ersten Ernte
brauchen (`yearsToHarvest`), sind Richtwerte. Eigene Pflanzen übernehmen alles, was nicht selbst eingetragen ist, von
ihrer Grundlage. Dafür gibt es keine Quelle.

Anbaupausen und Nachbarschaften haben eigene Quellen:

- Anbaupausen der acht großen Gemüsefamilien: Merkblatt „Fruchtfolgen im Gemüsebau“, Südtiroler Bauernbund. Die
  übrigen sind Richtwerte und stehen in der App mit „etwa“.
- Nachbarschaften: je Eintrag belegt, Erfahrung oder umstritten, immer mit Quelle. `relationsLike` überträgt sie auf nah
  verwandte Pflanzen, zum Beispiel von Weißkohl auf Rotkohl. Das ist eine Annahme, keine eigene Quelle.

## Wie gut die Erdtiefe belegt ist

Die Werte stehen mit eigenen Quellen in `src/domain/catalog/soilNeeds.ts`. Sie stammen vor allem aus Tabellen
amerikanischer Universitäten und der Stadt Boston für den Anbau in Töpfen, aus Zoll umgerechnet. Deutsche Merkblätter
nennen meist nur Liter. Für Hochbeete gelten dieselben Zahlen, das ist eine Annahme.

Es sind Untergrenzen: Mehr Erde ist immer besser und muss seltener gegossen werden.

## Wie gut die Anleitungen belegt sind

Die Anleitungen haben eigene Quellen in `src/domain/catalog/handling.ts`. Sie sind schwächer belegt als die Termine:

- **Saattiefen** kommen nur vereinzelt aus Merkblättern der Gartenakademien. Die meisten folgen dem Kalender von
  Gartenjournal, die der Gründüngung einer Tabelle von Bio Austria.
- **Reife und Ernte** stützen sich auf Merkblätter, Broschüren und Ratgeber, ergänzt um übliche Gartenpraxis.
- **Warnungen** vor rohen Bohnen, grünen Kartoffeln, bitteren Zucchini und Rhabarberblättern haben jeweils eine Quelle.
- **Ohne Quelle** sind 28 der 151 Pflanzen, zum Beispiel Weißkohl, Aubergine und Süßkartoffel. Auch die Handgriffe zum
  Abräumen sind Erfahrungswerte. Das Fenster sagt es jeweils dazu.

Eine Quelle unter einer Anleitung heißt nicht, dass sie jeden einzelnen Satz stützt.

## Wie gut die Pflege belegt ist

Schneiden, Düngen und Frostschutz stehen mit eigenen Quellen in `src/domain/catalog/care.ts`, für 23 mehrjährige
Pflanzen:

- **Beeren:** Merkblätter 3163, 3165, 3167, 3168, 3171, 3182 und 3201 der Bayerischen Gartenakademie.
- **Kräuter:** Merkblatt 2166 der Bayerischen Gartenakademie zum Düngen, „Der Pillnitzer Kräutergarten“ und ein
  Gartentipp der Sächsischen Gartenakademie zu Schnitt und Frostschutz.
- **Rhabarber:** Infoschrift der Bayerischen Gartenakademie.
- **Grünspargel:** nur Ratgeberseiten von Gartenjournal. Ein Merkblatt dazu ließ sich nicht finden.

Die Merkblätter nennen meist nur Monat oder Anlass wie „nach der Ernte“. Der genaue Tag und die Frist, in der eine
verpasste Arbeit noch gezeigt wird, sind geschätzt, ebenso Mengen in Händen voll. Zur Roten Johannisbeere riet Beetzeit
früher zum Schnitt im Winter. Das Merkblatt empfiehlt die Zeit nach der Ernte, danach richtet es sich jetzt. Bei der
Heidelbeere steht der Schnitt nicht als Aufgabe da, weil er nur alle vier bis fünf Jahre nötig ist.

## Wie gut Hunger und Dünger belegt sind

Wie viel Nährstoffe eine Pflanze braucht, steht als `demand` bei der Pflanze, die Quelle dazu in
`src/domain/catalog/nutrientSources.ts`. 55 der 151 Pflanzen haben einen Beleg, die übrigen sind nach ähnlichen Pflanzen
geschätzt.

- **Einteilung:** zuerst Merkblatt 2202 der Bayerischen Gartenakademie, dann deren Broschüre „Düngung im Garten“ mit dem
  Stickstoffbedarf je Quadratmeter, dann die Stadt Innsbruck und der Verband Wohneigentum. Nicht immer sind sie sich
  einig: Kohlrabi steht im Merkblatt 2202 je nach Dünger bei „mittel“ oder „hoch“, Beetzeit nimmt „mittel“. Salate zum
  Pflücken zählt nur Innsbruck zu den genügsamen.
- **Mengen:** 3 Liter Kompost je Quadratmeter (Merkblatt 1204) und Hornmehl nach Merkblatt 2202: 50, 100 oder 150 g je
  Quadratmeter, bei hohem Bedarf auf zwei Gaben verteilt. Das sind Obergrenzen, so steht es auch in der Anleitung.
- **Termine:** Die zweite Gabe kommt laut Merkblatt drei bis vier Wochen nach dem Pflanzen, nach Ende August keine mehr.
  Kompost gibt es nur im Frühling. Die sechs Wochen nach dem Säen und das Ende für Kompost im Juni sind geschätzt.
- **Töpfe:** flüssiger Dünger alle zwei bis drei Wochen, nach der Stadt Innsbruck. Ab wann es im Topf nötig ist, ist
  geschätzt.
- **Reihenfolge:** Nach Hungrigem etwas Genügsames empfehlen Innsbruck und der Verband Wohneigentum. Der Verband nimmt
  Tomaten davon aus, Beetzeit nicht.
- **Hände voll** sind mit 40 g Hornmehl und einem Viertelliter Kompost gerechnet, das ist eine Schätzung.

## Wie gut die Obstbäume belegt sind

Die Daten stehen in `src/domain/catalog/fruitTrees.ts`. Gemessene Werte sind Mittel der Jahre 2016 bis 2023 aus den
[Beobachtungen des Deutschen
Wetterdienstes](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/fruit/)
(CC BY 4.0), ohne zweifelhafte Meldungen. Für jedes Jahr zählt der mittlere Tag aller Orte.

| Baum         | Blüte                      | Ernte                                                         |
| ------------ | -------------------------- | ------------------------------------------------------------- |
| Apfel        | gemessen                   | gemessen: frühe ab 31. Juli, späte ab 3. Oktober, Mitte davon |
| Birne        | gemessen                   | gemessen: frühe ab 27. August, späte ab 20. September         |
| Süßkirsche   | gemessen                   | gemessen                                                      |
| Sauerkirsche | gemessen                   | gemessen                                                      |
| Pflaume      | geschätzt wie Süßkirsche   | Merkblatt 3160, dazu Messwerte bis 1991                       |
| Pfirsich     | geschätzt                  | Merkblatt 3160: Anfang bis Mitte August                       |
| Aprikose     | Gartenjournal: März, April | Gartenjournal: Juli, August                                   |
| Quitte       | Merkblatt 3154             | Merkblatt 3154                                                |
| Walnuss      | Merkblatt 3191             | Merkblatt 3191                                                |

- **Zweiter Baum:** Merkblatt „Bestäubung im Obstgarten“ der bayerischen Obst- und Gartenbauvereine.
- **Schnitt:** Infoschrift 3164 der Bayerischen und „Schnitt von Apfelbäumen“ der Sächsischen Gartenakademie. Apfel und
  Birne im Spätwinter, Kirsche und Pflaume gleich nach der Ernte. Bei Pfirsich und Aprikose gibt es nur Ratgeberseiten.
- **Düngen:** Merkblatt 3201. Die Mengen sind die Mitte der dort genannten Spannen. Für Pfirsich und Aprikose gelten die
  Werte für Kirsche und Zwetschge, das ist eine Annahme.
- **Geschätzt** sind der genaue Tag für Schnitt und Düngung und wie lange eine Arbeit noch gezeigt wird.

Welche Sorte im Garten steht, weiß Beetzeit nicht. Deshalb erklärt die Anleitung, woran man reife Früchte erkennt.

## Wie gut Hecken und Bäume ohne Ernte belegt sind

- **Beerenhecken** übernehmen Pflege, Ernte und Quellen vom Strauch im Beet (`hedges.ts`).
- **Grüne Hecken:** Ende Juni nennt das Bezirksamt Charlottenburg-Wilmersdorf für den Sommerschnitt, bei Thuja auch das
  Gartenjournal. Liguster schneidet das Gartenjournal lieber im Februar und August, Kirschlorbeer im Juni oder September.
  Beetzeit bleibt bei einem Termin für alle und nennt den zweiten in der Anleitung. Für Hainbuche gibt es keine eigene
  Quelle, dort gelten die allgemeinen Angaben.
- **Gesetz:** Paragraf 39 des Bundesnaturschutzgesetzes erlaubt vom 1. März bis 30. September nur, den Zuwachs schonend zu
  kürzen. Die Länder können davon abweichen, das berücksichtigt Beetzeit nicht.
- **Korkenzieherweide:** nur Gartenjournal. Schnitt zwischen November und Ende Februar, im Garten alle drei bis fünf
  Jahre. An anderer Stelle nennt dieselbe Seite alle zwei Jahre, Beetzeit nimmt den selteneren Schnitt.
- **Trauerweide, Birke und Nadelbaum** haben keine Aufgaben, sondern nur einen Hinweis. Dass Birken im zeitigen Frühling
  bluten, steht bei [Utopia](https://utopia.de/ratgeber/baum-blutet-das-steckt-dahinter_282380/).

## Wie gut die Haltbarkeit von Samen belegt ist

Von 122 Pflanzen, die sich aus Samen ziehen lassen, haben 100 eine belegte Haltbarkeit. Fast alle Werte stammen aus
dem [Seed Viability Chart](https://ucanr.edu/sites/ucmgnevada/files/403269.pdf) der University of California Master
Gardeners, Feldsalat und Schwarzwurzel vom [Bundesverband der
Kleingartenvereine](https://www.gartenfreunde.de/gartenpraxis/gut-zu-wissen/so-lange-sind-gemuesesamen-haltbar/).
Sorten einer Art teilen sich einen Wert, zum Beispiel alle Kopfkohle.

Die Quellen widersprechen sich zum Teil: Bei Paprika nennt die Tabelle 2 bis 5 Jahre, der Bundesverband 4 bis 6.
Deshalb gilt der kürzeste Wert nur als „noch gut“ und nicht als Verfallsdatum. Dazwischen rät Beetzeit zum Test auf
feuchtem Küchenpapier nach
[ÖKO-TEST](https://www.oekotest.de/bauen-wohnen/Keimprobe-Kann-ich-Samen-vom-Vorjahr-noch-verwenden_13595_1.html).

Keine Angabe gibt es für Andenbeere (Physalis), Löffelkraut, Zuckerwurzel, Cardy (Gemüseartischocke), Kornblume, Dicke
Bohne, Inkarnatklee (für den Boden), Adzukibohne, Spargelbohne, Kichererbse, Perserklee (für den Boden), Sommerwicke
(für den Boden), Phacelia (für den Boden), Gartenmelde, Buchweizen (für den Boden), Winterportulak, Erdbeerspinat,
Sauerampfer, Pimpinelle, Neuseeländer Spinat, Eiskraut, Malabarspinat. Bei ihnen rät Beetzeit ab dem zweiten Jahr zum
Test.

## Wie gut die Sorten belegt sind

Name und Beschreibung der Gemüsesorten stammen aus dem Merkblatt 2103 „Gemüsesorten für den Freizeitgärtner“ der
[Bayerischen Gartenakademie](https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2103.pdf) von 2016. Harzfeuer
und Matina fehlen dort und kommen aus der Übersicht von
[Plantura](https://www.plantura.garden/gemuese/tomatensorten/tomatensorten-uebersicht). „Früh reif“ steht nur im Text:
Tage nennt das Merkblatt nicht, also rechnet Beetzeit mit denen der Pflanze.

Bei Kartoffeln gibt es mehr: Reifezeit und Kocheigenschaft nennt der
[Kartoffel-Ratgeber](https://kartoffel-ratgeber.de/daten-kartoffelsorten.html), nach eigener Angabe abgeglichen mit der
Sortenliste 2024 des Bundessortenamts. Diese selbst war beim Eintragen nicht abrufbar. Die Erntemonate je Reifezeit
stehen in der [Broschüre des Freistaats Sachsen](https://publikationen.sachsen.de/bdb/artikel/13766/documents/38377).
Die Tage bis zur Ernte (90, 110 und 130) sind die kürzesten Werte bei
[Hausgarten.net](https://www.hausgarten.net/kartoffelsorten-in-deutschland/).

Die Farbtöne im Bild sind nach der Beschreibung gewählt, nicht gemessen.

## Wie gut die Hilfe bei Problemen belegt ist

Die Ursachen in `troubles.ts` stützen sich vor allem auf zwei Merkblätter der Bayerischen Gartenakademie zu
Schadbildern an Gemüse und auf die Ratgeberseiten des Umweltbundesamts. Zu jeder Ursache steht die Quelle dabei. Ohne
Beleg sind vier: das Gelbwerden reifer Kartoffeln und Zwiebeln, hellgelbe alte Blätter bei Hunger, Kälte und zu enger
Stand. Dort steht „Erfahrungswerte“.

Empfohlen wird zuerst, was ohne Mittel geht. Die Gießmenge von 15 Litern je Quadratmeter und der Abstand von zwei Tagen
bei Hitze und fünf bei normalem Sommerwetter stammen aus dem Leitfaden zum Biogarten der Bayerischen Gartenakademie.
Nach wie vielen Tagen genau Wasser fehlt, hängt vom Boden ab. Deshalb steht das Nachfühlen an erster Stelle.

## Wie gut die Ratschläge vor einer Reise belegt sind

Die Texte stehen in `awayText.ts`. Erde abdecken, morgens gießen und lieber zu wenig als zu viel Wasser rät die
Bayerische Landesanstalt für Weinbau und Gartenbau ([Gießen im
Stadtgarten](https://www.lwg.bayern.de/mam/cms06/landespflege/dateien/lwg_ug_bewaesserung_bf.pdf)). Dort steht auch, dass
eine Bewässerung mit Uhr eine längere Abwesenheit möglich macht. Für alles andere haben wir keine Fachstelle gefunden, nur
Ratgeberseiten: gründlich gießen am Tag der Abreise und Töpfe in den Schatten stellen ([ZDFheute](https://www.zdfheute.de/ratgeber/pflanzen-urlaub-wasser-pflege-wohnung-balkon-garten-100.html)),
Unkraut entfernen, Reifes ernten, das Gewächshaus lüften und Schalen mit Wasser für höchstens eine Woche
([Utopia](https://utopia.de/ratgeber/4-tipps-damit-dein-garten-den-urlaub-ueberlebt_375274/)) und dass für wenige Tage
gründliches Gießen oft genügt
([Öko-Test](https://www.oekotest.de/bauen-wohnen/pflanzen-bewaessern-im-urlaub-mit-diesen-tricks-ueberleben-sie-die-ferien_11917_1.html)).

Wie oft und wie viel die Nachbarn gießen, rechnet Beetzeit wie sonst auch, siehe oben.

## Wie genau eine Pflanze beim Besuch von sich erzählt

Höhe und Tage bis zur Ernte stammen aus demselben Wachstumsmodell wie das 3D-Bild und sind **geschätzt**. Deshalb sagt die
Pflanze „ich glaube“ und „ungefähr“ und bittet darum, nachzumessen. Die Vergleiche, etwa mit einer Türklinke, sind runde
übliche Maße. Vor dem Pflücken und Probieren schickt sie Kinder immer zu einem Großen, denn nicht jeder Teil jeder Pflanze
ist essbar, und rohe Bohnen sind giftig.

## Wie gut das Aufheben der Ernte belegt ist

Die Angaben stehen in `keeping.ts`, jede mit Quelle. Von 129 essbaren Pflanzen ist bei 79 belegt, wie sie frisch
bleiben, bei 82, ob und wie man sie einfriert, und bei 17, ob sie sich trocknen lassen. Zu 27 gibt es nichts
Verlässliches, zum Beispiel zu Rettich, Meerrettich und Bärlauch. Das sagt Beetzeit dann auch.

- **Lagern:** [Verbraucherzentrale](https://www.verbraucherzentrale.de/wissen/lebensmittel/auswaehlen-zubereiten-aufbewahren/so-lagern-sie-obst-und-gemuese-optimal-58930),
  Wurzelgemüse und Süßkartoffel von der [Sächsischen
  Gartenakademie](https://www.gartenakademie.sachsen.de/download/Einlagerung_von_Wurzelgemuese.pdf), Kürbis von
  Dreschflegel.
- **Einfrieren:** Kochzeiten vom [National Center for Home Food
  Preservation](https://nchfp.uga.edu/how/freeze/freeze-general-information/blanching-times/) der University of Georgia.
  Verwandtes teilt sich einen Wert, zum Beispiel Spinat, Mangold und Grünkohl. Wo eine Zeit fehlt, rät Beetzeit, daraus
  eine Suppe zu kochen: Die lässt sich laut Universität für Bodenkultur Wien einfrieren.
- **Kräuter:** [Gesundheitsportal
  Österreich](https://www.gesundheit.gv.at/leben/ernaehrung/kraeuter-gewuerze/wissenswertes/kraeuter-trocknen.html).
- **Gläser und Öl:** Vor beidem warnt Beetzeit bei Gemüse und Kräutern, nach dem [Bundesinstitut für
  Risikobewertung](https://www.bfr.bund.de/fragen-und-antworten/thema/selten-aber-vermeidbar-fragen-und-antworten-zum-botulismus).
  Wie man Gemüse trotzdem sicher einkocht, erklärt es nicht.

**Die 45 Gerichte in `dishes.ts` haben keine Quelle.** Mengen, Backzeiten und Temperaturen sind Erfahrungswerte und
nicht nachgekocht. In der Oberfläche steht „keine geprüften Rezepte“.

## Wie viel früher es unter einem Schutz losgeht

Die Werte stehen in `src/domain/cover.ts`:

| Schutz                 | Verträgt etwas Frost | Verträgt keinen Frost | Frostempfindliches frühestens |
| ---------------------- | -------------------: | --------------------: | ----------------------------- |
| Vlies                  |         14 Tage eher |           7 Tage eher | 1. Mai                        |
| Frühbeet               |         21 Tage eher |          14 Tage eher | 25. April                     |
| Gewächshaus, ungeheizt |         28 Tage eher |          21 Tage eher | 15. April                     |

Die Bayerische Gartenakademie nennt für Vlies eine bis drei Wochen Vorsprung, für kleine Gewächshäuser Salat, Kohlrabi
und Radieschen ab Anfang März. Tomaten ab Mitte April im ungeheizten Folienhaus stammen aus einer [Auswertung der
Sächsischen Landesanstalt für Landwirtschaft](https://publikationen.sachsen.de/bdb/artikel/13886/documents/16237) für
Betriebe mit doppelter Folie. Alles dazwischen ist geschätzt, vor allem die Werte fürs Frühbeet. Vor März beginnt nichts
früher als im Freien. Kürbisgewächse bekommen keinen Vorsprung, weil ihnen schon kühle Nächte schaden. Dass ein Schutz
auch die Ernte im Herbst verlängert, rechnet Beetzeit nicht mit.

## Wie gut die Frostwarnung belegt ist

Gewarnt wird ab 3 Grad Lufttemperatur. In klaren, windstillen Nächten ist Frost am Boden laut
[daswetter.com](https://www.daswetter.com/nachrichten/pflanzen/bodenfrost-plusgrade-in-der-vorhersage-frost-im-beet.html)
schon bei drei bis fünf Grad möglich. Der kleinere Wert vermeidet Fehlalarme. Ob die Nacht klar wird, prüft Beetzeit
nicht, deshalb steht dort „kann“. Dieselbe Quelle nennt das Abdecken mit Vlies und den Platz an der Hauswand für Töpfe.

Welche Pflanzen keinen Frost vertragen, steht in `src/domain/catalog/frostTender.ts`. Genannt fanden wir Tomaten,
Paprika, Gurken, Zucchini, Bohnen, Auberginen, Chili, Kürbis und Basilikum, dazu Zinnie, Tagetes, Dahlie und
Sonnenblume, in allgemeinen Ratgebern, nicht in einem amtlichen Merkblatt. **Alles andere in der Liste ist
eingeschätzt**, meist weil es erst ab Mitte Mai hinausdarf und vor dem Winter abgeerntet ist. Ein Schutz über dem Beet
gilt nur bei Plusgraden als ausreichend, auch das ist eine Einschätzung.

Regen ersetzt das Gießen ab 15 Litern je Quadratmeter an zwei Tagen. Das ist die Menge, die Beetzeit auch zum Gießen
empfiehlt.

## Wie viel Sonne eine Pflanze braucht

Die Listen stehen in `src/domain/catalog/lightNeeds.ts`. Gezählt wird direkte Sonne am Tag:

| Stunden | Pflanzen                                                                          |
| ------: | --------------------------------------------------------------------------------- |
|       3 | Blattgemüse, Grünkohl, Minze, Sauerampfer, Bärlauch, Waldmeister, Beerensträucher |
|       4 | Wurzelgemüse, Kohl, Bohnen, Erbsen, Rhabarber, Erdbeere, mehrere Küchenkräuter    |
|       6 | alles andere, vor allem Tomate, Gurke, Paprika, Kürbis und Mittelmeerkräuter      |

Grundlage sind die [Universität von
Kalifornien](https://ucanr.edu/site/uc-master-gardeners-placer-county/article/growing-vegetables-less-6-hours-sun), die
[Iowa State University](https://yardandgarden.extension.iastate.edu/how-to/growing-edible-plants-shady-areas),
[ÖKO-TEST](https://www.oekotest.de/bauen-wohnen/Verschattete-Beete-Diese-beliebten-Pflanzen-gedeihen-auch-im-Schatten_14673_1.html)
mit Angaben des Bundeszentrums für Landwirtschaft und das
[Gartenjournal](https://www.gartenjournal.net/gemuesegarten-schatten). Kopfkohl, Rüben und einige Blattgemüse nennt
keine der Quellen einzeln, sie sind nach ihren nächsten Verwandten eingeordnet.

Die Werte sind Untergrenzen für eine lohnende Ernte. Mit weniger Sonne wächst alles langsamer, das rechnet Beetzeit
nicht mit. Unter Bäumen fehlen außerdem oft Wasser und Nährstoffe.

## Wie geprüft wird

`tests/referenceValues.ts` enthält die Werte aus den Quellen. `tests/referenceValues.test.ts` vergleicht den Katalog
damit:

- **Monate** müssen in dem liegen, was mindestens eine Quelle nennt.
- **Platz je Pflanze** darf höchstens um den Faktor 2 abweichen. Das 25-cm-Raster lässt keine genaueren Werte zu.
- **Tage bis zur Ernte** dürfen um 20 Prozent abweichen, die Höhe um 5 cm.
- **Erdtiefe** muss zwischen dem kleinsten und dem größten Wert der Quellen liegen (`tests/depthReferences.ts`).
- Ausnahmen stehen mit Begründung im Test. Derzeit gibt es eine: den Abstand beim Radicchio.

Wer einen Wert ändert, ändert ihn also zusammen mit seinem Beleg.

## Wo sich Quellen widersprechen

- **Dill:** Die Sächsische Gartenakademie sät ab April, die Bayerische nicht vor Mitte Mai. Der Katalog folgt April.
- **Rote Bete:** Aus den Terminen der Bayerischen Gartenakademie ergeben sich rund 80 Tage bis zur Ernte, „meine ernte“
  nennt 130. Der Katalog rechnet mit 85.
- **Radicchio:** 15 × 10 cm in Rheinland-Pfalz passen eher zu Schnittradicchio. Der Katalog rechnet mit 25 × 25 cm.
- **Erdtiefe:** Für Buschbohnen reichen laut Cornell 15 cm, die Universität von Kalifornien nennt 41 bis 46. Der Katalog
  rechnet mit 30. Bei Möhren sind es 20 gegen 30 cm, hier gilt der größere Wert. Kopfsalat kommt laut Cornell mit 10 cm
  aus, andere nennen bis zu 30, der Katalog 15.
- **Licht:** Die Iowa State University hält Salbei und Erdbeeren im lichten Schatten für möglich, laut ÖKO-TEST will
  Salbei Sonne, und Erdbeeren brauchen mehr Licht als anderes Beerenobst. Der Katalog gibt Salbei 6 Stunden, Erdbeeren 4.
- **Tomaten im Eimer:** Nach den Tiefentabellen brauchen Tomaten 40 cm. Die Universität Maryland hält für
  kleine Sorten 23 bis 25 cm für genug. Deshalb rechnet der Katalog bei Cocktailtomaten mit 30 cm, bei großen mit 40.

Viele Kulturdauern stammen allein aus dem Kalender von „meine ernte“. Das ist kein amtliches Merkblatt. Alle Zeiten
sind Mittelwerte: In rauen Lagen verschieben sie sich um Wochen.
