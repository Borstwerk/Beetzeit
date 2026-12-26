# Beetzeit: Hinweise für Claude

Beetplaner als einzelne HTML-Datei, die ohne Installation, Konto und Internet läuft. Was als Nächstes ansteht, steht in
[docs/PLANUNG.md](docs/PLANUNG.md): dort den ersten offenen Punkt nehmen, wenn nichts anderes gewünscht ist.

## Lesen, bevor du baust

- [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md): Schichten, Entscheidungen, bekannte Grenzen
- [docs/PFLANZENDATEN.md](docs/PFLANZENDATEN.md): Was belegt ist und woher es stammt

## Befehle

- `npm ci`, dann `npm run dev`
- `npm run check`: Typen, ESLint, Prettier und alle Tests. Muss vor jedem Commit grün sein
- `npm run test:browser`: baut die Seite und bedient sie in Chromium, am großen Bildschirm und bei 375 px. Muss grün
  sein, wenn sich an Oberfläche, Speichern oder 3D-Bild etwas ändert
- `npm run zip`: baut `dist/Beetzeit.zip`. Änderungen an der Oberfläche immer an der gebauten Datei über `file://` prüfen

## Regeln

- **Zielgruppe sind Leute ohne Gartenwissen und ohne Technikwissen.** Keine Fachwörter in der Oberfläche
  (`tests/plainLanguage.test.ts`), keine Frage, die sie nicht beantworten können.
- **Clean Code zählt.** Das Projekt ist eine Arbeitsprobe. Kleine Funktionen, sprechende Namen, Kommentare nur für das
  Warum. Bezeichner englisch; Oberfläche, Kommentare, Doku und Commit-Texte deutsch. Für Umbauten gibt es den Skill
  `refactoring`.
- `domain` kennt weder Browser noch 3D, `ui` und `scene` kennen einander nicht. ESLint prüft das.
- Neue Abhängigkeiten nur nach Rückfrage. Kein Server, keine Konten, keine laufenden Kosten.
- Pflanzendaten nur mit Quelle. Geschätztes heißt in der Doku auch so.
- Sicherungen älterer Versionen müssen ladbar bleiben. Neue Felder sind freiwillig, `gardenFile.ts` prüft jedes Feld.
- Alles bedienbar mit Maus, Finger und Tastatur, auch bei 375 px Breite.
- Optik: normale 3D-Pflanzen auf einer Grasplatte, Hintergrund in der Farbe der Jahreszeit. Ein gezeichneter Look wurde
  ausprobiert und verworfen.
- Wer Verhalten ändert, passt README, Architektur und Planung im selben Commit an.
- Das Repo ist öffentlich, samt Historie. Nichts Persönliches hineinschreiben: keine Namen, Adressen oder Pfade. Eine neue
  Version gibt nur der Eigentümer frei.
