# Architektur

## Schichten

```text
app     verbindet alles, hält den Zustand
 ├─ ui      Regler, Seitenleiste, Plan (nur DOM)
 └─ scene   das Beet in 3D (nur three.js)
      └──── beide kennen nur ────┐
                              domain   Regeln und Pflanzen (reine Funktionen)
```

`domain` kennt weder Browser noch 3D, `ui` und `scene` kennen einander nicht. ESLint prüft das bei jedem Lauf
([eslint.config.js](../eslint.config.js)).

| Ordner          | Inhalt                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------- |
| `src/domain`    | Katalog, Nachbarschaft, Fruchtfolge, Wachstum, Gartenjahr, Sonnenstand, Naturuhr, Planer |
| `src/scene`     | Beet, Gartenstück, Kamera, Bodenschichten und die berechneten Pflanzenmodelle            |
| `src/ui`        | Bausteine der Oberfläche. Texte landen nie als HTML im Dokument                          |
| `src/app`       | Zustand, Wiedergabe, Beispielgarten, Start, Stylesheets                                  |
| `src/data`      | Berechnete Ortsdaten, erst beim Wählen eines Orts ausgelesen                             |
| `tools`         | Berechnet die Ortsdaten und packt das ZIP zum Weitergeben                                |
| `tests`         | Regeln, Katalog, Wachstum, Beispielgarten und Abgleich mit dem Pflanzplaner              |
| `tests/browser` | Bedient die gebaute Seite im echten Browser                                              |

## Entscheidungen

**Der Zustand liegt an einer Stelle.** `Store` hält Garten, Tag, Ansicht und Auswahl. Regler, Seitenleiste und Szene
werden daraus gezeichnet und melden Änderungen nur dorthin.

**`main.ts` verbindet nur.** `openingState.ts` liest, womit die Seite aufgeht. `navigating.ts` ändert, was zu sehen und
gewählt ist, `gardenEditor.ts` den Garten selbst. `flows.ts` stellt die Abläufe mit Dialogen zusammen, `views.ts`
zeichnet die Oberfläche aus dem Zustand.

**Der Garten ist unveränderlich.** Jede Änderung in `GardenEditor` erzeugt einen neuen Stand. Dadurch ist „Rückgängig“
nur eine Liste früherer Stände, und die Szene erkennt am Vergleich, welche Pflanzungen sie neu bauen muss.

**Ein Gartentag ist eine Zahl.** Tage werden über Jahre hinweg durchgezählt, mit 365 Tagen je Jahr. So lassen sich auch
Kulturen vergleichen, die über den Winter stehen. Der 29. Februar zählt als 28.

**Gespeichert wird lokal, gelesen wird misstrauisch.** Der Garten liegt als JSON im Browser. `gardenFile.ts` prüft beim
Laden jedes Feld, nach Themen aufgeteilt in `src/domain/file`. Unlesbares wird beiseitegelegt und nicht überschrieben.

**Jede Beetform ist ein Raster aus Erde und Nicht-Erde.** Ein Feld misst 25 cm. L, U und rund sind nur Vorlagen, die
Felder ein- und ausschalten (`bedShape.ts`). Planer, Nachbarn und Vorschläge brauchen deshalb keine Sonderfälle. Für die
Zeichnung läuft `bedOutline.ts` am Rand der Felder entlang, Rundes wird dabei wirklich rund. Welche Vorlage ein Beet
hat, wird nicht gespeichert, sondern am Raster erkannt. Rechteckige Beete kommen ohne Raster aus, ältere Sicherungen
bleiben dadurch lesbar.

**Eingetragen wird, was der Zollstock zeigt.** `bedMeasures.ts` rundet das Gemessene auf Felder, der Dialog sagt dazu,
womit der Plan rechnet. Teilen Steinreihen das Beet, gewinnt die benachbarte Feldzahl, bei der alle Stücke gleich groß
sind: 506 cm werden dann 21 Felder statt 20. Das gemessene Maß (`measuredCm`) wird nur gespeichert, wenn es von den
Feldern abweicht, und ist reine Anzeige. Alle Regeln rechnen mit Feldern.

**Pflanzsteine sind eine Zahl, kein zweites Raster.** Gespeichert wird nur, in wie viele Felder sie die Erde teilen
(`stoneFields`). Wo sie liegen, rechnet `plantingStones.ts` aus der Beetform aus: am Rand und in Reihen quer zur
längeren Seite. Ändert sich Größe oder Form, stimmen sie deshalb von selbst. Eine Pflanzung liegt ganz im Stein oder
ganz daneben, das prüft `fitsInBed` für alle. In den Stein darf, was mit 20 oder 25 cm Erde und wenig Nahrung auskommt
und kein ganzes Feld für sich braucht. Der Planer setzt Kräuter und Blumen lieber dorthin und Gemüse lieber daneben.

Die Sorte (`stoneKind`) ändert nur Tiefe und Aussehen: Schmale Steine sind ein Feld tief, große, runde und halbrunde
zwei. Geht die Länge nicht auf, füllen kleinere Steine den Rest. Zwischen runden Steinen reicht die Erde bis zur halben
Tiefe (`soilOutline`), und Pflanzen rücken aus den Ecken der Felder in den Ring (`stoneSoil.ts`).

