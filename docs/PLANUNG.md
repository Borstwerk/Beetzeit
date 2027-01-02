# Planung bis zur Veröffentlichung

Stand: 2. Januar 2027. Diese Liste ist die Arbeitsgrundlage für alle, die an Beetzeit weiterbauen, auch für Claude in
der Cloud. Wer einen Punkt fertigstellt, hakt ihn hier im selben Commit ab.

## Ziel

Beetzeit kann, was die bekannten Garten-Programme mit Abo können, kostenlos und ohne Konto. Die Bedienung ist so
einfach, dass jemand ohne Gartenwissen und ohne Technikwissen sofort zurechtkommt. Veröffentlicht wird erst, wenn die
Liste erledigt ist und die Code-Qualität stimmt.

## Reihenfolge

### 1. Code aufräumen

- [x] Stylesheet (über 2.000 Zeilen) nach Bausteinen aufteilen, liegt jetzt in `src/app/styles`
- [x] Zu lange Funktionen zerlegen, höchstens 60 Zeilen. ESLint prüft das jetzt
- [x] `src/app/main.ts` und `src/scene/gardenScene.ts` verkleinern
- [x] Exporte zurücknehmen, die nur in der eigenen Datei gebraucht werden
- [x] Tests im echten Browser ins Projekt holen: gebaute Seite über `file://` öffnen, Beet anlegen, bepflanzen, Garten
      einzeichnen, speichern und neu laden, bei 375 px Breite nichts abgeschnitten, keine Fehler in der Konsole, kein
      Netzabruf
- [x] Prüfung auf GitHub um diese Tests ergänzen

Fertig, wenn sich für Nutzer nichts geändert hat und alle Prüfungen grün sind.

### 2. Pflege und eigene Aufgaben

- [x] Pflege für Mehrjähriges: schneiden, düngen, vor Frost schützen, mit Anleitung ohne Fachwörter und mit Quelle
- [x] Eigene Aufgaben, einmalig oder wiederkehrend, zum Beispiel „jeden Samstag gießen“
- [x] Beides erscheint in der Aufgabenliste, im Ausdruck und in der Kalenderdatei und lässt sich abhaken

### 3. Obstbäume

- [x] Apfel, Birne, Kirsche, Pflaume und weitere übliche Bäume mit Blüte, Ernte und Schnitt
- [x] Sie stehen im Gartenplan (`site.ts`), nicht im Beet, und werfen dort schon jetzt Schatten
- [x] Hinweis, wenn eine Sorte einen zweiten Baum zum Bestäuben braucht

### 4. Samenvorrat

- [x] Vorhandene Samen mit Menge und Jahr eintragen
- [x] Haltbarkeit je Pflanze mit Quelle, Hinweis auf zu alte Samen
- [x] Die Einkaufsliste zieht den Vorrat ab

### 5. Bekannte Sorten

- [x] Kleine, gute Auswahl für deutsche Gärten, vor allem Tomate, Kartoffel, Möhre, Salat, Kohl, Bohne, Gurke, Paprika
- [x] Sorten erben alles von ihrer Pflanze und geben nur Abweichungen an, wie bei den eigenen Pflanzen (`ownPlants.ts`)
- [x] Werte nur mit Quelle, keine erfundenen Angaben

### 6. Beet-Ideen, Kopieren, Teilen

- [x] Fertige Ideen zum Übernehmen, zum Beispiel Naschbeet für Kinder oder Kräuter für den Balkon
- [x] Beet samt Bepflanzung kopieren
- [x] Bild von Beet oder Garten speichern

### 7. Frostwarnung und Regen

