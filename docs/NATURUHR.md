# Naturuhr

Gärtner richten sich seit jeher nach der Natur: Blüht die Forsythie, ist der Boden so weit. Die Phänologie teilt das
Jahr danach in zehn Jahreszeiten. Jede beginnt mit einer Zeigerpflanze, von der Haselblüte im Vorfrühling bis zum
Laubfall der Eiche im Winter.

## Woher die Termine kommen

Der [Deutsche Wetterdienst](https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/)
veröffentlicht die Meldungen ehrenamtlicher Beobachter unter
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de). `npm run naturuhr` lädt sie und berechnet daraus
[`src/data/places.json`](../src/data/places.json). Verwendet werden die Jahre 2016 bis 2025.

1. Zweifelhafte und falsche Meldungen fallen weg, so wie der Wetterdienst sie kennzeichnet.
2. Von jeder Meldung wird das Jahresmittel abgezogen. Sonst wirkte ein Ort früh, nur weil er in warmen Jahren gemeldet
   hat.
3. Jeder Ort bekommt das gewichtete Mittel seiner Umgebung. Nahe Orte zählen mehr, Höhenunterschiede werden
   ausgeglichen. So bestimmt kein einzelner Apfelbaum den Termin.

## Vom eigenen Ort zum Beobachtungsort

Nur 1.132 Orte haben Beobachter, gesucht wird aber der eigene. Deshalb ordnet `npm run orte` allen rund 80.000 Orten aus
dem Verzeichnis von [GeoNames](https://www.geonames.org/) (CC BY 4.0) einen Beobachtungsort zu und schreibt sie nach
[`src/data/towns.json`](../src/data/towns.json).

Es zählt nicht nur die Entfernung: 100 Meter Höhenunterschied wiegen so viel wie 10 Kilometer Weg. Zur Probe wurde
jeder Beobachtungsort durch einen anderen ersetzt, den diese Regel aussucht. Die berechnete Forsythienblüte
lag dann typischerweise 1,1 Tage daneben, ohne Rücksicht auf die Höhe 1,8 Tage. Bei der Apfelblüte sind es 0,9 statt
1,1 Tage. Das kommt zu den Fehlern in der Tabelle unten hinzu.

## Wie genau das ist

Zur Probe wird jeder Ort aus seinen Nachbarn geschätzt, als gäbe es dort keine Beobachtungen. Die Tabelle zeigt den
typischen Fehler in Tagen (Wurzel der mittleren quadratischen Abweichung).

| Jahreszeit   | Zeichen                     | Beginn im Mittel | Fehler mit Durchschnitt | Fehler mit Region |
| ------------ | --------------------------- | ---------------- | ----------------------: | ----------------: |
| Vorfrühling  | Hasel blüht                 | 2. Februar       |                    11,5 |               8,7 |
| Erstfrühling | Forsythie blüht             | 21. März         |                     7,0 |               4,3 |
| Vollfrühling | Apfel blüht                 | 22. April        |                     6,4 |               4,4 |
| Frühsommer   | Holunder blüht              | 23. Mai          |                     7,4 |               5,1 |
| Hochsommer   | Sommerlinde blüht           | 15. Juni         |                     7,0 |               5,7 |
| Spätsommer   | Erste Äpfel reif            | 1. August        |                    10,9 |              10,1 |
| Frühherbst   | Erste Holunderbeeren reif   | 18. August       |                     9,3 |               7,7 |
| Vollherbst   | Erste Eicheln reif          | 18. September    |                     9,2 |               8,4 |
| Spätherbst   | Stieleiche färbt sich       | 22. Oktober      |                     8,9 |               8,9 |
| Winter       | Stieleiche verliert Blätter | 10. November     |                     9,6 |               9,7 |

Im Spätherbst und Winter hilft die Region nicht. Dort gilt überall der Durchschnitt.

## Was sich dadurch verschiebt

- **Säen und Pflanzen bis Ende Juni** rückt so weit vor oder zurück wie die Natur vor Ort.
- **Frostempfindliches** wie Tomaten rückt nur nach hinten. Eine frühe Apfelblüte schützt nicht vor Spätfrost.
- **Vor März** rückt nichts vor. Die Haselblüte sagt wenig darüber, ob der Boden schon trocken und warm genug ist.
- **Ab Juli** bleiben die Termine gleich, denn dann zählt das Ende der Saison.
- **Dauerkulturen** wie Erdbeeren reifen entsprechend früher oder später.

Dass die Pflanztermine um dieselben Tage verschoben werden wie die Zeigerpflanzen, ist eine vereinfachende Annahme. Wer
seinen Ort ändert, behält alle eingetragenen Termine.

## Frühe und späte Jahre

Rund um die Blüte von Forsythie, Apfel und Holunder fragt Beetzeit, ob man sie schon sieht. Die Antwort ist freiwillig.
Nach einem Ja rückt, was noch nicht im Beet ist, höchstens so weit, wie der Platz reicht. Die Grenzen von oben gelten
weiter.

Ein früher Frühling bleibt nicht gleich früh. Wie viel von einer Verfrühung bei der nächsten Jahreszeit ankommt, zeigen
die Meldungen des Wetterdienstes von 2016 bis 2025, jeweils am selben Ort im selben Jahr:

| Von             | Zu                | Anteil | Fehler ohne Antwort | Fehler mit Antwort |
| --------------- | ----------------- | -----: | ------------------: | -----------------: |
| Hasel blüht     | Forsythie blüht   |   13 % |           10,5 Tage |          10,3 Tage |
| Forsythie blüht | Apfel blüht       |   37 % |            8,7 Tage |           7,8 Tage |
| Apfel blüht     | Holunder blüht    |   55 % |            9,4 Tage |           8,1 Tage |
| Holunder blüht  | Sommerlinde blüht |   42 % |            9,4 Tage |           8,5 Tage |

Die Haselblüte sagt also fast nichts über den weiteren Frühling, deshalb fragt Beetzeit nicht danach. Auch sonst ist der
Gewinn für die Vorhersage klein. Die Fehler sind größer als in der Tabelle oben, weil sie für ein einzelnes Jahr gelten
und nicht für das Mittel.
