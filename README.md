# Beetzeit

**Sieh dein Gemüsebeet über das ganze Jahr wachsen, und schau nach, was der Boden noch weiß.**

Kostenlos, ohne Konto und ohne Abo. Alles läuft im Browser, dein Garten verlässt das Gerät nicht.

> **Stand: in Entwicklung.** Eigene Beete lassen sich anlegen, von Hand oder automatisch bepflanzen und speichern.

![Das Beet im August](docs/bilder/beet.jpg)

## Was es kann

- **Eigene Beete.** Hochbeet oder Beet am Boden, bis 6 × 3 Meter. Tippe auf eine freie Stelle, und du bekommst
  passende Pflanzen mit fertigem Zeitraum vorgeschlagen, gute Nachbarn zuerst.
- **Fertiger Plan.** Tippe an, was du gern isst. Beetzeit sucht für alles Platz und Zeit, sät Schnelles in Sätzen nach
  und füllt auf Wunsch die Lücken. Was nicht hineinpasst, wird mit Grund genannt.
- **Das Gartenjahr als Film.** Zieh den Regler durch das Jahr oder drück auf Abspielen. Pflanzen keimen,
  wachsen, reifen und machen Platz für die nächsten. Licht und Schatten folgen dem Sonnenstand.
- **Das Bodengedächtnis.** Das Beet hebt sich an, darunter liegen die Vorjahre als Erdschichten. So wird sichtbar,
  warum Tomaten nicht dorthin sollten, wo vor zwei Jahren Kartoffeln standen.
- **Ehrliche Hinweise.** Bei Nachbarschaften steht dabei, ob sie belegt, Erfahrung oder umstritten sind, mit Quelle.
- **Dein Garten bleibt deiner.** Gespeichert wird im Browser, dazu gibt es eine Sicherungsdatei. Jede Änderung lässt
  sich rückgängig machen.
- **95 Pflanzen im Katalog.** 91 sind mit Fachquellen abgeglichen, etwa der Bayerischen Gartenakademie. Was belegt ist
  und was Richtwert bleibt, steht in [docs/PFLANZENDATEN.md](docs/PFLANZENDATEN.md).

![Das Bodengedächtnis](docs/bilder/boden.jpg)

![Pflanzvorschläge für eine freie Stelle](docs/bilder/plan.jpg)

## Selbst starten

Voraussetzung: [Node.js](https://nodejs.org) ab Version 22.

```bash
npm install
npm run dev
```

| Befehl          | Zweck                                              |
| --------------- | -------------------------------------------------- |
| `npm run check` | Typen, Coderegeln, Formatierung und Tests          |
| `npm run build` | Fertige Seite in `dist/`, läuft auf jedem Webspace |

## Aufbau

TypeScript und [three.js](https://threejs.org), kein weiteres Framework. Die Pflanzen sind keine fertigen 3D-Modelle,
sie werden aus Wuchsform, Höhe und Breite berechnet. Mehr in [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md).

## Lizenz

[MIT](LICENSE). Die Schrift Barlow steht unter der SIL Open Font License, three.js unter MIT.
