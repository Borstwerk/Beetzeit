# Beetzeit

**Sieh dein Gemüsebeet über das ganze Jahr wachsen, und schau nach, was der Boden noch weiß.**

Kostenlos, ohne Konto und ohne Abo. Alles läuft im Browser, es werden keine Daten verschickt.

> **Stand: Prototyp.** Ein fester Beispielgarten zeigt die Idee. Eigene Beete anlegen kommt als Nächstes.

![Das Beet im August](docs/bilder/beet.jpg)

## Was der Prototyp zeigt

- **Das Gartenjahr als Film.** Zieh den Regler von März bis November oder drück auf Abspielen. Pflanzen keimen,
  wachsen, reifen und machen Platz für die nächsten. Licht und Schatten folgen dem Sonnenstand.
- **Das Bodengedächtnis.** Das Beet hebt sich an, darunter liegen die Vorjahre als Erdschichten. So wird sichtbar,
  warum Tomaten nicht dorthin sollten, wo vor zwei Jahren Kartoffeln standen.
- **Ehrliche Hinweise.** Bei Nachbarschaften steht dabei, ob sie belegt, Erfahrung oder umstritten sind, mit Quelle.
- **95 Pflanzen im Katalog.** Woher die Angaben stammen und was noch geprüft werden muss, steht in
  [docs/PFLANZENDATEN.md](docs/PFLANZENDATEN.md).

![Das Bodengedächtnis](docs/bilder/boden.jpg)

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
