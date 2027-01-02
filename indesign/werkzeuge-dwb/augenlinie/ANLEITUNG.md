# Augenlinie dwb

Mehrere Porträts markieren, ein Klick: Alle Augen liegen auf einer Linie, die Köpfe sind gleich groß.
Verschoben und skaliert wird nur das Bild **im** Rahmen (proportional), die Rahmen bleiben stehen.
Ein Rückgängig-Schritt (⌘Z) nimmt alles zurück. Die Gesichtserkennung läuft auf deinem Mac, nichts wird verschickt.

## So geht's
1. Bildrahmen einer Doppelseite markieren (Gruppen und Bildunterschriften dürfen mit dabei sein).
2. **Augen ausrichten**.
3. In der Liste steht zu jedem Bild, was passiert ist. Ein Klick springt zum Rahmen.

## Einstellungen
- **Augenhöhe**: Abstand der Augen von der Rahmen-Oberkante in Prozent (Vorgabe 40).
- **Kopfgröße**: *angleichen* nimmt den Median der Auswahl, *feste Größe* deinen Wert,
  *unverändert* lässt die Größe (außer das Bild füllt den Rahmen sonst nicht).
  Gemessen wird das Gesicht, etwa von der Stirn bis zum Kinn, ohne Frisur.
- **Augenlinie**: *je Rahmen* oder *wie im ersten Rahmen*: eine gemeinsame Höhe auf der Seite.
  Der erste ist der oberste, bei gleicher Höhe der linkeste.
- **Blickraum**: Ist ein Kopf gedreht (ab etwa 10°, voll ab 30°), bekommt die Blickseite mehr Platz. Gespiegelt wird nie.
- **Freisteller: Lücken erlaubt**: gilt nur für Bilder mit echter Transparenz (PNG, PSD, TIFF) oder
  Freistellungspfad. Sie dürfen den Rahmen offen lassen und treffen die Linie immer.

## Hinweise in der Liste
- **zu knapp fotografiert**: Ein normales Foto füllt immer den Rahmen. Reicht das Motiv nicht, bleibt der Kopf
  größer oder die Augen bleiben neben der Linie. Passt es mit einer anderen Augenhöhe, nennt die Statuszeile den Wert.
- **schaut aus der Doppelseite hinaus**: Bild tauschen oder auf die andere Seite setzen.
- **nur noch … ppi**: Durch das Vergrößern unter 250 ppi.
- **Freisteller schwebt**: Der Körper ist unten abgeschnitten und erreicht die Rahmenkante nicht.
- **Nicht angefasst**: kein Gesicht, Verknüpfung fehlt oder veraltet, eingebettet, PDF/EPS, gedreht, gespiegelt,
  geschert oder gesperrt.

## Grenzen
- Bei mehreren Gesichtern zählt das größte. Gruppenfotos bitte von Hand prüfen.
- Ein zweiter Lauf mit derselben Auswahl ändert nichts. Nimmst du Bilder dazu, kann sich der Median ändern.
- InDesign markiert nur Objekte eines Druckbogens. Für mehrere Seiten mit gleicher Kopfgröße *feste Größe* wählen.
- Starke Profile, Masken, Helme oder sehr kleine Gesichter werden eventuell nicht erkannt.
- Ganz gesperrte Rahmen lässt InDesign gar nicht erst markieren, sie tauchen dann nicht in der Liste auf.
- Nur Mac.
