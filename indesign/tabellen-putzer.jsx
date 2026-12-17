// ============================================================================
// Tabellen-Putzer.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Vereinheitlicht markierte Tabellen (Tabelle, Zelle oder Textrahmen markieren):
//   • Linien: waagerechte Trennlinien einheitlich (Stärke), senkrechte weg
//     oder gleich, Außenlinie wahlweise
//   • Zellversatz: gleicher Innenabstand in allen Zellen
//   • Kopfzeile: erste Zeile als Kopfzeile (wiederholt sich über Seiten)
//   • Zahlenspalten rechtsbündig (Spalte zählt als Zahlenspalte, wenn über
//     80 % der Zellen Zahlen/Beträge/Prozent sind)
// Tabellen mit verbundenen Zellen werden so gut es geht behandelt; nicht
// bearbeitbare Zellen werden übersprungen. Ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }

    var tabellen = [], sel = app.selection, i, j;
    function tabellenIn(obj) {
        try {
            var n = obj.constructor.name;
            if (n === "Table") tabellen.push(obj);
            else if (n === "Cell") tabellen.push(obj.parent);
            else if (n === "TextFrame") for (j = 0; j < obj.tables.length; j++) tabellen.push(obj.tables[j]);
            else if (obj.parent && obj.parent.constructor.name === "Cell") tabellen.push(obj.parent.parent);
            else if (obj.tables) for (j = 0; j < obj.tables.length; j++) tabellen.push(obj.tables[j]);
        } catch (e) {}
    }
    for (i = 0; i < sel.length; i++) tabellenIn(sel[i]);
    var seen = {}, eind = [];
    for (i = 0; i < tabellen.length; i++) { var id = tabellen[i].id; if (!seen[id]) { seen[id] = 1; eind.push(tabellen[i]); } }
    tabellen = eind;
    if (!tabellen.length) { alert("Bitte eine Tabelle, Zelle oder einen Textrahmen mit Tabelle markieren."); return; }

    var w = new Window("dialog", "Tabellen-Putzer (" + tabellen.length + " Tabelle" + (tabellen.length > 1 ? "n" : "") + ")");
    w.alignChildren = "left";
    var c1 = w.add("checkbox", undefined, "Waagerechte Linien einheitlich:"); c1.value = true;
    var g1 = w.add("group"); g1.add("statictext", undefined, "   Stärke (pt):"); var fs = g1.add("edittext", undefined, "0,5"); fs.characters = 4;
    var c2 = w.add("checkbox", undefined, "Senkrechte Linien entfernen"); c2.value = true;
    var c3 = w.add("checkbox", undefined, "Außenlinie entfernen"); c3.value = false;
    var c4 = w.add("checkbox", undefined, "Zellversatz einheitlich:"); c4.value = true;
    var g4 = w.add("group"); g4.add("statictext", undefined, "   mm:"); var fz = g4.add("edittext", undefined, "1"); fz.characters = 4;
    var c5 = w.add("checkbox", undefined, "Erste Zeile als Kopfzeile (wiederholen)"); c5.value = true;
    var c6 = w.add("checkbox", undefined, "Zahlenspalten rechtsbündig"); c6.value = true;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Putzen", { name: "ok" });
    if (w.show() !== 1) return;

    var staerke = parseFloat(fs.text.replace(",", ".")) || 0.5, versatz = parseFloat(fz.text.replace(",", ".")) || 0;
    var istZahl = /^[\s\d.,+\-–−%€$()]*\d[\s\d.,+\-–−%€$()]*$/;
    var stat = { zellen: 0, spalten: 0, fehler: 0 };

    function lauf() {
        var vp = app.activeDocument.viewPreferences, h = vp.horizontalMeasurementUnits;
        vp.horizontalMeasurementUnits = MeasurementUnits.MILLIMETERS;
        try {
            for (var t = 0; t < tabellen.length; t++) {
                var tb = tabellen[t], zellen = tb.cells.everyItem().getElements(), z;
                for (z = 0; z < zellen.length; z++) {
                    var c = zellen[z];
                    try {
                        if (c1.value) { c.topEdgeStrokeWeight = staerke; c.bottomEdgeStrokeWeight = staerke; c.topEdgeStrokeColor = c.topEdgeStrokeColor; }
                        if (c2.value) { c.leftEdgeStrokeWeight = 0; c.rightEdgeStrokeWeight = 0; }
                        if (c4.value) { c.topInset = versatz; c.bottomInset = versatz; c.leftInset = versatz; c.rightInset = versatz; }
                        stat.zellen++;
                    } catch (e) { stat.fehler++; }
                }
                if (c3.value) {
                    try {
                        var rows = tb.rows.length, cols = tb.columns.length;
                        tb.rows[0].cells.everyItem().topEdgeStrokeWeight = 0;
                        tb.rows[rows - 1].cells.everyItem().bottomEdgeStrokeWeight = 0;
                        tb.columns[0].cells.everyItem().leftEdgeStrokeWeight = 0;
                        tb.columns[cols - 1].cells.everyItem().rightEdgeStrokeWeight = 0;
                    } catch (e) { stat.fehler++; }
                }
                if (c5.value) { try { if (tb.headerRowCount < 1) tb.headerRowCount = 1; } catch (e) { stat.fehler++; } }
                if (c6.value) {
                    for (var k = 0; k < tb.columns.length; k++) {
                        try {
                            var cs = tb.columns[k].cells.everyItem().getElements(), nZ = 0, nG = 0, m;
                            for (m = (tb.headerRowCount > 0 ? 1 : 0); m < cs.length; m++) {
                                var txt = String(cs[m].contents).replace(/^\s+|\s+$/g, "");
                                if (txt === "") continue;
                                nG++; if (istZahl.test(txt)) nZ++;
                            }
                            if (nG >= 2 && nZ / nG > 0.8) {
                                for (m = 0; m < cs.length; m++) cs[m].paragraphs.everyItem().justification = Justification.RIGHT_ALIGN;
                                stat.spalten++;
                            }
                        } catch (e) { stat.fehler++; }
                    }
                }
            }
        } finally { vp.horizontalMeasurementUnits = h; }
    }
    app.doScript(lauf, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Tabellen-Putzer");
    alert(stat.zellen + " Zellen bearbeitet, " + stat.spalten + " Zahlenspalte(n) rechtsbündig." + (stat.fehler ? "\n" + stat.fehler + " Elemente übersprungen." : ""));
})();
