#target indesign
// Siebdruck-Raster – dwbkd
// Verwandelt ausgewählte Flächen (Rechtecke, Ellipsen, Polygone mit Füllfarbe) in ein
// Siebdruck-Halbtonraster aus Vektorpunkten: Kreis, Quadrat, Raute oder Linien.
// Rasterweite, Winkel und Deckung einstellbar; auf Wunsch mit Verlauf (Deckung Start → Ende
// in beliebiger Richtung). Die Punkte haben die Füllfarbe der Fläche, sitzen als Inhalt
// im Rahmen (also sauber beschnitten) und bleiben frei bearbeitbar. Ein Rückgängig-Schritt.
// Grenzen: Kreise bis 78 % Deckung, Rauten bis 50 % (darüber würden sie sich überlappen) –
// für dunklere Töne „Quadrat“ oder „Linie“ nehmen. Verlaufsfüllungen und Bildrahmen werden übersprungen.
// © 2026 dwbkd · www.dwbkd.de
(function () {
    if (app.documents.length === 0) { alert("Bitte zuerst ein Dokument öffnen."); return; }
    var doc = app.activeDocument;
    var ziele = [], uebersprungen = 0;
    for (var i = 0; i < app.selection.length; i++) {
        var s = app.selection[i], t = s.constructor.name;
        var ok = (t === "Rectangle" || t === "Oval" || t === "Polygon");
        try { if (ok && (s.fillColor.name === "None" || s.fillColor.model === undefined || s.allGraphics.length > 0 || s.fillColor.constructor.name === "Gradient")) ok = false; } catch (e) { ok = false; }
        if (ok) ziele.push(s); else uebersprungen++;
    }
    if (!ziele.length) { alert("Bitte mindestens eine Fläche (Rechteck, Ellipse oder Polygon mit Füllfarbe) auswählen."); return; }

    // ---- Dialog -------------------------------------------------------------
    var last = {}; try { var l = app.extractLabel("dwbSiebdruckRaster"); if (l) last = eval("(" + l + ")"); } catch (e) {}
    function wert(k, d) { return last[k] !== undefined ? last[k] : d; }
    var w = new Window("dialog", "Siebdruck-Raster");
    w.orientation = "column"; w.alignChildren = "fill"; w.margins = 16; w.spacing = 10;
    var g = w.add("group"); g.orientation = "column"; g.alignChildren = "left";
    function zeile(text, wertStart) {
        var r = g.add("group"); var st = r.add("statictext", undefined, text); st.preferredSize.width = 170;
        var f = r.add("edittext", undefined, String(wertStart)); f.preferredSize.width = 70; return f;
    }
    var fWeite = zeile("Rasterweite (mm)", wert("weite", 2));
    var fWinkel = zeile("Rasterwinkel (°)", wert("winkel", 45));
    var rForm = g.add("group"); rForm.add("statictext", undefined, "Punktform").preferredSize.width = 170;
    var dForm = rForm.add("dropdownlist", undefined, ["Kreis", "Quadrat", "Raute", "Linie"]); dForm.selection = wert("form", 0);
    var fStart = zeile("Deckung Start (%)", wert("start", 40));
    var fEnde = zeile("Deckung Ende (%)", wert("ende", 40));
    var fRicht = zeile("Verlauf nach (° 0=rechts, 90=oben)", wert("richtung", 90));
    var cEnt = w.add("checkbox", undefined, "Ursprüngliche Füllung der Fläche entfernen"); cEnt.value = wert("entfernen", true);
    w.add("statictext", undefined, ziele.length + " Fläche(n)" + (uebersprungen ? ", " + uebersprungen + " übersprungen" : "") + " · Start = Ende → gleichmäßig, sonst Verlauf", { multiline: false });
    var b = w.add("group"); b.alignment = "right"; b.add("button", undefined, "Abbrechen", { name: "cancel" }); b.add("button", undefined, "Raster erzeugen", { name: "ok" });
    if (w.show() !== 1) return;

    function zahl(f, d, mn, mx) { var v = parseFloat(String(f.text).replace(",", ".")); if (isNaN(v)) v = d; return Math.max(mn, Math.min(mx, v)); }
    var P = { weite: zahl(fWeite, 2, 0.2, 50), winkel: zahl(fWinkel, 45, -360, 360), form: dForm.selection.index,
              start: zahl(fStart, 40, 0, 100), ende: zahl(fEnde, 40, 0, 100), richtung: zahl(fRicht, 90, -360, 360), entfernen: cEnt.value };
    try { app.insertLabel("dwbSiebdruckRaster", P.toSource()); } catch (e) {}

    // ---- Rechnen ------------------------------------------------------------
    var MAXDECK = [0.785, 1, 0.5, 1];                      // je Form: größte Deckung ohne Überlappung
    var rad = Math.PI / 180, summe = 0, fehler = 0, gekappt = false;
    var altEinheit = app.scriptPreferences.measurementUnit;

    function kreis(cx, cy, r) {
        var k = 0.5523 * r;
        return [[[cx - k, cy - r], [cx, cy - r], [cx + k, cy - r]], [[cx + r, cy - k], [cx + r, cy], [cx + r, cy + k]],
                [[cx + k, cy + r], [cx, cy + r], [cx - k, cy + r]], [[cx - r, cy + k], [cx - r, cy], [cx - r, cy - k]]];
    }
    function viereck(cx, cy, hx, hy, e1x, e1y, e2x, e2y) {   // Rechteck mit Halbachsen hx (entlang e1) und hy (entlang e2)
        return [[cx - e1x * hx - e2x * hy, cy - e1y * hx - e2y * hy], [cx + e1x * hx - e2x * hy, cy + e1y * hx - e2y * hy],
                [cx + e1x * hx + e2x * hy, cy + e1y * hx + e2y * hy], [cx - e1x * hx + e2x * hy, cy - e1y * hx + e2y * hy]];
    }

    function rastern(rahmen) {
        var gb = rahmen.geometricBounds;                   // [y1, x1, y2, x2]
        var x1 = gb[1], y1 = gb[0], x2 = gb[3], y2 = gb[2];
        var cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
        var pitch = P.weite, th = P.winkel * rad;
        var e1x = Math.cos(th), e1y = -Math.sin(th), e2x = Math.sin(th), e2y = Math.cos(th);
        var dx = Math.cos(P.richtung * rad), dy = -Math.sin(P.richtung * rad);
        var ecken = [[x1, y1], [x2, y1], [x1, y2], [x2, y2]], tmin = 1e9, tmax = -1e9;
        for (var q = 0; q < 4; q++) { var tt = ecken[q][0] * dx + ecken[q][1] * dy; if (tt < tmin) tmin = tt; if (tt > tmax) tmax = tt; }
        var span = (tmax - tmin) || 1;
        var R = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) / 2 + pitch, N = Math.ceil(R / pitch);
        var maxD = MAXDECK[P.form];
        function deckung(px, py) {
            var t = ((px * dx + py * dy) - tmin) / span; t = t < 0 ? 0 : (t > 1 ? 1 : t);
            var c = (P.start + (P.ende - P.start) * t) / 100; if (c > maxD) { c = maxD; gekappt = true; } return c;
        }
        var seite = rahmen.parent, punkte = [], i, j;
        function polygonOben() { return seite.polygons.add({ itemLayer: rahmen.itemLayer, fillColor: rahmen.fillColor, fillTint: rahmen.fillTint, strokeColor: "None" }); }
        var chunks = [], cur = null, n = 0;
        function neuerPfad(pts) {
            if (!cur || n >= 300) { cur = polygonOben(); chunks.push(cur); cur.paths.item(0).entirePath = pts; n = 1; return; }
            cur.paths.add().entirePath = pts; n++;
        }
        var anzahl = 0;
        if (P.form === 3) {                                // Linien: je Zeile ein Streifen mit wechselnder Breite
            for (j = -N; j <= N; j++) {
                var oben = [], unten = [];
                for (i = -N; i <= N + 1; i++) {
                    var ux = cx + e1x * i * pitch + e2x * j * pitch, uy = cy + e1y * i * pitch + e2y * j * pitch;
                    if (ux < x1 - pitch * 2 || ux > x2 + pitch * 2 || uy < y1 - pitch * 2 || uy > y2 + pitch * 2) { if (oben.length) { if (oben.length > 1) { neuerPfad(oben.concat(unten.reverse())); anzahl++; } oben = []; unten = []; } continue; }
                    var hw = deckung(ux, uy) * pitch / 2;
                    if (hw < 0.005) { if (oben.length > 1) { neuerPfad(oben.concat(unten.reverse())); anzahl++; } oben = []; unten = []; continue; }
                    oben.push([ux - e2x * hw, uy - e2y * hw]); unten.push([ux + e2x * hw, uy + e2y * hw]);
                }
                if (oben.length > 1) { neuerPfad(oben.concat(unten.reverse())); anzahl++; }
            }
        } else {
            for (i = -N; i <= N; i++) for (j = -N; j <= N; j++) {
                var px = cx + e1x * i * pitch + e2x * j * pitch, py = cy + e1y * i * pitch + e2y * j * pitch;
                if (px < x1 - pitch || px > x2 + pitch || py < y1 - pitch || py > y2 + pitch) continue;
                var c = deckung(px, py); if (c < 0.01) continue;
                if (P.form === 0) neuerPfad(kreis(px, py, pitch * Math.sqrt(c / Math.PI)));
                else if (P.form === 1) { var h = pitch * Math.sqrt(c) / 2; neuerPfad(viereck(px, py, h, h, e1x, e1y, e2x, e2y)); }
                else { var h2 = pitch * Math.sqrt(c) / 2, sq = Math.SQRT1_2;   // um 45° gedrehtes Quadrat
                       neuerPfad(viereck(px, py, h2, h2, (e1x + e2x) * sq, (e1y + e2y) * sq, (e2x - e1x) * sq, (e2y - e1y) * sq)); }
                anzahl++;
            }
        }
        if (!chunks.length) return 0;
        var inhalt = chunks.length > 1 ? doc.groups.add(chunks) : chunks[0];
        app.select(inhalt); app.cut(); app.select(rahmen); app.pasteInto();
        if (P.entfernen) rahmen.fillColor = doc.swatches.itemByName("None");
        return anzahl;
    }

    var schaetzung = 0;
    app.scriptPreferences.measurementUnit = MeasurementUnits.MILLIMETERS;
    for (var z1 = 0; z1 < ziele.length; z1++) { var g1 = ziele[z1].geometricBounds; schaetzung += ((g1[3] - g1[1]) * (g1[2] - g1[0])) / (P.weite * P.weite); }
    if (schaetzung > 30000 && !confirm("Das erzeugt rund " + Math.round(schaetzung) + " Punkte – das kann einige Minuten dauern.\nTrotzdem fortfahren?")) { app.scriptPreferences.measurementUnit = altEinheit; return; }

    var altRedraw = app.scriptPreferences.enableRedraw;
    try {
        app.scriptPreferences.enableRedraw = false;
        app.doScript(function () {
            for (var k = 0; k < ziele.length; k++) { try { summe += rastern(ziele[k]); } catch (e) { fehler++; $.writeln("Raster: " + e); } }
        }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Siebdruck-Raster");
    } finally { app.scriptPreferences.enableRedraw = altRedraw; app.scriptPreferences.measurementUnit = altEinheit; }
    alert(summe + " Rasterpunkte/-streifen auf " + (ziele.length - fehler) + " Fläche(n) erzeugt." + (fehler ? "\n" + fehler + " Fläche(n) ließen sich nicht rastern." : "") +
          (gekappt ? "\nHinweis: Deckung wurde bei dieser Punktform auf das Maximum begrenzt." : ""));
})();