**Ein Topf ist ein Beet mit drei Eigenheiten.** Er heißt `kind: 'pot'` und nutzt sonst alles, was Beete schon können.
Seine Erde wird jedes Jahr erneuert, deshalb entfällt die Anbaupause (`soilIssues` in `rotation.ts`). Große Pflanzen
wachsen über den Rand und kommen mit 50 × 50 cm aus (`sideIn` in `garden.ts`). Und die Anleitungen sprechen von Loch und
Gemüseerde statt vom Harken.

**Töpfe stehen zusammen, Beete für sich.** `bedGroup.ts` sagt, was gemeinsam im Bild steht. Danach richten sich
3D-Ansicht, Zeitleiste und Aufgaben, der Plan zeigt nur den gewählten Topf. In der Szene ist jedes Gefäß ein eigener
`BedStand`, ein einzelnes Beet ist darum nur eine Gruppe mit einem Mitglied. `bedStands.ts` stellt sie auf,
`GardenScene` kümmert sich um Kamera, Licht und Boden. `arrangement.ts` verteilt die Töpfe auf gleich lange Reihen,
große nach hinten. Es zählt nur das Gefäß, nicht was darin wächst. So wandert kein Topf, wenn sich der Plan ändert.

**Ein Schutz gehört zum Beet, nicht zur Pflanze.** Wer ein Gewächshaus einträgt, muss nichts weiter wissen.
`schedule.ts` bekommt mit der Region auch den Schutz und zieht damit den frühesten Tag vor, das Ende bleibt. Ändert sich
der Schutz, rückt `followCover.ts` Geplantes nach. Fällt er weg, wartet nur, was sonst erfrieren könnte. Das Verschieben
selbst teilt es sich mit der Naturuhr (`movePlanned.ts`).

**Hilfe beginnt beim Sehen, nicht beim Wissen.** `troubles.ts` ist nach dem geordnet, was man an der Pflanze sieht,
nicht nach Krankheiten. Ursachen, die keine der eigenen Pflanzen treffen, blendet `troubleshooting.ts` aus. Fachwörter
stehen in einem eigenen Feld und erscheinen nur als Suchwort für den Laden. Ein Test hält sie aus allen anderen Texten.

**Die Küche trennt Ideen von Belegtem.** `kitchen.ts` sagt, was an einem Tag reif ist, und sucht dazu Gerichte aus
`dishes.ts`. Die sind Erfahrung, und so steht es auch da. Wie man etwas aufhebt, steht in `keeping.ts` nur mit Quelle,
denn falsch Eingemachtes kann krank machen. Jedes Gericht zeigt die Warnungen seiner Zutaten aus `handling.ts`. Die
Hauptzutat muss reif sein, alles andere darf fehlen. Sorten heißen wie ihre Pflanze, Eigenes behält seinen Namen. Aus
„Heute“ heraus gilt der wirkliche Tag, aus der Seitenleiste der gezeigte.

**Wer wegfährt, rechnet vom Tag der Rückkehr aus.** `absence.ts` fragt `catchUp.ts`, was an diesem Tag noch geht. Daraus
folgt, was warten kann und was vorher sein muss. Beim Gießen zählt der wärmste Teil der Reise, denn lieber fühlen die
Nachbarn einmal zu oft nach. Was erst während der Reise gesät würde, zählt nicht mit, denn das tut niemand. Der Zettel
(`ui/print/neighbourSheets.ts`) ist für Leute gedacht, die den Garten nicht kennen. Reisetage speichert Beetzeit nicht,
und für die Telefonnummer gibt es nur eine leere Linie: Beides könnte sonst mit einem verschenkten Garten in fremde
Hände geraten.

**Ein Name gehört zur Pflanzung, nicht zum Kind.** `Planting.nickname` ist das einzige neue Feld. Nach dem Namen des
Kindes fragt Beetzeit nicht, denn der ginge mit einem verschenkten Garten mit, so wie der Name der Pflanze. Was sie beim
Besuch erzählt, rechnet `plantFriend.ts` aus dem wirklichen Tag und dem Wachstumsmodell aus, `ui/visitText.ts` macht
daraus Sätze. Ein kopiertes Beet und der Plan fürs nächste Jahr bekommen neue Pflanzen, deshalb fehlt dort der Name. Das
Schild im 3D-Bild (`nameTag.ts`) liegt immer vor den Blättern, sonst wäre es den halben Sommer lang verdeckt.

**Das nächste Jahr ist ein Umzug, kein neuer Plan.** `nextYear.ts` übernimmt Pflanzen, Größe und Termine und sucht nur
den Platz neu (`findFixedSpot` in `placement.ts`), über alle Beete hinweg. Wer zuerst wählt, nimmt anderen etwas weg.
Deshalb probiert es mehrere Reihenfolgen und behält die, bei der am wenigsten fehlt, gemessen in Platz mal Zeit. Erst
wenn eine Fläche nirgends hinpasst, wird sie geteilt oder später gesetzt. Müden Boden nimmt es nie, sondern sagt, was
fehlt und ab wann es wieder geht. Töpfe bleiben, wie sie sind.

