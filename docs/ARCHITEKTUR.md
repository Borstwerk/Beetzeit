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

| Ordner       | Inhalt                                                                      |
| ------------ | --------------------------------------------------------------------------- |
| `src/domain` | Katalog, Nachbarschaft, Fruchtfolge, Wachstum, Gartenjahr, Sonnenstand      |
| `src/scene`  | Beet, Wiese, Kamera, Bodenschichten und die berechneten Pflanzenmodelle     |
| `src/ui`     | Bausteine der Oberfläche. Texte landen nie als HTML im Dokument             |
| `src/app`    | Zustand, Wiedergabe, Beispielgarten, Start                                  |
| `tests`      | Regeln, Katalog, Wachstum, Beispielgarten und Abgleich mit dem Pflanzplaner |

## Entscheidungen

**Der Zustand liegt an einer Stelle.** `Store` hält Tag, Ansicht und Auswahl. Regler, Seitenleiste und Szene werden
daraus gezeichnet und melden Änderungen nur dorthin.

**Pflanzen entstehen im Code.** 14 Wuchsformen decken den ganzen Katalog ab. Eine neue Pflanze braucht nur Daten, kein
Modell. Das spart Ladezeit und Lizenzfragen.

**Gezeichnet wird nur bei Bedarf.** Steht der Regler still, läuft keine Bildschleife. Jede Pflanzung braucht höchstens
drei Zeichenaufrufe, weil gleiche Pflanzen als Instanzen gezeichnet werden.

**Ohne 3D bleibt alles Wichtige nutzbar.** Die Szene wird nachgeladen. Kann der Browser kein WebGL, übernimmt der Plan
von oben. Er lässt sich auch mit der Tastatur bedienen.

**Die Regeln stimmen mit dem Pflanzplaner überein.** Sie stammen aus einem Python-Projekt, das im Familienbetrieb
läuft. `tests/parity.test.ts` vergleicht alle Nachbarschaften von dessen 41 Pflanzen und 108 Fruchtfolgefälle.

## Bekannte Grenzen

- Der Garten ist fest eingebaut, es gibt noch kein Bearbeiten und kein Speichern.
- Sonnenstand und Schatten gelten für 10 Uhr vormittags. Häuser und Bäume werden nicht berücksichtigt.
- Wachstum folgt Richtwerten, nicht dem Wetter.
- Beete aus Pflanzsteinen, wie sie der Pflanzplaner kennt, fehlen noch.
