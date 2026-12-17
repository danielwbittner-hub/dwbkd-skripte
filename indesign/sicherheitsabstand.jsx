// ============================================================================
// Sicherheitsabstand.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Legt auf jeder Seite Hilfslinien für den Sicherheitsabstand (Text/Logos
// dürfen nicht näher an den Rand) und optional für Falze an. Meldet Textrahmen,
// die in den Sicherheitsbereich ragen, und markiert sie. Rahmen, die über den
// Rand hinaus in den Anschnitt laufen (Hintergründe), werden nicht gemeldet.
// Die Linien liegen auf der Ebene „Sicherheit“ (nicht druckend).
// Falze: Abstände vom linken Seitenrand in mm, durch Komma, z. B. „99, 198“.
// Ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;

    var w = new Window("dialog", "Sicherheitsabstand");
    w.alignChildren = "left";
    var g = w.add("group"); g.add("statictext", undefined, "Sicherheitsabstand (mm):"); var fa = g.add("edittext", undefined, "5"); fa.characters = 5;
    var g2 = w.add("group"); g2.add("statictext", undefined, "Falze von links (mm):"); var ff = g2.add("edittext", undefined, ""); ff.characters = 16;
    var cH = w.add("checkbox", undefined, "Hilfslinien anlegen"); cH.value = true;
    var cM = w.add("checkbox", undefined, "Verletzer melden und markieren"); cM.value = true;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Los", { name: "ok" });
    if (w.show() !== 1) return;

    var abst = parseFloat(String(fa.text).replace(",", ".")) || 5;
    var falze = [];
    var teile = String(ff.text).split(","), i;
    for (i = 0; i < teile.length; i++) { var v = parseFloat(teile[i].replace(",", ".")); if (!isNaN(v)) falze.push(v); }

    var verletzer = [], guides = 0;
    function lauf() {
        var vp = doc.viewPreferences, h = vp.horizontalMeasurementUnits, v = vp.verticalMeasurementUnits, o = vp.rulerOrigin;
        vp.horizontalMeasurementUnits = vp.verticalMeasurementUnits = MeasurementUnits.MILLIMETERS; vp.rulerOrigin = RulerOrigin.SPREAD_ORIGIN;
        try {
            var l = doc.layers.itemByName("Sicherheit");
            if (cH.value && !l.isValid) { l = doc.layers.add({ name: "Sicherheit" }); l.printable = false; }
            for (var p = 0; p < doc.pages.length; p++) {
                var pg = doc.pages[p], b = pg.bounds;     // [oben, links, unten, rechts]
                if (cH.value) {
                    var def = [[HorizontalOrVertical.HORIZONTAL, b[0] + abst], [HorizontalOrVertical.HORIZONTAL, b[2] - abst], [HorizontalOrVertical.VERTICAL, b[1] + abst], [HorizontalOrVertical.VERTICAL, b[3] - abst]];
                    for (var f = 0; f < falze.length; f++) def.push([HorizontalOrVertical.VERTICAL, b[1] + falze[f]]);
                    for (var d = 0; d < def.length; d++) {
                        var gd = pg.guides.add(l, { orientation: def[d][0], location: def[d][1], guideColor: d < 4 ? UIColors.MAGENTA : UIColors.CYAN, fitToPage: true });
                        guides++;
                    }
                }
                if (cM.value) {
                    var tfs = pg.textFrames.everyItem().getElements();
                    for (var t = 0; t < tfs.length; t++) {
                        var tf = tfs[t], g = tf.geometricBounds;
                        if (tf.contents === "") continue;
                        // läuft über den Rand hinaus = Hintergrund/Anschnitt: ignorieren
                        if (g[0] < b[0] || g[1] < b[1] || g[2] > b[2] || g[3] > b[3]) continue;
                        if (g[0] < b[0] + abst || g[1] < b[1] + abst || g[2] > b[2] - abst || g[3] > b[3] - abst) verletzer.push(tf);
                    }
                }
            }
        } finally { vp.horizontalMeasurementUnits = h; vp.verticalMeasurementUnits = v; vp.rulerOrigin = o; }
    }
    app.doScript(lauf, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Sicherheitsabstand");
    if (verletzer.length) { try { app.select(verletzer); } catch (e) {} }
    alert((cH.value ? guides + " Hilfslinien angelegt.\n" : "") + (cM.value ? verletzer.length + " Textrahmen im Sicherheitsbereich" + (verletzer.length ? " (markiert)." : ".") : ""));
})();
