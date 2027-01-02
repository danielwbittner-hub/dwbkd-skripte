# dwbkd · Skripte & Werkzeuge

Eigene Skripte, Bedienfelder und Werkzeuge für **Adobe InDesign**, **Adobe
Illustrator** und **Adobe Acrobat** – entstanden aus der täglichen
Arbeit in Satz, Reinzeichnung und Druckvorstufe. Kleine Helfer, die
wiederkehrende Handgriffe abnehmen.

**Download:** hier auf GitHub, im Ordner des jeweiligen Programms – Datei anklicken
und „Download raw file“ wählen. Ausführliche Beschreibungen zu den Werkzeugen gibt es
unter **<https://dwbkd.de/scripte.html>**.

**Installation:** In jedem Download-ZIP liegt eine Schritt-für-Schritt-Anleitung
`INSTALLATION - bitte zuerst lesen.html` (macOS und Windows). Einfache **Skripte**
sind schnell eingerichtet; die **Bedienfelder (Plug-ins)** für InDesign und
Illustrator sind aufwändiger – die beiliegende Anleitung führt dort Klick für Klick.

> ## ⚠️ Haftungsausschluss – bitte zuerst lesen
>
> Diese Werkzeuge greifen zum Teil tief in geöffnete Dokumente ein (Objekte,
> Pfade, Farbfelder, Formate, Verknüpfungen) und schreiben Dateien auf die
> Festplatte. **Die Nutzung erfolgt ausschließlich auf eigene Gefahr und ohne
> jede Gewähr.** Legen Sie vorher immer eine Sicherungskopie an und prüfen Sie
> jedes Ergebnis selbst. Eine Haftung für Schäden oder Datenverlust ist – soweit
> gesetzlich zulässig – ausgeschlossen. Einzelheiten:
> **[HAFTUNGSAUSSCHLUSS.md](HAFTUNGSAUSSCHLUSS.md)**.

---

## Inhalt

