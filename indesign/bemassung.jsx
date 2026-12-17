// ============================================================================
// Bemassung.jsx  —  Adobe InDesign                                Version 1.0
// ----------------------------------------------------------------------------
// Beschriftet Seiten und Objekte mit ihren Maßen — für Plakate, Verpackungen
// und die Abstimmung mit der Druckerei:
//   • Seitenformat: „Seite 1 · 210 × 297 mm · Anschnitt 3 mm“ unter jeder Seite
//   • Objekte: Maßlinie + Wert über und links neben den markierten Objekten
// Alles liegt auf einer eigenen, NICHT druckenden Ebene „Bemaßung“ (Farbe
// Registrierung); „Entfernen“ löscht diese Ebene samt Inhalt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;

    var w = new Window("dialog", "Bemaßung");
    w.alignChildren = "left";
    var cS = w.add("checkbox", undefined, "Seitenformat unter jede Seite schreiben"); cS.value = true;
    var cO = w.add("checkbox", undefined, "Markierte Objekte bemaßen"); cO.value = app.selection.length > 0; cO.enabled = app.selection.length > 0;
    var g = w.add("group"); g.add("statictext", undefined, "Schriftgröße (pt):"); var fg = g.add("edittext", undefined, "9"); fg.characters = 4;
    var bg = w.add("group"); bg.alignment = "right";
    var bX = bg.add("button", undefined, "Bemaßung entfernen");
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Beschriften", { name: "ok" });
    var entfernen = false;
    bX.onClick = function () { entfernen = true; w.close(1); };
    if (w.show() !== 1) return;

    function ebene() {
        var l = doc.layers.itemByName("Bemaßung");
        if (!l.isValid) { l = doc.layers.add({ name: "Bemaßung" }); l.printable = false; }
        l.locked = false; l.visible = true;
        return l;
    }
    function fmt(x) { return (Math.round(x * 10) / 10).toString().replace(".", ",").replace(/,0$/, ""); }

    function los() {
        var vp = doc.viewPreferences, h = vp.horizontalMeasurementUnits, v = vp.verticalMeasurementUnits, o = vp.rulerOrigin;
        vp.horizontalMeasurementUnits = vp.verticalMeasurementUnits = MeasurementUnits.MILLIMETERS;
        vp.rulerOrigin = RulerOrigin.SPREAD_ORIGIN;
        try {
            if (entfernen) {
                var l0 = doc.layers.itemByName("Bemaßung");
                if (l0.isValid) l0.remove();
                return;
            }
            var l = ebene(), pt = parseFloat(String(fg.text).replace(",", ".")) || 9, i;
            var reg = doc.swatches.itemByName("Registration"); if (!reg.isValid) reg = doc.swatches.itemByName("[Registration]");
            var farbe = reg.isValid ? reg : doc.swatches[0];

            function text(sp, inhalt, x, y, rechts) {
                var tf = sp.textFrames.add(l, undefined, undefined, { geometricBounds: [y, x, y + 5, x + 60] });
                tf.contents = inhalt;
                tf.texts[0].pointSize = pt; tf.texts[0].fillColor = farbe;
                tf.textFramePreferences.insetSpacing = [0, 0, 0, 0];
                tf.textFramePreferences.autoSizingType = AutoSizingTypeEnum.HEIGHT_AND_WIDTH;
                if (rechts) { var b = tf.geometricBounds; tf.move(undefined, [(-(b[3] - b[1]) - 0) + "mm", 0]); }
                return tf;
            }
            function linie(sp, x1, y1, x2, y2) {
                var gl = sp.graphicLines.add(l, undefined, undefined, { strokeWeight: 0.25, strokeColor: farbe });
                gl.paths[0].entirePath = [[x1, y1], [x2, y2]];
                try { gl.leftLineEnd = ArrowHead.TRIANGLE_ARROW_HEAD; gl.rightLineEnd = ArrowHead.TRIANGLE_ARROW_HEAD; } catch (e) {}
            }

            if (cS.value) {
                var dp = doc.documentPreferences, bl = dp.documentBleedTopOffset;
                for (i = 0; i < doc.pages.length; i++) {
                    var pg = doc.pages[i], b = pg.bounds;
                    text(pg.parent, "Seite " + pg.name + " · " + fmt(b[3] - b[1]) + " × " + fmt(b[2] - b[0]) +
                         " mm · Anschnitt " + fmt(bl) + " mm", b[1], b[2] + bl + 3, false);
                }
            }
            if (cO.value) {
                var sel = app.selection;
                for (i = 0; i < sel.length; i++) {
                    var it = sel[i], gb, sp;
                    try { gb = it.geometricBounds; sp = it.parentPage ? it.parentPage.parent : null; } catch (e) { continue; }
                    if (!sp) continue;
                    var bw = gb[3] - gb[1], bh = gb[2] - gb[0];
                    linie(sp, gb[1], gb[0] - 4, gb[3], gb[0] - 4);
                    text(sp, fmt(bw) + " mm", gb[1] + bw / 2 - 6, gb[0] - 4 - pt * 0.5, false);
                    linie(sp, gb[1] - 4, gb[0], gb[1] - 4, gb[2]);
                    text(sp, fmt(bh) + " mm", gb[1] - 4 - 2, gb[0] + bh / 2 - 1.5, true);
                }
            }
        } finally { vp.horizontalMeasurementUnits = h; vp.verticalMeasurementUnits = v; vp.rulerOrigin = o; }
    }
    app.doScript(los, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Bemaßung");
})();
