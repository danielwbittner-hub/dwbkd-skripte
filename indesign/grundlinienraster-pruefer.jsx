// ============================================================================
// Grundlinienraster-Pruefer.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Prüft das Grundlinienraster:
//   • zeigt Rasterweite und Start des Dokuments
//   • zählt Absätze, deren erste Grundlinie NICHT auf dem Raster liegt
//   • listet Absatzformate, die benutzt werden, aber nicht „am Raster
//     ausrichten“ (Fließtext-Formate sind meist gewollt, Überschriften oft nicht)
// Auf Wunsch: Raster aus dem Zeilenabstand eines Formats setzen (Start am oberen
// Seitenrand) und/oder gewählten Formaten „am Raster ausrichten“ einschalten.
// Ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument, gp = doc.gridPreferences, i;

    function formate() {
        var out = [], ps = doc.allParagraphStyles, k;
        for (k = 0; k < ps.length; k++) if (ps[k].name.charAt(0) !== "[") out.push(ps[k]);
        return out;
    }
    var fm = formate();
    if (!fm.length) { alert("Keine eigenen Absatzformate vorhanden."); return; }

    // Verwendung zählen
    var zaehl = {}, st = doc.stories.everyItem().getElements(), s, k, arr;
    for (s = 0; s < st.length; s++) { try { arr = st[s].paragraphs.everyItem().appliedParagraphStyle; for (k = 0; k < arr.length; k++) zaehl[arr[k].id] = (zaehl[arr[k].id] || 0) + 1; } catch (e) {} }

    // Absätze neben dem Raster
    var vp = doc.viewPreferences, hu = vp.horizontalMeasurementUnits, vu = vp.verticalMeasurementUnits, ro = vp.rulerOrigin;
    vp.horizontalMeasurementUnits = vp.verticalMeasurementUnits = MeasurementUnits.POINTS; vp.rulerOrigin = RulerOrigin.PAGE_ORIGIN;
    var div = gp.baselineDivision, start = gp.baselineStart, daneben = 0, geprueft = 0;
    try {
        var margeOben = 0;
        for (s = 0; s < st.length && geprueft < 3000; s++) {
            var ps = st[s].paragraphs.everyItem().getElements();
            for (k = 0; k < ps.length && geprueft < 3000; k++) {
                try {
                    var p = ps[k]; if (!p.appliedParagraphStyle.alignToBaseline) continue;
                    var pg = p.parentTextFrames[0].parentPage; if (!pg) continue;
                    var bl = p.lines[0].baseline;
                    var rel = gp.baselineGridRelativeOption === BaselineGridRelativeOption.TOP_OF_MARGIN_OF_BASELINE_GRID_RELATIVE_OPTION ? pg.marginPreferences.top : 0;
                    var diff = ((bl - (start + rel)) % div + div) % div;
                    geprueft++;
                    if (diff > 0.3 && div - diff > 0.3) daneben++;
                } catch (e) {}
            }
        }
    } finally { vp.horizontalMeasurementUnits = hu; vp.verticalMeasurementUnits = vu; vp.rulerOrigin = ro; }

    var w = new Window("dialog", "Grundlinienraster-Prüfer");
    w.alignChildren = "fill";
    w.add("statictext", undefined, "Raster: " + Math.round(div * 100) / 100 + " pt, Start " + Math.round(start * 100) / 100 + " pt · " + daneben + " von " + geprueft + " Rasterabsätzen liegen neben dem Raster.");
    var lb = w.add("listbox", undefined, [], { numberOfColumns: 4, showHeaders: true, columnTitles: ["Format", "Zeilenabstand", "am Raster", "Absätze"], columnWidths: [220, 90, 80, 70], multiselect: true });
    lb.preferredSize = [520, 240];
    for (i = 0; i < fm.length; i++) {
        var n = zaehl[fm[i].id] || 0, ld = ""; try { ld = fm[i].leading === Leading.AUTO ? "auto" : fm[i].leading; } catch (e) {}
        var it = lb.add("item", fm[i].name); it.subItems[0].text = String(ld); it.subItems[1].text = fm[i].alignToBaseline ? "ja" : "–"; it.subItems[2].text = String(n);
    }
    var cR = w.add("checkbox", undefined, "Raster auf den Zeilenabstand des ERSTEN markierten Formats setzen (Start am Seitenrand oben)");
    var cA = w.add("checkbox", undefined, "Markierten Formaten „am Raster ausrichten“ einschalten");
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Schließen", { name: "cancel" });
    bg.add("button", undefined, "Anwenden", { name: "ok" });
    if (w.show() !== 1 || !lb.selection) return;
    var sel = lb.selection.length === undefined ? [lb.selection] : lb.selection, msg = [];
    app.doScript(function () {
        var j;
        if (cR.value) {
            var ld2 = fm[sel[0].index].leading;
            if (typeof ld2 === "number") {
                gp.baselineDivision = ld2; gp.baselineStart = doc.pages[0].marginPreferences.top;
                gp.baselineGridRelativeOption = BaselineGridRelativeOption.TOP_OF_PAGE_OF_BASELINE_GRID_RELATIVE_OPTION;
                msg.push("Raster: " + ld2 + " pt");
            } else msg.push("Format hat automatischen Zeilenabstand – Raster nicht geändert.");
        }
        if (cA.value) { for (j = 0; j < sel.length; j++) try { fm[sel[j].index].alignToBaseline = true; } catch (e) {} msg.push(sel.length + " Format(e) am Raster"); }
    }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Grundlinienraster");
    alert(msg.join("\n") || "Nichts geändert.");
})();