- [Adobe InDesign](#adobe-indesign) – 9 UXP-Bedienfelder, 37 Skripte, 3 Satz-Werkzeuge
- [Adobe Illustrator](#adobe-illustrator) – 2 CEP-Bedienfelder, 7 Werkzeuge
- [Adobe Acrobat](#adobe-acrobat) – Druckvorstufen-Plug-in (Menü „dwb“)

Jedes Werkzeug lässt sich einzeln herunterladen; je Programm gibt es außerdem
ein **Komplettpaket** (`*-komplett.zip`) mit allen Dateien und – bei InDesign –
Installer und Anleitung.

---

## Adobe InDesign

> Ordner [`indesign/`](indesign)

### Bedienfelder (UXP)

| Werkzeug | Datei | Beschreibung |
|---|---|---|
| **Ansicht dwb** | `ansicht-dwb.zip` | Feste Zoomknöpfe (Seite, 100 %, Objekt, Montagefläche) und beliebig viele eigene, benannte Zoomstufen. Ein Knopf legt Hilfslinien an exakt eingetippten Positionen an – waagerecht wie senkrecht, mehrere auf einmal, auf Wunsch für alle Seiten. |
| **Export dwb** | `export-dwb.zip` | Beliebig viele eigene Export-Knöpfe für PDF, JPG und PNG – jeder Knopf ein fertiger Export ohne Dialog. Zielordner, Dateiname mit Platzhaltern, Umfang, Farbraum und Größe stehen einmalig in den Einstellungen. |
| **Prüfung dwb** | `pruefung-dwb.zip` | Reinzeichnungs-Ampel: ein Klick prüft auf Übersatztext, fehlende/geänderte Verknüpfungen, RGB-Bilder, zu geringe Auflösung, Haarlinien und Objekte außerhalb des Anschnitts. Klick auf einen Fund wählt das Objekt aus und passt es ins Fenster ein. |
| **Skripte dwb** | `skripte-dwb.zip` | Eigene Ablage zum Anklicken: Skripte und InDesign-Menübefehle als Knöpfe mit Symbol (71 zur Wahl) und Farbe, mit fertigen Ordnern zum Ausrichten und für Rahmen und Objekte, bis zu fünf frei platzierbare Panels, Presets als Datei, in verschachtelten Ordnern, als Kacheln oder Liste, per Ziehen sortierbar. Bis zu zwölf Knöpfe lassen sich auf Tastenkürzel legen. Mit Sperre gegen versehentliches Verschieben. macOS (Windows folgt). |

### Werkzeuge (je ein eigenes Bedienfeld)

Nur für den **Mac** (ab macOS 12), getestet mit InDesign 2027. Jedes ZIP bringt seinen Installer mit;
Anleitungen und Quelltext liegen in [`indesign/werkzeuge-dwb/`](indesign/werkzeuge-dwb).

| Werkzeug | Datei | Beschreibung |
|---|---|---|
| **Kartenwerk dwb** | `kartenwerk-dwb.zip` | Bestellliste (CSV oder XLSX) → Visitenkarten: je Person gesetzt, mit vCard-QR-Code, Freigabe-PDF und Nutzenbogen. Zu lange Zeilen werden eingepasst oder rot gemeldet, die Vorlage bleibt unangetastet. |
| **Augenlinie dwb** | `augenlinie-dwb.zip` | Porträtreihen: alle Augen auf eine Linie, Köpfe gleich groß. Verschoben und skaliert wird nur das Bild im Rahmen; die Gesichtserkennung läuft lokal auf dem Mac. |
| **Gegenlese dwb** | `gegenlese-dwb.zip` | Vergleicht das offene Dokument mit einem älteren Stand und listet Text-, Maß- und Bildänderungen mit Sprung zur Stelle. Dazu PDF-Protokoll und Siegel für Maße, die sich nie ändern dürfen. |
| **Satzmeister dwb** | `satzmeister-dwb.zip` | Prüft das Satzbild (heikle Trennungen, lockere Zeilen, Gassen, verhungerte Ausgangszeilen) und bricht Überschriften nach Sinn um. |
| **Anzeigenweber dwb** | `anzeigenweber-dwb.zip` | Verteilt Anzeigen fester Größe auf die Seiten einer Zeitung: verschoben, nie skaliert. Mit Varianten, Festpinnen, Ausschlüssen und Belegliste. |

### Skripte

| Werkzeug | Datei | Beschreibung |
|---|---|---|
| **Importoptionen ändern** | `importoptionen.zip` | Ändert nachträglich, was InDesign sonst nur beim Platzieren fragt: PDF-Seite, „Zuschneiden auf“, transparenter Hintergrund, PSD-Ebenen, Beschnittpfad – für einen Rahmen, eine Auswahl oder das ganze Dokument. |
| **Bilder in Rahmen** | `bilder-in-rahmen.jsx` | Füllt einen Bildrahmen der Reihe nach mit vielen Bildern (eine Seite je Bild). Vorschau-Übersicht mit Umsortieren per Ziehen, ganze Ordner, Dubletten-Erkennung, Aufteilen mehrseitiger PDFs. Titel, Ort, „Foto: Autor“ und Bildunterschrift optional aus den IPTC-Metadaten. |
| **Typo-Putz** | `typo-putz.jsx` | Typografische Reinigung deutscher Texte: deutsche Anführungszeichen, richtiger Apostroph, Auslassungszeichen, Gedankenstrich, Leerzeichenputz, schmale geschützte Leerzeichen vor Einheiten. Jede Regel abwählbar, ein Rückgängig-Schritt, Protokoll am Ende. |
| **Aufräumen** | `aufraeumen.jsx` | Macht ein Dokument übergabefertig: findet unbenutzte Absatz-/Zeichenformate, unbenutzte Farbfelder und leere Ebenen. Zeigt erst den Bericht, löscht dann auf Wunsch – Gebrauchtes bleibt geschützt. |
| **Version sichern** | `version-sichern.jsx` | Sichert das Dokument und legt zusätzlich eine datierte Kopie im Unterordner „Versionen“ ab. Es wird nie etwas überschrieben oder gelöscht. |
| **Neues Dokument** | `neues-dokument.jsx` | Legt ein neues Dokument aus einer Vorlage an – Visitenkarte 85 × 55 bis Plakat A1 – mit Anschnitt, Rändern und Seitenzahl. Mit Farbfeld Reichschwarz; eigene Vorlagen ergänzt man in einer Tabelle oben im Skript. |
| **Kontaktabzug** | `kontaktabzug.jsx` | Legt alle Seiten als Miniaturen-Übersicht (A4 quer, Spaltenzahl wählbar) als PDF neben der Datei ab – praktisch für Freigaben per Mail. Das Dokument bleibt unangetastet. |
| **Diagramme aus Excel** | `diagramme.jsx` | Erzeugt vollautomatisch Diagramme aus einer Excel- (.xlsx) oder CSV-Tabelle – Säulen, Balken, Linie, Fläche (jeweils auch gestapelt), Kreis, Ring und XY-Streudiagramm. Die Farben kommen aus den **Farbfeldern**, die Schrift aus den **Absatzformaten** des Dokuments. Eine **Live-Vorschau** im Dialog zeigt das Ergebnis schon vor dem Erzeugen und aktualisiert sich bei jeder Einstellung. Dazu viele Feineinstellungen: Zahlenformat (Nachkommastellen + Einheit wie „ €"/„ %"), manuelle Y-Achsengrenzen, Säulen-/Balkenabstand, Linienstärke, Legende unten/oben/rechts, Plot-Hintergrundfläche, Ring-Lochgröße, Kreis-/Ring-Beschriftung (Prozent/Wert/Name), Achsentitel und Sortierung der Kategorien. Alles wird als native, gruppierte Vektorobjekte gezeichnet – frei nachbearbeitbar. |
| **Duplizieren und versetzt** | `duplizieren-und-versetzt.jsx` | InDesigns „Duplizieren und versetzt einfügen“ (Step & Repeat) mit **speicherbaren Voreinstellungen** (benannte Presets + zuletzt verwendete Werte) und **Live-Vorschau** im Dokument. Reihe (Anzahl) oder Raster (Zeilen × Spalten), Versatz vertikal/horizontal mit Einheit, wahlweise als Abstand zwischen den Objekten (für Nutzen-Montagen), Original und Kopien gruppieren. Werte lassen sich per Pfeiltasten ändern (↑/↓ = ±1, mit Umschalt ±10). |
| **Zoom-Export** | `zoom-export.jsx` | Dieselben Zoom- und Exportfunktionen wie die Bedienfelder, aber als schwebende Palette – Rückfallebene für ältere InDesign-Versionen ohne UXP. |
| **Übersatz-Sammler** | `uebersatz-sammler.zip` | Palette: listet alle Textabschnitte mit Übersatz (Seite, Anfang, überstehende Zeichen), Klick springt hin; „Folgeseiten anlegen“ hängt neue Seiten mit verketteten Rahmen an, bis der Text passt. |
| **Grundlinienraster-Prüfer** | `grundlinienraster-pruefer.zip` | Zeigt Rasterweite und Start, zählt Absätze neben dem Raster, listet Formate ohne „am Raster ausrichten“ und setzt das Raster auf Wunsch aus dem Zeilenabstand eines Formats. |
| **Zeichenabweichungen** | `zeichenabweichungen.zip` | Palette: findet Textstellen, die in Schrift, Größe, Farbe oder Laufweite vom Absatzformat abweichen (Fett/Kursiv wahlweise ignoriert), Klick markiert, Zurücksetzen nach Wahl. |
| **Seiten zu Ebenen** | `seiten-zu-ebenen.jsx` | Fasst alle Seiten auf einer Seite zusammen: jede bisherige Seite wird zu einer Ebene („Seite 1“ oben), Position und Stapelreihenfolge bleiben, Musterobjekte (Hintergründe) werden mitgenommen. Ein Rückgängig-Schritt. |
| **Siebdruck-Raster** | `siebdruck-raster.zip` | Verwandelt ausgewählte Flächen in ein Siebdruck-Halbtonraster aus Vektorpunkten (Kreis, Quadrat, Raute, Linie): Rasterweite, Winkel, Deckung und Verlauf einstellbar, Farbe der Fläche bleibt, sauber im Rahmen beschnitten, ein Rückgängig-Schritt. |
| **Schriften-Report** | `schriften-report.zip` | Listet alle Schriften (Typ, Status, Verwendung in Formaten) und ersetzt eine Schrift durch eine andere – im Text und in Absatz-/Zeichenformaten. Auch für fehlende Schriften. |
| **Seiten-Prüfer** | `seiten-pruefer.zip` | Prüft je Seite die Musterseite, überschriebene Musterobjekte und die Seitenzahl-Marke; weist Seiten ohne Musterseite auf Wunsch der häufigsten zu. |
| **Ebenen-Manager** | `ebenen-manager.zip` | Palette für Ebenen: alle zeigen/sperren, per Namensmuster ein-/ausblenden, Preset „Kundenansicht“, Meldung leerer Ebenen. |
| **Objektformate-Regeln** | `objektformate-regeln.zip` | Weist Objekten ohne Objektformat nach Art (Textrahmen, Bildrahmen, leere Rahmen, Linien) ein Format zu, optional mit Zurücksetzen lokaler Abweichungen. |
| **Abweichungen zurücksetzen** | `abweichungen-zuruecksetzen.zip` | Findet Absätze mit lokalen Abweichungen vom Absatzformat („+“) und setzt sie zurück – Fett/Kursiv bleibt standardmäßig erhalten. Mit Probelauf. |
| **Sicherheitsabstand** | `sicherheitsabstand.zip` | Legt Hilfslinien für Sicherheitsabstand und Falze an und markiert Textrahmen, die zu nah am Rand stehen. Anschnitt-Hintergründe werden nicht gemeldet. |
| **Bildunterschriften** | `bildunterschriften.zip` | Erzeugt unter Bildrahmen Bildunterschriften aus den Datei-Metadaten mit eigener Vorlage ({beschreibung} · {ort} · Foto: {autor}). |
| **Tabellen-Putzer** | `tabellen-putzer.zip` | Vereinheitlicht Tabellen: Linien, Zellversatz, Kopfzeile, Zahlenspalten rechtsbündig. |
| **Sprache & Trennung** | `sprache-trennung.zip` | Zeigt die Sprachverteilung und Absätze ohne Silbentrennung und setzt auf Wunsch Sprache und Trennung einheitlich – auch in den Absatzformaten. |
| **Leere Rahmen** | `leere-rahmen.zip` | Palette: findet leere Textrahmen, unsichtbare Rahmen, Linien ohne Kontur, Mini-Objekte, Dubletten und Objekte auf der Montagefläche. Klick markiert, Löschen nur nach Bestätigung. |
| **Text-Lektorat** | `text-lektorat.zip` | Exportiert alle Absätze als Excel-taugliche CSV (Seite, Original, Spalte „Korrigiert“) und spielt Korrekturen zurück – nur der geänderte Teil wird ersetzt, Formatierung bleibt. Geänderte Stellen werden vor dem Überschreiben geprüft. |
| **Liste-Ersetzen** | `liste-ersetzen.zip` | Wendet eine Suchen-/Ersetzen-Liste (CSV, Text oder GREP) auf Dokument oder Auswahl an. Mit „Nur zählen“ als Probelauf, Protokoll mit Trefferzahl je Zeile. |
| **Rahmen-Werkzeuge** | `rahmen-werkzeuge.zip` | Palette: gleiche Breite/Höhe/Größe, Abstände mit festem Wert verteilen, Auswahl ins Raster, Textrahmen an Text anpassen, Bild füllt/passt, Rahmen auf Seite ziehen. |
| **Bemaßung** | `bemassung.zip` | Beschriftet Seitenformat samt Anschnitt und markierte Objekte mit Maßlinien auf einer eigenen, nicht druckenden Ebene – für Plakate, Verpackungen und Druckerei-Abstimmung. Mit einem Klick wieder entfernt. |
| **Verknüpfungen aufräumen** | `verknuepfungen-aufraeumen.zip` | Aktualisiert geänderte Links, sucht fehlende in einem Ordner und verknüpft neu, sammelt alle Verknüpfungen in einen Ordner „Links“ ein. Nichts wird überschrieben oder gelöscht. |
| **Formate-Report** | `formate-report.zip` | Absatzformate als CSV (Schrift, Größe, Zeilenabstand, Verwendung) samt Warnliste für fast gleiche und unbenutzte Formate. Das Dokument bleibt unverändert. |
| **Serien-Check** | `serien-check.zip` | Prüft eine CSV vor der Datenzusammenführung: Spaltenzahl, Dubletten, leere Felder, fehlende Bilddateien (@-Spalten). Schreibt auf Wunsch eine bereinigte, Tab-getrennte UTF-8-Fassung. |
| **Folien-Whiteboard** | `folien-whiteboard.zip` | Exportiert Seiten als JPG-Folien und schreibt eine Liste mit der Überschrift je Seite – Grundlage für Folien-Rahmen im dwbkd-Whiteboard. |
| **Anschnitt ausdehnen** | `anschnitt-ausdehnen.zip` | Zieht randbündige Rechtecke und Textrahmen exakt in den Anschnitt (auch über Doppelseiten); überstehende Rahmen auf Wunsch kürzen. Für Auswahl, Seite oder ganzes Dokument, ein Rückgängig-Schritt. |
| **Farben-Werkzeug** | `farben-werkzeug.zip` | RGB-/Lab-Farbfelder (und auf Wunsch Sonderfarben) in CMYK umwandeln, doppelte Farbfelder zusammenführen, Felder nach Werten benennen. Jede Funktion abwählbar, ein Rückgängig-Schritt. |
| **Stapel-PDF-Export** | `stapel-pdf-export.zip` | Exportiert alle .indd eines Ordners (auf Wunsch mit Unterordnern) mit gewähltem PDF-Preset, ohne die Dokumente sichtbar zu öffnen. Protokoll mit Hinweisen zu fehlenden Verknüpfungen und Übersatz. |
| **Übergabe-Paket** | `uebergabe-paket.zip` | Ein Klick für die Kundenübergabe: sichern, mit Schriften und Verknüpfungen verpacken, PDF beilegen und einen Bericht (Format, Anschnitt, Schriften, Links, Farben) schreiben. |

### Satz-Werkzeuge

| Werkzeug | Datei | Beschreibung |
|---|---|---|
| **Mikrotypografie** | `mikrotypografie-dwb.jsx` | Elf abschaltbare GREP-Regeln in einem Rückgängig-Schritt: geschützte Leerzeichen in Abkürzungen und vor Einheiten, deutsche Anführungszeichen, Apostroph, Auslassungszeichen, Gedankenstrich, Entfernen von Mehrfach-Leerzeichen. Protokoll am Ende. |
| **Hurenkinder & Schusterjungen** | `hurenkinder-schusterjungen-dwb.jsx` | Palette, die typografische Ausreißer aufspürt: einzelne Anfangs-/Schlusszeilen am Spalten- und Rahmenwechsel sowie zu kurze Ausgangszeilen. Klick auf einen Fund springt an die Stelle. |
| **Überdruck & Schwarz-Check** | `ueberdruck-schwarz-check-dwb.jsx` | Prüft typische Druckfallen: Mischschwarz im Text, Registrierfarbe, weiße Flächen auf Überdruck, Überdruck allgemein, Haarlinien. Zwei Funde direkt reparierbar. |

---

## Adobe Illustrator

> Ordner [`illustrator/`](illustrator)

### Bedienfeld (CEP)

| Werkzeug | Datei | Beschreibung |
|---|---|---|
| **dwbkd Skripte** | `dwbkd-skripte-panel.zip` | Andockbares Bedienfeld, das alle Skripte eines Ordners als Schaltflächen auflistet und unverändert startet (Tasten 1–9). Neue Skripte brauchen keine Einrichtung: Datei in den Ordner legen, neu einlesen, fertig. |
| **Skripte dwb (Illustrator)** | `skripte-dwb-ai.zip` | Eigene Skript-Ablage zum Anklicken für Illustrator: Skripte oder Ordner hinterlegen, verschachtelt ordnen, per Ziehen sortieren, in 10 Farben einfärben, per Klick starten – mit Sperre gegen Verschieben. macOS (Windows folgt). |

### Skripte

| Werkzeug | Datei | Beschreibung |
|---|---|---|
| **Siebdruckraster** | `siebdruckraster.jsx` | Wandelt ein Bild oder eine Vektorgrafik in ein grobes Halbtonraster (Siebdruck-Look) um – Tonwerte über Punktgröße, mit Ellipsen, Kreisen, Quadraten, Rauten oder Linien. Rasterweite, Winkel, Gamma und Zufall einstellbar, optional CMYK-Separation mit vier Auszügen, Live-Vorschau. |
| **Flächen vereinen** | `flaechen-vereinen.jsx` | Vereint nebeneinander- und überlappende Flächen zu möglichst wenigen Objekten – fürs Plotten, Cutten und Lasern (z. B. QR-Codes). Optional nach Farbe getrennt; schließt winzige Rundungslücken, damit keine doppelten Schnittlinien bleiben. |
| **Duplizieren & versetzt einfügen** | `duplizieren-versetzt.jsx` | Bringt InDesigns „Duplizieren und versetzt einfügen“ (Step & Repeat) nach Illustrator: Reihe oder Raster, Versatz wahlweise als Abstand, Live-Vorschau mit Gesamtzahl. |
| **Doppelte Linien entfernen** | `doppelte-linien-entfernen.jsx` | Findet deckungsgleich übereinanderliegende Linien und entfernt Dubletten, damit beim Schneiden nicht zweimal auf derselben Kante gefahren wird. Bereich, Genauigkeit und Toleranz einstellbar, reiner Zählmodus zur Vorschau. |
| **Strichlinie in Segmente** | `strichlinie-in-segmente.jsx` | Zerlegt eine gestrichelte Kontur in einzelne, geschlossene Segmentpfade – Grundlage, um eine Strichlinie plotten, cutten oder lasern zu können. Strichmuster, Einheit und Versatz vorgebbar. |
| **Aus Fläche ausschneiden** | `aus-flaeche-ausschneiden.jsx` | Schneidet die darüberliegenden Formen aus einer Grundfläche heraus (Pathfinder „Vorderes Objekt abziehen“), ohne Umweg über das Bedienfeld. |
| **Darunterliegende aufteilen** | `darunterliegende-aufteilen.jsx` | Teilt die darunterliegenden Flächen entlang der ausgewählten Linien auf – als wären sie Messer – und trennt eine Fläche in mehrere Stücke. |

---

## Adobe Acrobat

> Ordner [`acrobat/`](acrobat) · gebaut für **Acrobat Pro** (getestet mit 26.002
> auf macOS). Einmalige Einrichtung per Installer, danach steht das Menü **dwb**
> unter *Bearbeiten* (neue Oberfläche: *☰ Menü ▸ Bearbeiten ▸ dwb*).

| Werkzeug | Datei | Beschreibung |
|---|---|---|
| **dwb Druck-Werkzeuge** | `dwb-druck-werkzeuge.zip` | Menü-Erweiterung (Folder-Level-JavaScript) für die Druckvorstufe. **Anschnitt prüfen** (Seitenboxen in mm, fehlende TrimBox), **Farbräume anzeigen** (wirklich benutzte Farbräume, ICC-Profile mit Namen, Sonderfarben, Output-Intent, PDF/X, Schriftenliste), **Schriften in Pfade** (Acrobats Preflight „Schriften in Kurven konvertieren“, Ergebnis als Kopie), **Bildauflösung prüfen** (effektive ppi über die Transformationsmatrix), **Reinzeichnung prüfen** (Haarlinien, Farbauftrag über 300 %, Tiefschwarz/RGB-Text, Weiß auf Überdrucken, Transparenz, Kommentare/Felder/Ebenen), **Endformat & Anschnitt setzen** (TrimBox/BleedBox aus der MediaBox) und **Hintergrund einfärben** in CMYK oder echter **Sonderfarbe** (HKS/Pantone als echte `/Separation`-Platte oder CMYK-Annäherung). Ein eigener PDF-Parser liest die gespeicherte Datei selbst aus – Acrobats JavaScript kennt sonst keine Farbräume und Inhalte. |

Das Werkzeug ist ein **Plug-in** – etwas aufwändiger als ein Skript. Die
beiliegende Anleitung (`INSTALLATION - bitte zuerst lesen.html`) und der Installer
`installieren.command` führen Schritt für Schritt; danach Acrobat neu starten.

---

## Installation (Kurzüberblick)

- **InDesign – Skripte (`.jsx`):** Im Skripte-Bedienfeld (*Fenster › Hilfsprogramme › Skripte*)
  per Rechtsklick „Im Finder/Explorer anzeigen“ den Ordner *Scripts* öffnen und die Datei
  dort ablegen; danach per Doppelklick starten.
- **InDesign – Bedienfelder (`.zip`, UXP):** ZIP entpacken und die mitgelieferte
  **Anleitung** befolgen (das Komplettpaket enthält Installer für macOS und Windows).
- **Illustrator – Skripte (`.jsx`):** *Datei › Skripten › Anderes Skript …* oder in den
  Skripten-Ordner der Illustrator-Installation legen.
- **Illustrator – Bedienfeld (`.zip`, CEP):** ZIP entpacken und den Ordner in das
  CEP-`extensions`-Verzeichnis legen (siehe beiliegende Anleitung).
- **Acrobat – Plug-in (`.zip`):** ZIP entpacken, `installieren.command` ausführen
  (kopiert die Datei in Acrobats `JavaScripts`-Ordner), Acrobat neu starten – Menü
  **dwb** unter *Bearbeiten*. Siehe beiliegende Anleitung.

Die Komplettpakete (`*-komplett.zip`) bündeln alle Dateien eines Programms; das
InDesign-Paket enthält zusätzlich Installer und eine ausführliche Anleitung.

---

## Lizenz

[MIT](LICENSE) – freie Nutzung, Änderung und Weitergabe unter Nennung des
Urheberrechtshinweises. Zusätzlich gilt der **[Haftungsausschluss](HAFTUNGSAUSSCHLUSS.md)**:
Nutzung ohne Gewähr und auf eigene Gefahr.

© 2026 Daniel W. Bittner · Kommunikationsdesign · <https://dwbkd.de>
