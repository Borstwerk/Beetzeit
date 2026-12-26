# Planung bis zur Veröffentlichung

Stand: 26. Dezember 2026. Diese Liste ist die Arbeitsgrundlage für alle, die an Beetzeit weiterbauen, auch für Claude in
der Cloud. Wer einen Punkt fertigstellt, hakt ihn hier im selben Commit ab.

## Ziel

Beetzeit kann, was die bekannten Garten-Programme mit Abo können, kostenlos und ohne Konto. Die Bedienung ist so
einfach, dass jemand ohne Gartenwissen und ohne Technikwissen sofort zurechtkommt. Veröffentlicht wird erst, wenn die
Liste erledigt ist und die Code-Qualität stimmt.

## Reihenfolge

### 1. Code aufräumen

- [x] Stylesheet (über 2.000 Zeilen) nach Bausteinen aufteilen, liegt jetzt in `src/app/styles`
- [ ] Zu lange Funktionen zerlegen, Richtwert höchstens 60 Zeilen: `siteDialog.ts`, `shapeEditor.ts`, `bedDialog.ts`,
      `planView.ts`, `gardenDialog.ts`, `gardenMenu.ts`, `ownPlantDialog.ts`, `regionDialog.ts`, `entryDialog.ts`,
      `reminderDialog.ts`, `panel.ts`, `printDialog.ts`
- [ ] `src/app/main.ts` und `src/scene/gardenScene.ts` verkleinern
- [ ] Exporte zurücknehmen, die nur in der eigenen Datei gebraucht werden
- [ ] Tests im echten Browser ins Projekt holen: gebaute Seite über `file://` öffnen, Beet anlegen, bepflanzen, Garten
      einzeichnen, speichern und neu laden, bei 375 px Breite nichts abgeschnitten, keine Fehler in der Konsole, kein
      Netzabruf
- [ ] Prüfung auf GitHub um diese Tests ergänzen

Fertig, wenn sich für Nutzer nichts geändert hat und alle Prüfungen grün sind.

### 2. Pflege und eigene Aufgaben

- [ ] Pflege für Mehrjähriges: schneiden, düngen, vor Frost schützen, mit Anleitung ohne Fachwörter und mit Quelle
- [ ] Eigene Aufgaben, einmalig oder wiederkehrend, zum Beispiel „jeden Samstag gießen“
- [ ] Beides erscheint in der Aufgabenliste, im Ausdruck und in der Kalenderdatei und lässt sich abhaken

### 3. Obstbäume

- [ ] Apfel, Birne, Kirsche, Pflaume und weitere übliche Bäume mit Blüte, Ernte und Schnitt
- [ ] Sie stehen im Gartenplan (`site.ts`), nicht im Beet, und werfen dort schon jetzt Schatten
- [ ] Hinweis, wenn eine Sorte einen zweiten Baum zum Bestäuben braucht

### 4. Samenvorrat

- [ ] Vorhandene Samen mit Menge und Jahr eintragen
- [ ] Haltbarkeit je Pflanze mit Quelle, Hinweis auf zu alte Samen
- [ ] Die Einkaufsliste zieht den Vorrat ab

### 5. Bekannte Sorten

- [ ] Kleine, gute Auswahl für deutsche Gärten, vor allem Tomate, Kartoffel, Möhre, Salat, Kohl, Bohne, Gurke, Paprika
- [ ] Sorten erben alles von ihrer Pflanze und geben nur Abweichungen an, wie bei den eigenen Pflanzen (`ownPlants.ts`)
- [ ] Werte nur mit Quelle, keine erfundenen Angaben

### 6. Beet-Ideen, Kopieren, Teilen

- [ ] Fertige Ideen zum Übernehmen, zum Beispiel Naschbeet für Kinder oder Kräuter für den Balkon
- [ ] Beet samt Bepflanzung kopieren
- [ ] Bild von Beet oder Garten speichern

### 7. Frostwarnung und Regen

- [ ] Vorhersage von [Open-Meteo](https://open-meteo.com/en/terms): Warnung vor Nachtfrost, Hinweis, wenn Regen das
      Gießen übernimmt
- [ ] **Nur auf Wunsch einschaltbar, ab Werk aus.** Vorher steht dort, dass der ungefähre Ort an Open-Meteo geht und
      Abrufe laut Anbieter bis zu 90 Tage gespeichert werden. Koordinaten vor dem Senden grob runden
- [ ] Ohne Internet funktioniert alles andere weiter
- [ ] Noch zu klären: geforderter Wortlaut der Quellenangabe (CC BY 4.0)

Ein Abruf mit `Origin: null`, wie ihn eine lokal geöffnete Seite sendet, wurde am 26. Dezember 2026 erlaubt.

### 8. Hilfe beim ersten Start

- [ ] Kurze Führung für Leute ohne Vorwissen, jederzeit abzubrechen
- [ ] Alle Wege noch einmal mit den Augen von jemandem durchgehen, der Beetzeit nicht kennt

### 9. Handy

- [ ] Freiwilliger Zusatz: Beetzeit im heimischen WLAN auf dem Handy öffnen. Zum Starten am PC darf er nie nötig sein
- [ ] Lange, schmale Beete im Plan vergrößern: Bei 1,50 × 5,25 m sind die Felder auf dem Handy nur rund 11 px groß und
      schwer zu treffen

### 10. Veröffentlichen

- [ ] Leute ohne Vorwissen probieren das ZIP aus, Stolperstellen beheben
- [ ] Firefox, Safari, ein echtes Handy, ein echter Drucker und ein langsamer Rechner
- [ ] Letzte Durchsicht des Codes und der Beschreibung
- [ ] Repo öffentlich machen und das ZIP zum Herunterladen anbieten. **Nur, wenn der Eigentümer es ausdrücklich sagt**

## Schon erledigt

- [x] Hochbeete mit Rand aus Pflanzsteinen, ringsum und mit Reihen quer durchs Beet (26. Dezember 2026)

## Bewusst nicht dabei

Pflanzen per Foto erkennen, KI-Chat und Community. Sie bräuchten einen Server, Konten oder laufendes Geld.

## Verglichen mit

GrowVeg, Fryd, Gartenjournal-Gartenplaner, Seedtime, Planter, Gardify, Gardenize, Plotabit und Beetplaner, nach den
Angaben der Hersteller vom Dezember 2026.