**Gedruckt wird die Vorschau.** `ui/print` baut die Seiten als gewöhnliches HTML. Beim Drucken kommt eine Kopie davon
neben die Anwendung, und das Stylesheet blendet alles andere aus. Denn ein Dialog lässt sich nicht über mehrere Seiten
drucken. Eine PDF-Bibliothek ist dadurch unnötig: „Als PDF speichern“ kann jeder Browser selbst. Wie viele Bilder ein
Beet braucht, rechnet `pictureDays` in `yearPlan.ts` aus: so wenige wie möglich, aber jede Pflanzung ist einmal zu
sehen.

**Die Einkaufsliste kennt nur, was noch fehlt.** `shopping.ts` lässt Abgehaktes weg und fragt bei Verpasstem
`catchUp.ts`, ob es noch lohnt. Samen halten sich und stehen einmal auf der Liste. Junge Pflanzen welken, deshalb wird
nur zusammengefasst, was in derselben Woche in die Erde kommt.

**Der Samenvorrat hat drei Stufen statt eines Ablaufdatums.** Die Quellen nennen Spannen, keine festen Jahre
(`catalog/seedLife.ts`). `seeds.ts` macht daraus: bis zum kürzesten Wert gut, bis zum längsten testen, danach zu alt.
Ohne Angabe zur Pflanze wird ab dem zweiten Jahr der Test empfohlen. Die Einkaufsliste nimmt erst frische, dann ältere
Samen. Beetzeit zählt nicht mit, wie viel beim Säen verbraucht wird: Das wüsste niemand genau, also löscht man leere
Tüten selbst.

**Flache Erde ist eine Regel, kein Hinweis.** `soilDepth.ts` vergleicht die Tiefe des Beets mit `catalog/soilNeeds.ts`.
Vorschläge und Planer fragen dort nach, bevor sie einen Platz suchen. Was schon eingetragen ist, bleibt aber stehen und
bekommt nur einen Hinweis: Der Garten draußen ist, wie er ist. Fehlt die Angabe, reicht die Erde für alles.

**Die fertige App ist eine einzige Datei.** Sie soll sich ohne Installation und ohne Server per Doppelklick öffnen
lassen. Browser verweigern einer Seite von der Festplatte aber, Programmteile nachzuladen. `tools/singleFile.ts` packt
deshalb Programm, Schriften und Ortsdaten in `Beetzeit.html`, gut 2 MB groß.

**Der Weg aufs Handy ist ein Zusatz.** `tools/zip/handy.ps1` zeigt im eigenen WLAN genau eine Datei, Beetzeit selbst.
Vom Garten weiß es nichts, der kommt als Sicherungsdatei aufs Handy. PowerShell bringt jedes Windows mit, es muss also
nichts installiert werden. Am Computer braucht das niemand.

**Auf dem Handy ist jedes Feld im Plan mindestens 30 px groß.** Lange Beete machen die Bühne höher, breite bekommen
Knöpfe zum Verschieben (`planPanning.ts`), weil der Finger im Beet schon Flächen aufzieht.

**Die Bedienung liegt über dem Bild.** Auf großen Bildschirmen füllt die Szene das ganze Fenster, Regler und
Seitenleiste schweben als Karten darüber. Wie viel sie verdecken, steht nur im Stylesheet, als Innenabstand von
`.canvas-host`. `CameraRig` bekommt daraus die freie Fläche, `framing.ts` rückt den Garten hinein. Den Farbton der
Jahreszeit setzt `stage.ts` als `--season`, alle Hintergründe leiten sich davon ab.

**Pflanzen entstehen im Code.** 16 Wuchsformen decken den ganzen Katalog ab. Eine neue Pflanze braucht nur Daten, kein
Modell. Das spart Ladezeit und Lizenzfragen.

**Bekannte Sorten drängen sich nicht auf.** Sie sind wie eigene Pflanzen Abweichungen von einer Katalogpflanze
(`catalog/varieties.ts`, zusammengesetzt von `derivePlant.ts`). In der Pflanzenliste erscheinen sie erst beim Suchen und
im Planer gar nicht, denn wer sie nicht kennt, soll nicht zwischen acht Tomaten wählen müssen. Jede Pflanzung lässt sich
später auf eine Sorte umstellen.

**Eine eigene Pflanze ist eine Katalogpflanze mit Abweichungen.** Gespeichert wird nur, was anders ist als bei der
Grundlage (`ownPlants.ts`). Daraus entsteht eine vollständige Pflanze, die Vorschläge, Planer und 3D-Bild wie jede
andere behandeln. Nachbarn, Handgriffe und Erdtiefe schlägt `kindOf` bei der Grundlage nach. Wer sie ändert, erzeugt
eine neue Kennung. Deshalb zeigt jeder frühere Stand beim Rückgängigmachen noch die alte Fassung.

