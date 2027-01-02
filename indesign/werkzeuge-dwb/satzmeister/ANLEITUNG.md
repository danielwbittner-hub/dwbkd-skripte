# Satzmeister dwb

Zwei Reiter: **Satzbild** prüft den Satz, **Sinnzeile** bricht Überschriften sinnvoll um.

## Satzbild

**Dokument prüfen** oder **Auswahl prüfen** (Textrahmen, markierter Text; steht nur der Cursor im Text, wird der ganze Textfluss geprüft). Ein Klick auf einen Fund markiert die Stelle und zeigt sie. Du kannst nacheinander korrigieren: verschiebt sich der Text, wird die Stelle wiedergefunden. Nach größeren Änderungen neu prüfen.

| Fund | Wann |
|---|---|
| Sinnentstellende Trennung | Wort steht auf der Liste, etwa „Drucker-zeugnis“ |
| Zahl/Einheit, Zeichen/Zahl, Abkürzung, Titel/Name, Initiale/Name, Datum | am Zeilenende auseinandergerissen |
| Trenntreppe | ab 3 Trennungen in Folge (Bindestriche zählen mit) |
| Verhungerte Ausgangszeile | letzte Zeile füllt weniger als 12 % der Spalte oder ist nur der Rest eines getrennten Worts |
| Lockere Zeile | Blocksatz: Wortabstand über 50 % der Schriftgröße (normal sind etwa 25 %), oder ein einzelnes Wort ist auf Spaltenbreite gesperrt |
| Gasse | Blocksatz: weite Zwischenräume stehen über 4 Zeilen übereinander |
| Gleicher Zeilenanfang | drei Zeilen eines Absatzes beginnen gleich |

Die Schwellen stellst du unter der Fundliste ein; sie bleiben gespeichert.

**Eigene Trennungen:** eine je Zeile ins Feld, der Strich markiert die falsche Trennstelle (`Drucker-zeugnis`). Das Wort muss davor enden und danach beginnen wie eingetragen; Vorsilben und Endungen dürfen dazukommen.

Beheben kannst du zum Beispiel mit bedingtem Trennstrich, geschütztem Leerzeichen, „Kein Umbruch“ oder einer anderen Laufweite.

## Sinnzeile

1. Überschrift wählen: Textrahmen (dann gilt der erste Absatz) oder Cursor bzw. Markierung im Absatz.
2. **Varianten zeigen**: die besten bis zu 5 Umbrüche mit 2–4 Zeilen. Der Balken unter jeder Zeile zeigt ihre echte Länge im Verhältnis zur Spalte.
3. Klick auf eine Variante setzt harte Zeilenumbrüche. Nur Leerzeichen und Umbruchzeichen werden getauscht, die Formatierung bleibt. Ein Rückgängig-Schritt.
4. **Zurücksetzen** nimmt alle harten Umbrüche des Absatzes wieder heraus.

Bewertet wird: kein Artikel, keine Präposition oder Konjunktion am Zeilenende, Umbruch gern nach Satzzeichen, feste Wendungen wie „nach Hause“ bleiben zusammen, kein einsames kurzes Wort, ruhiger Umriss. Was mit „Kein Umbruch“ formatiert ist, bleibt zusammen.

## Grenzen

- Die Trennliste ist eine Liste, kein Sprachverständnis: Was nicht draufsteht, wird nicht gefunden.
- Die Regeln sind Faustregeln. Namen erkennt das Werkzeug nicht („Anna | Schmidt“ wird nicht gemeldet), einzelne Fehlalarme sind möglich.
- Tabellen, Fußnoten, Musterseiten, Montagefläche, ausgeblendete Ebenen und Text auf Pfaden werden nicht geprüft.
- In gedrehten oder geneigten Rahmen werden Zeilenlängen und Wortabstände nicht gemessen, Trennungen schon.
- Bei Übersatz wird nur der sichtbare Text geprüft.
- Gemessen wird die Schrift, wie sie gesetzt ist: nach Änderungen an Schrift oder Rahmen die Varianten neu holen.
- Sinnzeile berücksichtigt keinen Konturenführungs-Umfluss. Passt eine Variante doch nicht, wird sie zurückgenommen und gemeldet.
- Im Blocksatz zieht ein harter Umbruch die Zeile auf volle Breite. Überschriften dafür linksbündig oder mittig setzen.
- Hurenkinder, Schusterjungen und Mikrotypografie prüfen die eigenen Skripte, nicht dieses Werkzeug.