- [x] Vorhersage von [Open-Meteo](https://open-meteo.com/en/terms): Warnung vor Nachtfrost, Hinweis, wenn Regen das
      Gießen übernimmt
- [x] **Nur auf Wunsch einschaltbar, ab Werk aus.** Vorher steht dort, dass der ungefähre Ort an Open-Meteo geht und
      Abrufe laut Anbieter bis zu 90 Tage gespeichert werden. Koordinaten vor dem Senden grob runden
- [x] Ohne Internet funktioniert alles andere weiter
- [x] Quellenangabe (CC BY 4.0): Die [Lizenzseite](https://open-meteo.com/en/licence) verlangt einen Verweis neben den
      Daten, einen Link zur Lizenz und den Hinweis auf Änderungen. Alle drei stehen unter der Vorhersage
- [x] Einmal am eigenen Rechner einschalten und nachsehen, ob die echte Vorhersage erscheint: am 26. Dezember 2026 in
      Edge und Chrome unter Windows geprüft, mit Berlin (kein Frost) und Oberstdorf (Frostwarnung)
- [x] Die Wetterkarte steht auch ab Oktober da, wenn Beetzeit schon das nächste Gartenjahr öffnet. Vorher blieb die
      Warnung vor dem ersten Herbstfrost verborgen

Ein Abruf mit `Origin: null`, wie ihn eine lokal geöffnete Seite sendet, wurde am 26. Dezember 2026 erlaubt. Die Tests
stellen die Antwort nach, wie die Dokumentation sie beschreibt: Aus der Entwicklungsumgebung war das Tageslimit des
Dienstes schon verbraucht. Kostenlos ist er nur ohne Werbung und Verkauf.

### 8. Hilfe beim ersten Start

- [x] Kurze Führung für Leute ohne Vorwissen, jederzeit abzubrechen
- [x] Alle Wege noch einmal mit den Augen von jemandem durchgehen, der Beetzeit nicht kennt

### 9. Handy

- [x] Freiwilliger Zusatz: Beetzeit im heimischen WLAN auf dem Handy öffnen. Zum Starten am PC darf er nie nötig sein
- [x] `Handy.cmd` aus dem fertigen ZIP unter Windows starten und Beetzeit abrufen, bei jeder Prüfung auf GitHub
- [ ] Einmal zu Hause: `Handy.cmd` starten und Beetzeit auf einem echten Handy im WLAN öffnen. Ein erster Versuch im
      Dezember 2026 schlug fehl: Am Computer war die Seite unter der Adresse da, auf dem Handy nicht. Vermutlich sperrte
      die Firewall das Handy aus, denn Windows führte das Heimnetz als öffentlich. Geprüft ist das nicht
- [x] `Handy.cmd` sagt jetzt, wenn Windows das WLAN für öffentlich hält, und die Anleitung erklärt, was dann hilft
- [x] Lange, schmale Beete im Plan vergrößern: Bei 1,50 × 5,25 m sind die Felder auf dem Handy nur rund 11 px groß und
      schwer zu treffen

### 10. Veröffentlichen

- [ ] Leute ohne Vorwissen probieren das ZIP aus, Stolperstellen beheben
- [x] Firefox und WebKit, die Technik hinter Safari, laufen auf GitHub durch dieselben Browsertests
- [ ] Beobachten: WebKit meldete auf GitHub zweimal „ResizeObserver loop completed with undelivered notifications“,
      jedes Mal im ersten Test. Seitdem passt sich das 3D-Bild erst nach der Messung an. Gezielt auslösen ließ sich die
      Meldung auch vorher nicht, der Erfolg ist also nicht bewiesen. Sichtbar ist davon nichts
- [x] Langsamer Rechner, nachgestellt mit sechsfach gebremstem Prozessor in Chrome und Edge: Beetzeit ist nach rund einer
      Sekunde bedienbar. Der fertige Plan braucht 0,4 Sekunden für 200 × 100 cm, 1 Sekunde für 150 × 525 cm und
      8 Sekunden für 6 × 6 Meter. So lange steht „Beetzeit plant …“ auf dem Knopf
- [x] Ausdruck als PDF angesehen: Einkaufsliste, Kalender und Beetplan füllen vier Seiten, nichts ist abgeschnitten
- [ ] Ein echtes Safari, ein echtes Handy und ein echter Drucker
- [x] Letzte Durchsicht des Codes und der Beschreibung (26. Dezember 2026)
- [x] Historie auf Passwörter, Mailadressen und fremde Pfade geprüft: nichts gefunden
- [x] Vorbereitet: Link zum Herunterladen, Formulare für Fehler und Ideen, `version.yml` baut das ZIP zu jedem Tag
- [x] Repo öffentlich, Version 0.1.0 steht zum Herunterladen bereit (26. Dezember 2026)
- [x] Version 0.2.0 mit Hunger und Dünger (27. Dezember 2026)
- [ ] Version 0.3.0 mit Film, „Heute“, Verschenken, Küche, Urlaubszettel und der Pflanze für Kinder. Nummer und Text sind
      vorbereitet, Tag und Freigabe fehlen
- [ ] Eine eigene Webseite kommt frühestens danach. Sie braucht Impressum und Datenschutzerklärung

So kommt eine neue Version heraus. **Nur, wenn der Eigentümer es ausdrücklich sagt**:

1. Version in `package.json` und `package-lock.json` hochzählen, in `.github/versionstext.md` das Neue eintragen und auf `main` einen Tag dazu setzen, etwa `v0.2.0`. GitHub baut das ZIP und legt unter
   „Releases“ einen Entwurf an, den nur Mitarbeitende sehen. Ist der Entwurf veraltet, den Tag auf den neuen Stand
   setzen: Dann tauscht GitHub das ZIP darin aus. Eine veröffentlichte Version bleibt immer, wie sie ist.
2. Das ZIP aus dem Entwurf herunterladen und einmal starten.
3. Den Entwurf veröffentlichen. Der Link im README führt immer zur neuesten veröffentlichten Version.

### 11. Gänsehaut und Gartenalltag

Aus der Frage, was Leute vom Film, vom Licht, aus der Gestaltung und aus dem Garten hier anders machen würden.

- [x] Der große Auftritt: Nach dem ersten Plan wächst das eigene Beet einmal durchs Jahr, mit Kamerafahrt, Abendlicht und
      einem Satz zu jedem Abschnitt. Danach steht da, womit es wann losgeht
- [ ] Den Film auf einem echten Rechner mit Grafikkarte und auf einem echten Handy ansehen. Geprüft ist er bisher nur Bild
      für Bild, ohne Grafikkarte. Wird es zu langsam, sinkt die Auflösung. Ob das auf echten Geräten reicht, ist offen
- [x] Kürzerer Weg dorthin: erst fragen, was man gern isst, dann nach der Größe, alles andere ist eingeklappt. Passt
      alles hinein, läuft gleich der Film
- [x] Ansicht „Heute“ für draußen: wenige Aufgaben, große Schrift, dazu Gießen, Frost und Notiz
- [ ] „Heute“ draußen in der Sonne auf einem echten Handy ausprobieren. Geprüft ist sie nur bei 375 px im Testbrowser
- [ ] Festhalten, was wirklich geschah, etwa später gesät oder von Schnecken gefressen. Der Plan rückt nach. Daraus
      entsteht am Ende ein Jahresrückblick
- [ ] Ton auf Wunsch, und der Film als Datei zum Verschicken

### 12. Weitergegeben wie Saatgut

Das unvernünftige Ziel: **Jeder Mensch mit einer Handvoll Erde erntet etwas daraus, und Beetzeit wird dafür weitergegeben
wie Saatgut.** Keine Plattform, kein Konto, sondern eine Datei, die von Hand zu Hand geht und in vielen Jahren noch
aufgeht. Dazu gehören auch die, an die bisher niemand gedacht hat.

- [x] Garten zum Verschenken: Programm und Garten in einer Datei, mit Karte zum Auspacken und Film
- [x] Die Großmutter: festhalten, was man dem Garten nicht ansieht. Es geht beim Verschenken mit, samt Namen
- [ ] Ein Geschenk auf fremden Rechnern und auf dem Handy öffnen, auch als Anhang einer Mail
- [x] Wer scheitert: eine eingegangene Pflanze eintragen und gleich sehen, was an der Stelle noch wächst
- [x] Wer verreist: vor dem Urlaub wissen, was vorher zu tun ist, und ein Zettel für die Nachbarn
- [ ] Den Zettel jemandem geben, der den Garten nicht kennt, und sehen, ob er allein damit zurechtkommt
- [x] Wer schlecht sieht oder nicht gern liest: Anleitungen und „Heute“ vorlesen lassen, ohne Internet
- [ ] Das Vorlesen mit echten Stimmen anhören, unter Windows, auf dem Mac und auf dem Handy
- [ ] Wer wenig Deutsch kann: erst mehr Bilder in den Anleitungen, dann weitere Sprachen
- [x] Der Koch: Was ist reif, was lässt sich daraus machen, und wohin mit zu viel davon? Aufheben nur mit Quelle
- [x] Das Kind: eine eigene Pflanze mit Namen, die man besucht
- [ ] Ein Kind seine Pflanze besuchen lassen und zusehen: Versteht es die Sätze, und kommt es am nächsten Tag wieder?
- [ ] Andere Klimazonen. Bisher stimmen die Termine nur für Deutschland

Aus der Sicht der Gestaltung:

- [x] Der Film schneidet das Stück Garten nicht mehr ab
- [ ] Beim ersten Öffnen steht das Beet allein da, mit einem einzigen Knopf
- [ ] Die Seitenleiste sagt eine Sache nach der anderen
- [ ] Die Striche im Jahresregler sagen, wofür sie stehen
- [ ] Der Plan zeigt die Pflanzen von oben statt Kästen mit Namen

## Schon erledigt

- [x] Beschreibung auf GitHub: Zuerst wächst das Beet, dann kommt der Knopf zum Herunterladen, alles Weitere ist zum
      Aufklappen (2. Januar 2027)
- [x] Hunger der Pflanzen beim Planen, Dünger für Gemüse mit Menge und Termin, dazu Dünger auf der Einkaufsliste. Aus der
      Frage, ob sich Pflanzen gegenseitig etwas wegnehmen (27. Dezember 2026)
- [x] Jahreszeiten auch rund ums Haus: Schnee auf Dach und Hecke, Laub und Blüten von den eigenen Bäumen, Bienen und
      Hitzetropfen. Dazu neue Bilder in der Beschreibung (26. Dezember 2026)
- [x] „Beet neu planen“ ersetzt den Plan eines Jahres. Was schon in der Erde ist, bleibt (26. Dezember 2026)
- [x] Beete nach Erntezeit: Frühling, Sommer, Herbst oder Winter, als fertige Idee und für die eigene Auswahl. Dazu 24 statt 6 Beet-Ideen in vier Gruppen (26. Dezember 2026)
- [x] Hecken aus Beeren und bekannte Bäume ohne Ernte wie die Korkenzieherweide, mit eigenem Aussehen und eigenen
      Aufgaben. Im Gartenplan lässt sich die Größe jetzt mit einem Punkt aufziehen, und „Kopieren“ steht bei jedem Beet
      gleich neben „Ändern“. Alles drei fiel beim Einrichten des ersten echten Gartens auf (26. Dezember 2026)
- [x] Beete mit krummen Maßen wie 154 × 506 cm anlegen. Vorher nahm der Dialog nur 25er-Schritte an, aufgefallen beim
      ersten Testen (26. Dezember 2026)
- [x] Fünf Sorten Pflanzsteine: schmal, mit Strebe wie eine 8, groß, rund und halbrund (26. Dezember 2026)
- [x] Hochbeete mit Rand aus Pflanzsteinen, ringsum und mit Reihen quer durchs Beet (26. Dezember 2026)

## Bewusst nicht dabei

Pflanzen per Foto erkennen, KI-Chat und Community. Sie bräuchten einen Server, Konten oder laufendes Geld.

## Verglichen mit

GrowVeg, Fryd, Rootivo, Gartenjournal-Gartenplaner, Seedtime, Planter, Gardify, Gardenize, Plotabit und Beetplaner, nach
den Angaben der Hersteller vom Dezember 2026.