**„Heute“ gilt für den wirklichen Tag und den ganzen Garten.** Alle anderen Ansichten zeigen ein Beet am gewählten Tag.
Draußen zählt beides nicht, deshalb rechnet `today.ts` in `domain` immer mit dem echten Datum und allen Beeten. Vorn
steht, was in den nächsten sieben Tagen verfällt, dann was für heute geplant ist. Wofür es zu früh oder zu spät ist,
fehlt hier und steht weiter in der Seitenleiste. „Heute“ ist ein Zustand (`isTodayOpen`) und kein Dialog: Es liegt über
den anderen Teilen, die so lange `inert` sind, und die Meldung mit „Rückgängig“ bleibt erreichbar. Abgehaktes rutscht
nach „Geschafft“ und bleibt dort, bis man die Ansicht schließt. Weil eine gezeigte Aufgabe dadurch älter sein kann als
der Garten, holt `GardenEditor` vor dem Abhaken den jetzigen Stand (`refreshed`). `todayAddress.ts` hält die Adresse
gleich (`#heute`), damit die Zurück-Taste hinausführt und die Ansicht ein Neuladen übersteht. Insekten und Schnee ruhen
so lange, das schont den Akku.

**Ein verschenkter Garten ist Beetzeit mit Inhalt.** Programm und Garten stecken zusammen in einer HTML-Datei, denn nur
so braucht der Beschenkte nichts weiter, auch nicht in vielen Jahren. `ownPage.ts` setzt die Datei aus der laufenden
Seite zusammen, weil eine Seite von der Festplatte nichts nachladen darf. Was dazugehört, markiert `singleFile.ts` beim
Bauen mit `data-beetzeit`, damit nichts von Browser-Erweiterungen mitwandert. `gift.ts` zählt einzeln auf, was mitgeht.
Ein neues Feld im Garten bleibt also zu Hause, bis es jemand dort einträgt.

Jedes Geschenk hat eine Kennung und darunter seinen eigenen Speicher (`storageName`). Chrome teilt den Speicher zwischen
allen Dateien auf der Festplatte, ohne die Kennung überschriebe ein Geschenk den Garten, den jemand schon hat. Dadurch
braucht es auch keine Rückfrage. Solange nichts geändert ist, kommt der Garten aus der Datei. „Sicherung laden“ liest
auch Geschenke, so zieht ein alter Garten in ein neues Beetzeit um.

**Wissen gehört zum Ort, nicht zur Person.** Notizen (`gardenNotes.ts`) haben anders als das Tagebuch kein Datum. Sie gehen
beim Verschenken immer mit und bekommen dabei den Namen dessen, der sie schrieb. Ein Name, der schon dasteht, bleibt.

**Vorgelesen wird, was dasteht, und nur mit einer Stimme vom Gerät.** `readAloud.ts` nimmt die Texte aus der Ansicht, so
kann Gesprochenes nie vom Gezeigten abweichen. Maße spricht `spokenText.ts` aus. Die Browser bringen auch Stimmen mit,
die den Text an einen Dienst im Internet schicken (`localService` ist dann falsch). Die lässt `speech.ts` liegen. Gibt es
keine deutsche Stimme auf dem Gerät, fehlt der Knopf.

**Erst der Appetit, dann die Maße.** `newBedDialog.ts` fragt beim Anlegen zuerst, was jemand gern isst, und dann nach
der Größe. Rand, Erdtiefe, Schutz, Form und Name sind eingeklappt, denn meistens stimmt schon, was dasteht. Beet und
Plan sind im `GardenEditor` ein Schritt, auch beim Rückgängigmachen. Passt alles hinein, läuft sofort der Film. Die
Übersicht mit „So anlegen“ kommt nur, wenn etwas nicht passt, denn nur dann gibt es etwas zu entscheiden. Gerechnet
wird vorher mit `withNewBed`, also schon ohne Haus und Bäume des Beispiels. Wer lieber selbst pflanzt, bekommt ein
leeres Beet.

**Der Film ist ein Zustand, keine zweite Szene.** Nach einem neuen Plan zeigt `presenting.ts` das Beet einmal im
Zeitraffer, ebenso jederzeit über „Film ansehen“. Wann welcher Tag zu sehen ist und wovon ein Satz erzählt, entscheidet
`yearFilm.ts` in `domain`: Bei der ersten Pflanze und jeder ersten Ernte verweilt er, über ein leeres Beet eilt er, und
vom Winter spult er zurück zu dem Tag, an dem am meisten wächst. Im Zustand steht nur, wie weit er ist. Daraus stellt
`filmCamera.ts` die Kamera auf und `filmLook` das Licht. Das Fenster darüber ist durchsichtig, und solange es offen ist,
blendet `film.css` alle Bedienfelder aus. Beim Umplanen läuft der Film nicht, denn dort probiert man oft mehreres
nacheinander. Wer weniger Bewegung möchte, sieht ruhige Bilder von einer festen Stelle, und gezeichnet wird
nur beim Wechsel. Ohne 3D entfällt er. Wo der Rechner nicht mitkommt, nimmt `filmSharpness.ts` in Stufen Auflösung weg,
damit der Film flüssig bleibt und überall gleich lang dauert. Steht die Seite
fast still, sinkt sie sofort ganz. Das Schlussbild ist wieder scharf und steht still, auch die Insekten: Die
Rechenzeit gehört dann der Schlusskarte und ihren Knöpfen.

