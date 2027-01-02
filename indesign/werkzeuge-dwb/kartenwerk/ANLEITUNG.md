# Kartenwerk dwb

Aus einer Bestellliste werden Visitenkarten: je Person gesetzt, mit vCard-QR-Code, Freigabe-PDF und Nutzenbogen. Deine Vorlage wird nie verändert – gearbeitet wird in einer Kopie.

## Vorlage

- Eine Seite Vorderseite, bei Bedarf eine zweite als Rückseite.
- Platzhalter heißen wie die Spalten: `<<Vorname>>`, `<<Name>>`, `<<Funktion>>` (auch `«Vorname»`).
- **Deine Vorlagen mit Datenzusammenführung gehen ohne Umbau**, auch mit eingeschalteter Vorschau. Das QR-Feld der Datenzusammenführung wird erkannt.
- Ohne QR-Feld: Den Grafikrahmen auswählen und „Auswahl = QR-Rahmen“ drücken (er heißt dann „QR“).
- Nicht möglich: Platzhalter in Tabellen oder auf Musterseiten, Bildfelder.
- Zeilen, deren Platzhalter alle leer sind, fallen samt Beschriftung weg. Beschriftungen gehören darum in dieselbe Zeile wie ihr Platzhalter; mehrere Angaben in einer Zeile mit `|` oder `·` trennen.

## Ablauf

1. Reiter **Liste**: CSV oder XLSX wählen. Darunter steht, welche Spalte als was erkannt wurde.
2. Reiter **Karten**: Ausgabeordner und Bogen wählen, dann „Karten erzeugen“.
3. In der Ergebnisliste die gelben und roten Personen ansehen (ein Klick zeigt die Seite).

Du bekommst: das Sammeldokument (.indd), je Person ein Freigabe-PDF (`Nachname_Vorname.pdf`, nichts wird überschrieben) und den Nutzenbogen als PDF.

## Bitte am ersten PDF prüfen

- **Adressen.** `<<Straße>>`, `<<PLZ>>`, `<<Ort>>` kommen aus der *Hausadresse*, `<<Strasse Post>>` usw. aus der *Postadresse*. Steht in deiner Vorlage vor `<<Straße>>` die Beschriftung „Post an:“, stimmt sie dann nicht mit der Herkunft überein – Beschriftung oder Platzhalter tauschen.
- **Ränder.** Geprüft wird nur, ob der Text in seinen Rahmen passt, nicht ob er Grafik berührt oder zu nah an die Kante rückt. Zieh die Rahmen nur so breit, wie der Text werden darf.

## Wenn ein Text nicht passt

Der Reihe nach: sinnvoll umbrechen (nur wenn der Rahmen Platz hat), Laufweite bis −15, Schriftgrad bis 85 % – immer für den ganzen Absatz, nie abgeschnitten. Zeilen mit Tabulator werden ohne hängenden Einzug nicht umbrochen.

Passt es dann noch nicht, ist die Person **rot**: Das Freigabe-PDF heißt `…_PRÜFEN`, sie fehlt auf dem Nutzenbogen. Im Sammeldokument korrigieren, dann „Nur Nutzenbogen“.

## Nutzenbogen

- **je Person ein Bogen** oder **gemischt, Stapelschnitt**.
- Rückseiten sind gespiegelt. Duplex: im Hochformat an der langen, im Querformat an der kurzen Kante wenden.
- 85 × 55 mm passt 3 × 7 auf A3 nur mit Abstand 0.

## Grenzen

- Der QR-Code enthält Titel, Name, Funktion, Firma, Abteilung, Mobil, Telefon, Fax, E-Mail, Hausadresse und Website (vCard 3.0). Eine abweichende Postadresse steht nicht darin.
- Die Website im QR-Code stammt nur aus der Liste, nicht aus dem gedruckten Text der Vorlage.
- Die Spalte `#Vcard` wird nicht benutzt.
- Farben bleiben im PDF wie in der Vorlage. Lab- oder RGB-Farbfelder werden nicht nach CMYK gewandelt.
- Alte `.xls`-Dateien vorher als `.xlsx` sichern. Formeln müssen in Excel einmal berechnet und gesichert sein.
