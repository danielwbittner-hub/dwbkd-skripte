// ============================================================================
// Schriften-Report.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Listet alle Schriften des Dokuments (Familie, Schnitt, Typ, Status) und wo
// sie über Formate verwendet werden. Dazu „Schrift ersetzen“: tauscht eine
// Schrift gegen eine andere — im Text UND in Absatz-/Zeichenformaten.
// Fehlende Schriften lassen sich damit ersetzen (aktivieren kann das Skript
// sie nicht). Schriften in platzierten PDFs/INDDs sieht InDesign nicht.
// Ein Rückgängig-Schritt je Ersetzung.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;

    function gleich(a, b) { try { return a.name === b.name; } catch (e) { return false; } }
    function formateMit(font) {
        var out = [], i;
        var ps = doc.allParagraphStyles, cs = doc.allCharacterStyles;
        for (i = 0; i < ps.length; i++) try { if (gleich(ps[i].appliedFont, font)) out.push(ps[i].name); } catch (e) {}
        for (i = 0; i < cs.length; i++) try { if (cs[i].appliedFont && gleich(cs[i].appliedFont, font)) out.push(cs[i].name + " (Zeichen)"); } catch (e) {}
        return out;
    }

    var w = new Window("dialog", "Schriften-Report");
    w.alignChildren = "fill";
    var lb = w.add("listbox", undefined, [], { numberOfColumns: 4, showHeaders: true, columnTitles: ["Schrift", "Typ", "Status", "In Formaten"], columnWidths: [230, 90, 90, 220] });
    lb.preferredSize = [660, 280];
    var fonts = doc.fonts.everyItem().getElements(), i, zeilen = [];
    for (i = 0; i < fonts.length; i++) {
        var f = fonts[i], st = "";
        try { st = f.status === FontStatus.INSTALLED ? "ok" : "FEHLT/anders"; } catch (e) {}
        var it = lb.add("item", f.name);
        it.subItems[0].text = String(f.fontType).replace(/_/g, " ").toLowerCase();
        it.subItems[1].text = st;
        it.subItems[2].text = formateMit(f).slice(0, 6).join(", ");
    }
    var g = w.add("group"); g.add("statictext", undefined, "Ersetzen durch (Schriftname oder Teil davon):");
    var tf = g.add("edittext", undefined, ""); tf.characters = 26;
    var cA = w.add("checkbox", undefined, "Auch in Absatz- und Zeichenformaten ersetzen"); cA.value = true;
    var hint = w.add("statictext", undefined, "Schrift oben markieren, Ersatz eintippen, „Ersetzen“."); hint.characters = 70;
    var bg = w.add("group"); bg.alignment = "right";
    var bE = bg.add("button", undefined, "Ersetzen");
    bg.add("button", undefined, "Schließen", { name: "cancel" });

    bE.onClick = function () {
        if (!lb.selection) { hint.text = "Bitte oben eine Schrift markieren."; return; }
        var von = fonts[lb.selection.index], q = tf.text.replace(/^\s+|\s+$/g, "").toLowerCase();
        if (!q) { hint.text = "Bitte Ersatzschrift eintippen."; return; }
        var alle = app.fonts.everyItem().name, nach = null, k;
        for (k = 0; k < alle.length; k++) if (alle[k].toLowerCase() === q) { nach = app.fonts.itemByName(alle[k]); break; }
        if (!nach) {   // Teiltreffer; „Regular/Roman/Book“ bevorzugen
            var best = null;
            for (k = 0; k < alle.length; k++) {
                if (alle[k].toLowerCase().indexOf(q) < 0) continue;
                if (!best) best = alle[k];
                if (/\t(regular|roman|book|normal)$/i.test(alle[k])) { best = alle[k]; break; }
            }
            if (best) nach = app.fonts.itemByName(best);
        }
        if (!nach) { hint.text = "Keine installierte Schrift gefunden: " + q; return; }
        var n = 0;
        app.doScript(function () {
            app.findTextPreferences = NothingEnum.NOTHING; app.changeTextPreferences = NothingEnum.NOTHING;
            app.findTextPreferences.appliedFont = von; app.changeTextPreferences.appliedFont = nach;
            try { n = doc.changeText().length; } catch (e) {}
            app.findTextPreferences = NothingEnum.NOTHING; app.changeTextPreferences = NothingEnum.NOTHING;
            if (cA.value) {
                var ps = doc.allParagraphStyles, cs = doc.allCharacterStyles, j;
                for (j = 0; j < ps.length; j++) try { if (gleich(ps[j].appliedFont, von)) { ps[j].appliedFont = nach; n++; } } catch (e) {}
                for (j = 0; j < cs.length; j++) try { if (cs[j].appliedFont && gleich(cs[j].appliedFont, von)) { cs[j].appliedFont = nach; n++; } } catch (e) {}
            }
        }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Schrift ersetzen");
        hint.text = n + " Stelle(n)/Formate: " + von.name + " → " + nach.name + ". (Liste ggf. neu öffnen)";
    };
    w.show();
})();