**Gezeichnet wird nur bei Bedarf und ein Bild nach dem anderen.** `drawingQueue.ts` wartet, bis die Grafik das vorige
Bild fertig hat. Sonst nähme der Browser weiter Aufträge an, sie stauten sich, und Klicks kämen sekundenlang nicht an.
Jede Pflanzung braucht höchstens vier Zeichenaufrufe, weil gleiche Pflanzen als
Instanzen gezeichnet werden. Bienen, Laub und Schnee (`scene/life`) brauchen dagegen laufend neue Bilder. Dafür genügen
30 je Sekunde, und die Schatten werden dabei nicht neu gerechnet. Ruckelt es, bleibt das Leben für diesen Besuch aus.
Dasselbe gilt im Bodengedächtnis, im Plan, auf Wunsch unter „Mein Garten“ und wenn das Gerät weniger Bewegung verlangt.

**Die Jahreszeit im Bild folgt der Naturuhr.** `lifeAt.ts` rechnet aus Region und Tag, wie viel gerade fliegt oder
fällt. Insekten steuern offene Blüten an. Laub verlieren Dauerkulturen, die nicht als immergrün eingetragen sind
(`growth.ts`): Stauden ziehen sich zurück, bei Sträuchern bleiben die Äste stehen.

Im Bild des ganzen Gartens gilt dasselbe. Weil die Kamera dort weiter weg ist, zeichnet `scene/life` alles größer und
dichter (`scaleOn`). Laub und Blütenblätter fallen von den Bäumen, die sie verlieren. Schnee bleibt auf Dächern und
Hecken liegen: Jedes Modell sagt über `topAt`, wie hoch es an einer Stelle ist, und wird über `setSnow` weiß.

**Ohne 3D bleibt alles Wichtige nutzbar.** Die Szene wird nachgeladen. Kann der Browser kein WebGL, übernimmt der Plan
von oben. Er lässt sich auch mit der Tastatur bedienen.

**Die Regeln stimmen mit dem Pflanzplaner überein.** Sie stammen aus einem Python-Projekt, das im Familienbetrieb
läuft. `tests/parity.test.ts` vergleicht alle Nachbarschaften von dessen 41 Pflanzen und 108 Fruchtfolgefälle.

**Der fertige Plan entsteht nach Regeln, ohne KI.** `planner.ts` nimmt sich die Wünsche reihum vor, `placement.ts` sucht
für jeden die beste freie Stelle. Fruchtfolge und freier Platz sind Pflicht. Nachbarn, Licht und lange Ernte geben
Punkte. Der Planer probiert zusammenhängende und verteilte Flächen und nimmt die ruhigste Aufteilung, bei der alle
Wünsche Platz haben und sich vertragen. Gleiche Wünsche ergeben immer den gleichen Plan. Die Tests prüfen die Regeln an
vielen Beeten statt an einem festen Ergebnis.

**Hunger verteilt sich über die Jahre, nicht über das Beet.** Jede Pflanze trägt ihren Nährstoffbedarf (`demand`), belegt in
`catalog/nutrientSources.ts`. `hunger.ts` gibt Minuspunkte, wenn Hungriges dorthin soll, wo im Vorjahr schon Hungriges
stand, und wenn es direkt neben Genügsamem steht. Zwei Hungrige nebeneinander sind in Ordnung: Die Quellen raten sogar,
sie zusammen zu setzen, weil sich so gezielt düngen lässt. Pflicht ist beides nicht, sonst fielen in kleinen Beeten
Wünsche weg. Stattdessen sagt die Seitenleiste, wo besonders gut gedüngt werden muss.

**Eine Beet-Idee ist nur eine Wunschliste.** `catalog/bedIdeas.ts` nennt Pflanzen, keine Plätze. Verteilt werden sie vom
Planer, deshalb passt jede Idee in jede Beetform. Die Auswahl ist unsere eigene. Ein Test prüft, dass jede Idee in ein
übliches Beet passt und sich darin verträgt.

**Die gewünschte Erntezeit verschiebt den Beginn, nicht die Ernte.** `harvestSeasons.ts` kennt vier Zeiten, in denen die
Ernte beginnen kann. `schedule.ts` rechnet von dort um die übliche Dauer bis zur Ernte zurück und bleibt dabei in der
Pflanzzeit des Katalogs. Was dann nicht reif würde, blendet die Auswahl aus. Der Wunsch gilt nur für die gewählten
Pflanzen: Davor und danach füllt der Planer die Lücken wie immer, damit kein Beet monatelang leer steht.

**Neu geplant wird nur, was noch nicht in der Erde ist.** `replan.ts` nimmt aus dem gezeigten Jahr alles heraus, dessen
Beginn nicht vorbei und nicht abgehakt ist. Der Planer rechnet, als gäbe es diese Pflanzungen nicht. Entfernt werden sie
erst zusammen mit dem neuen Plan, in einem Schritt.

**Ein kopiertes Beet hat keine Vergangenheit.** `copyBed.ts` übernimmt, was in diesem Jahr oder später wächst. Frühere
Jahre bleiben beim alten Beet, sonst warnte die Fruchtfolge vor Pflanzen, die dort nie standen.

**Das gespeicherte Bild kommt aus der Szene, die Karte darum aus `app`.** `GardenScene.takePicture` zeichnet noch einmal
und schneidet weg, was hinter den Bedienfeldern liegt. `pictureSaving.ts` legt die Farbe der Jahreszeit dahinter und
schreibt Name und Datum darunter.

