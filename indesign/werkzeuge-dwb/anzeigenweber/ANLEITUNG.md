# Anzeigenweber dwb

Verteilt Anzeigen fester Größe auf die Seiten einer Zeitung. **Anzeigen werden nur verschoben, nie skaliert** – nach jedem Verteilen prüft das Werkzeug Maße und Bildausschnitt nach und nimmt sonst alles zurück.

## In vier Schritten

1. **Merken.** Anzeigen auswählen (Rahmen oder Gruppen, auch auf der Montagefläche) → **Auswahl merken**. Eine Anzeige aus mehreren Teilen vorher gruppieren. Der Name kommt aus dem Dateinamen oder der ersten Textzeile.
2. **Einstellen** (bei Bedarf). In der Liste anklicken, dann **Übernehmen**:
   - *Kennwort* und *Nicht neben*: z. B. Kennwort „Bäckerei“, nicht neben „Bäckerei“ – gilt für die ganze Doppelseite.
   - *Wunschlage*: unten oder außen (am Außenrand).
   - *Festplatz*: bleibt liegen, alles andere wird darum herum gelegt.
3. **Verteilen.** Seiten (leer = alle, sonst z. B. `3-18`), höchster Anteil je Seite, Form, dann **Verteilen**.
   - *Fußband*: Anzeigen stehen unten, darüber bleibt Text. *Winkel*: zusätzlich an einer Seite hoch. *Automatisch* nimmt, was ruhiger sitzt.
   - **Neu mischen ▶** / **◀** blättert durch Varianten. Dieselbe Variantennummer ergibt bei gleichem Stand dasselbe Bild.
   - Gefällt eine Stelle: Anzeige auswählen → **Auswahl festpinnen** → neu mischen.
4. **Prüfen.** **Überlappungen** listet, was unter oder auf Anzeigen liegt (Klick springt hin). **Belegliste sichern…** schreibt „Anzeige → Seite“ als CSV (Semikolon, UTF-8, öffnet in Excel und Numbers).

Jedes Verteilen ist **ein** Rückgängig-Schritt.

## Was nicht passt

bleibt als **Rest** liegen, mit Grund: zu breit oder zu hoch für den Satzspiegel, Anteil ausgeschöpft, nur neben „verbotenen“ Nachbarn Platz, kein Platz am Stück. Reste gehen an ihren alten Platz auf der Montagefläche zurück oder links neben den Bogen.

## Grenzen

- Texte werden nie verändert. Textrahmen werden **nicht umbaut und nicht ausgewichen**, sondern nur unter „Prüfen“ gemeldet. Soll der Text ausweichen, gib der Anzeige eine Konturenführung; dann steht sie dort nur als Hinweis.
- Alle Anzeigen, die breiter oder höher als der Satzspiegel sind (Anschnitt, Panorama), setzt du von Hand und merkst sie als Festplatz.
- Gesperrte, ausgeblendete, gruppiert verschachtelte oder im Text verankerte Anzeigen bleiben liegen.
- Anzeigen auf Seiten außerhalb des gewählten Bereichs bleiben liegen.
- Objekte der **Musterseiten** (z. B. Kolumnentitel) werden nicht geprüft.
- InDesign wählt nur innerhalb eines Druckbogens aus: je Doppelseite bzw. Montagefläche einzeln merken.
- Die Wunschlage wird stark bevorzugt, aber nicht garantiert; verfehlte Wünsche stehen in der Ergebnisliste.
- Wenige Anzeigen ergeben luftige Seiten, sehr volle Bereiche auch mal unruhige. Dann neu mischen, Anteil ändern oder einzelne festpinnen.
- Viele Anzeigen brauchen ein paar Sekunden zum Rechnen.