**Die Naturuhr rechnet mit Beobachtungen, nicht mit Wetter.** Der Deutsche Wetterdienst sammelt, wann an welchem Ort
Hasel, Forsythie oder Apfel blühen. Mehr dazu in [NATURUHR.md](NATURUHR.md). Der Katalog nennt Monate für ganz
Deutschland, `region.ts` verschiebt sie um die Tage, die ein Ort vor- oder nachgeht. „Deutschland“ ist dabei selbst eine
Region ohne Abweichung, deshalb braucht es nirgends einen Sonderfall.

**Vorwissen ist nie Voraussetzung.** Wer keine Pflanzen kennt, stellt nur den Ort ein und bekommt normale Daten. Rund um
drei Zeitpunkte im Frühling stellt Beetzeit eine freiwillige Frage wie „Blühen die Apfelbäume schon weiß und rosa?“. Ein
Ja stellt die Naturuhr für dieses Jahr nach (`seasonReports.ts`) und rückt Geplantes mit (`followNature.ts`).

**Die Führung ist ein Angebot und sperrt nichts.** Sie startet nur auf Wunsch. `ui/tour.ts` zeigt eine Karte neben dem,
was sie erklärt, `touring.ts` kennt die Schritte. Die Seite bleibt bedienbar, denn man lernt beim Ausprobieren. Aus
demselben Grund bleibt die Einladung zum eigenen Beet stehen, solange nur das Beispiel da ist, auch wenn darin schon
etwas geändert wurde.

**Anleitungen entstehen aus Bausteinen.** `catalog/handling.ts` hält je Pflanze fest, womit sie anfängt, wie tief sie in
die Erde kommt und woran man die Reife erkennt. `guide.ts` macht daraus mit Fläche und Datum der eigenen Pflanzung die
Schritte. So stehen die üblichen Handgriffe nur einmal im Code.

**Haken hängen an der Pflanzung.** Aufgaben werden nicht gespeichert, sondern aus den Pflanzungen berechnet. Gemerkt
wird je Pflanzung nur, was in welchem Jahr erledigt ist. So wandert ein Haken mit, wenn sich ein Termin verschiebt, und
verschwindet mit der Pflanzung. Was als verpasst gilt, entscheidet `progress.ts`.

**Pflege steht im Katalog, eigene Aufgaben stehen im Garten.** `catalog/care.ts` nennt je mehrjähriger Pflanze Termin,
Frist und Handgriffe, `care.ts` macht daraus Aufgaben wie jede andere. Verpasste Pflege verschwindet mit ihrer Frist von
selbst, denn ein Strauch lässt sich nicht im Winter nachträglich im Frühling düngen. Eigene Aufgaben (`ownTasks.ts`)
speichern nur den ersten Tag und die Wiederholung, die einzelnen Termine werden berechnet. Verpasst ist davon immer nur
der letzte, damit sich nach dem Urlaub nichts stapelt. `Chore` (`chores.ts`) fasst alle Aufgaben zusammen, darauf bauen
Liste, Ausdruck und Kalenderdatei.

**Gedüngt wird Gemüse in höchstens zwei Schritten.** `feeding.ts` rechnet aus Hunger, Fläche und Datum, was in die Erde
kommt. Der erste Dünger steht in der Anleitung zum Säen und Pflanzen, denn da ist die Erde ohnehin offen. Nur Hungriges
bekommt danach die Aufgabe „düngen“, im Beet mit Hornmehl, im Topf flüssig. Mehr als eine solche Aufgabe je Jahr gibt es
nicht, weil Haken nach Art und Jahr gemerkt werden. `fertiliser.ts` zählt beides für die Einkaufsliste zusammen.

**Bäume und Hecken stehen im Gartenplan, nicht im Beet.** Ein Baum oder eine Hecke im Plan (`SiteThing`) kann eine Art
haben. Dann macht `woodyPlants.ts` aus dem Katalog die Arbeiten des Jahres, und die Haken stehen wie bei Pflanzungen an
der Sache selbst. Eine eigene Art Pflanzung wäre falsch: Ein Baum belegt keine Felder, hat keine Fruchtfolge und bleibt
für immer. Im 3D-Bild blüht er zur mittleren Zeit in Deutschland, so wie sich auch das Laub nicht nach dem Ort richtet.

Obstbäume, Bäume ohne Ernte und Hecken haben je eine Datei im Katalog, `WOODY_PLANTS` fasst sie zusammen. Beerenhecken
schreiben nichts ab: `hedges.ts` nimmt Pflege, Ernte und Quellen vom Strauch im Beet. Wie etwas aussieht, weiß nur die
3D-Schicht: `woodyLook.ts` ordnet jeder Art Wuchs, Rinde und Laub zu, `treeHabits.ts` lässt daraus Äste wachsen. Früher
hieß das gespeicherte Feld `fruit`, alte Sicherungen werden weiter gelesen.

**Der Garten kennt den Platz jedes Beets, muss es aber nicht.** `layoutOf` (`site.ts`) macht aus dem Garten immer eine
vollständige Anordnung: Wo ein Platz fehlt oder nicht mehr passt, sucht es einen freien. Ein neues oder vergrößertes
Beet braucht deshalb keinen eigenen Ablauf, und Gärten aus älteren Sicherungen funktionieren ohne Umwandlung. Editor und
3D-Bild lesen dieselbe Anordnung.

**Schatten wird gerechnet, nicht aus dem Bild gelesen.** `shade.ts` verfolgt von jedem Beet aus gedachte Strahlen zur
Sonne, alle halbe Stunde an einem Tag je Monat von April bis September. Häuser, Hecken und Zäune sind dabei Quader,
Baumkronen Ellipsoide. Das 3D-Bild baut seine Kronen im selben Raum auf, damit Zahl und Bild zusammenpassen. Das
Ergebnis wird je Beet gemerkt, weil der Planer für jede Pflanze danach fragt.

**Verpasstes folgt denselben Regeln wie neue Vorschläge.** Ob eine Aufgabe noch geht, berechnet `catchUp.ts` aus
Pflanzzeit, Dauer bis zur Ernte und der nächsten Pflanze am selben Platz. Die Grenzen dafür kommen aus `schedule.ts`,
damit Beetzeit nie zu etwas rät, das es selbst nicht vorschlagen würde.

**Erinnern kann der Kalender besser.** Eine Seite, die niemand geöffnet hat, kann nicht erinnern. Deshalb schreibt
`calendarFile.ts` die offenen Aufgaben als iCalendar-Datei. Jeder Termin enthält die Anleitung, denn im Garten ist meist
nur das Handy dabei. Seine Kennung bleibt gleich, solange die Pflanzung dieselbe ist.

**Tagebuchtexte im Garten, Fotos daneben.** Einträge gehören zum Garten, damit Rückgängig, Speichern und Sichern ohne
eigenen Weg auskommen. Fotos sind dafür zu groß: Sie liegen verkleinert in einer eigenen Datenbank im Browser
(`photoStore.ts`, IndexedDB), der Eintrag kennt nur ihre Kennung. Beim Verkleinern fallen Aufnahmeort und Kameradaten
weg. Fotos gelöschter Einträge verschwinden erst beim nächsten Start, sonst fehlten sie nach „Rückgängig“. Die
Sicherungsdatei enthält beides, und beim Laden kommt nichts in die Seite, was kein JPEG ist.

**Ort und Antworten liegen getrennt vom Garten.** Wer seine Sicherungsdatei weitergibt, verrät damit nicht, wo er wohnt.

**Das Wetter ist die einzige Verbindung nach draußen, und nur auf Wunsch.** `weatherReporting.ts` fragt Open-Meteo erst,
nachdem jemand gelesen hat, was dabei hinausgeht. Gesendet wird nie der eigene Ort, sondern der nächste Beobachtungsort,
auf ein Zehntel Grad und 50 Höhenmeter gerundet. Die Antwort wird geprüft wie eine fremde Datei. Kommt keine, steht das
in einem Satz da, und alles andere läuft weiter. `weather.ts` macht aus der Vorhersage nur zwei Aussagen: was vor Frost
zu schützen ist und ob der Regen einmal Gießen ersetzt.

**Oberfläche und Speichern werden an der gebauten Datei getestet.** `tests/browser` öffnet sie über `file://`, wie nach
einem Doppelklick, und bedient sie mit Maus, Finger und Tastatur. `gardenPage.ts` beschreibt die Handgriffe und lässt
jeden Test scheitern, bei dem ein Fehler in der Konsole steht oder etwas aus dem Netz geladen wird. Nur der Test zum
Wetter stellt dessen Antwort nach. Bei 375 px darf nichts über den Rand ragen. Die 3D-Bilder selbst werden nicht
verglichen, sie sehen je nach Grafikkarte etwas anders aus.

Auf GitHub laufen dieselben Tests auch in Firefox und WebKit (`playwright.andere.config.ts`), und das fertige ZIP wird
unter Windows entpackt und mit `Handy.cmd` gestartet (`tests/windows`).

**Der Katalog wird gegen seine Quellen getestet.** Die Werte aus den Merkblättern liegen als Tabelle bei den Tests.
Weicht der Katalog zu weit ab, schlägt der Test an. Mehr in [PFLANZENDATEN.md](PFLANZENDATEN.md).

## Bekannte Grenzen

- Termine im eigenen Kalender sind eine Kopie. Wer den Plan ändert, muss sie neu laden. Ob und wann erinnert wird,
  entscheidet am Ende das Kalenderprogramm.
- Fotos im Format der iPhones (HEIC) kann nur Safari lesen. Andere Browser sagen das und bitten um JPG oder PNG.
- Kein Abgleich zwischen Geräten, nur die Sicherungsdatei. Der Garten gehört zu dem Browser, in dem er angelegt wurde.
- Ein Geschenk ist eine HTML-Datei. Manche Mailprogramme blockieren so etwas, und auf dem Handy ist das Öffnen nicht
  geprüft. Was der Beschenkte ändert, steht nur in seinem Browser, nicht in der Datei.
- Beim Öffnen eines Geschenks steht in der Konsole von Safari ein Hinweis zu `ResizeObserver`. Die Ursache ist nicht
  geklärt. Zu sehen ist nichts, und die Browsertests übergehen genau diesen Hinweis.
- Gedacht für PC und Laptop. Aufs Handy kommt Beetzeit nur über das eigene WLAN, solange der Computer läuft, und bisher
  nur mit Windows. Ändert sich die Adresse des Computers, hält der Browser des Handys das für eine neue Seite.
- Terminvorschläge kennen das langjährige Mittel der Region, aber nicht das Wetter dieses Jahres. Der Deutsche
  Wetterdienst erlaubt Browsern keinen direkten Abruf, dafür bräuchte es einen Server oder einen täglichen Lauf. Nur wer
  die freiwillige Frage beantwortet, bekommt Termine für das laufende Jahr.
- Der fertige Plan ist ein guter Vorschlag, nicht der bestmögliche. Er setzt Pflanze für Pflanze und stellt danach
  nichts mehr um. Die Mengen richten sich nach dem Platz, nicht nach dem Bedarf eines Haushalts.
- Die Sonnenstunden gelten für Sommertage ohne Wolken und für die Mitte Deutschlands. Hänge, Nachbarhäuser, die niemand
  einträgt, und der Schatten der Pflanzen aufeinander fehlen. Im Bild eines einzelnen Beets ist es immer 10 Uhr
  nach dem Sonnenstand, ohne Schatten von Haus und Bäumen.
- Haus, Bäume und Beete stehen immer gerade nach Norden ausgerichtet. Schräg stellen lassen sie sich nicht.
- Gewarnt wird nur, wenn Beetzeit offen ist. Die Vorhersage gilt für die Gegend, nicht für eine kalte Senke im eigenen
  Garten. Beete im Schatten eines Dachs erkennt der Hinweis auf Regen nicht.
- Das Licht im Film ist inszeniert: Die Sonne steht immer seitlich, im Sommer wärmer und kräftiger als sonst. Über
  Sonne und Schatten im eigenen Garten sagt nur die Ansicht „Garten“ etwas aus.
- Wachstum folgt Richtwerten, nicht dem Wetter. Auch Schnee und Hitze im Bild sind Schmuck, keine Vorhersage.
- Eigene Pflanzen gleichen im 3D-Bild ihrer Grundlage. Ändern lassen sich Höhe und Farbe, nicht die Wuchsform.
- Beerensträucher rechnen wie alles andere im Beet mit 25-cm-Feldern. Bäume und Hecken stehen im Gartenplan: Sie haben
  Termine und Früchte, aber Beetzeit prüft nicht, ob ihr Platz passt.
- Der Schatten kennt nur eine runde Krone. Ein Nadelbaum ist im Bild schmaler, sein Schatten wird also etwas zu groß
  berechnet. Dass ein kahler Baum im Winter Licht durchlässt, spielt keine Rolle: Gerechnet wird von April bis
  September.
- Runde Beete werden beim Planen in 25-cm-Feldern angenähert. Am Rand bleibt dadurch etwas Erde ungenutzt, gezeichnet
  ist der Rand rund 10 cm weiter außen als eingegeben.
- Pflanzsteine zählen wie alles andere in 25-cm-Feldern. Große (60 × 40 cm) und halbrunde (40 × 35 cm) werden deshalb
  als 50 × 50 cm gerechnet, zwischen den Steinen ist in echt also etwas mehr Platz als im Plan. Ein Beet von 154 × 506
  cm wird als 150 × 525 cm eingetragen. Welche Pflanzen in einen Stein passen, folgt aus Erdtiefe und Nährstoffbedarf,
  eine eigene Quelle dafür gibt es nicht.
- Auch Töpfe rechnen in 25-cm-Feldern. Ein Topf von 30 bis 50 cm zählt als 50 × 50 cm. Bei kleinen Pflanzen nennt
  Beetzeit dadurch eher zu viele Stück für einen kleinen Topf.
- In der Ansicht „Töpfe“ bestimmt Beetzeit, wo jeder Topf steht. Eigene Plätze gelten nur im Bild des ganzen Gartens,
  und welcher Topf welchem Licht nimmt, rechnet Beetzeit nicht aus. Ratschläge zu Nachbarn gelten nur innerhalb eines
  Topfs.
- Der Plan fürs nächste Jahr sieht nur ein Jahr voraus. In einem einzigen, ganz vollen Beet geht es nach zwei, drei
  Jahren nicht mehr ohne Lücken auf. Die Termine übernimmt er so, wie sie im alten Jahr eingetragen waren.
- Sorten unterscheiden sich im 3D-Bild nur in der Farbe von Frucht, Blüte oder Kopf. Eine Tüte Samen einer Sorte zählt
  auf der Einkaufsliste auch für Pflanzungen ohne Sorte. Steht beides im Beet, wird sie zweimal angerechnet.
- Die Düngermengen sind Obergrenzen aus Merkblättern. Was schon in der Erde steckt, weiß nur eine Bodenprobe. Ob ein
  Hochbeet frisch gefüllt ist, weiß Beetzeit nicht, darum steht es als Satz in der Anleitung. Dünger für Mehrjähriges
  fehlt auf der Einkaufsliste, seine Menge steht nur bei der Aufgabe.
- Die Einkaufsliste nennt Samen nach Zahl der Pflanzen, nicht in Tüten. Wie viele Körner in einer Tüte sind, ist je
  nach Sorte und Hersteller verschieden. Die Erde für Töpfe ist für ganz leere Töpfe gerechnet.
