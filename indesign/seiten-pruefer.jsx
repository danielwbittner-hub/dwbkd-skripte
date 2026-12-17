// ============================================================================
// Seiten-Pruefer.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Prüft jede Seite: Welche Musterseite ist angewendet? Wie viele Musterobjekte
// sind überschrieben? Fehlt die Seitenzahl-Marke (aktuelle Seitenzahl)?
// Auf Wunsch bekommen Seiten ohne Musterseite die häufigste Musterseite ihrer
// Seitenseite (links/rechts) — überschriebene Objekte werden NIE zurückgesetzt.
// Ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument, i, p;

    function mname(pg) { try { return pg.appliedMaster ? pg.appliedMaster.name : "[Ohne]"; } catch (e) { return "[Ohne]"; } }

    // Wer hat eine Seitenzahl-Marke? (Master-Spreads und normale Seiten)
    var marker = {};   // Seitenname/Masterkürzel -> true
    app.findTextPreferences = NothingEnum.NOTHING;
    app.findTextPreferences.findWhat = "^#";
    var o = app.findChangeTextOptions, altM = o.includeMasterPages; o.includeMasterPages = true;
    var funde = [];
    try { funde = doc.findText(); } catch (e) {}
    o.includeMasterPages = altM; app.findTextPreferences = NothingEnum.NOTHING;
    for (i = 0; i < funde.length; i++) {
        try { var pg = funde[i].parentTextFrames[0].parentPage; if (pg) marker[pg.parent.name + "|" + pg.name] = true; marker[pg.parent.constructor.name === "MasterSpread" ? "M:" + pg.parent.name : "x"] = true; } catch (e) {}
    }

    var zeilen = [], zaehl = { L: {}, R: {} }, ohne = [];
    for (i = 0; i < doc.pages.length; i++) {
        p = doc.pages[i];
        var m = mname(p), side = p.side === PageSideOptions.LEFT_HAND ? "L" : "R";
        if (m === "[Ohne]" || m === "[None]") ohne.push(p); else zaehl[side][m] = (zaehl[side][m] || 0) + 1;
        var ueb = 0;
        try { var its = p.allPageItems; for (var k = 0; k < its.length; k++) if (its[k].overridden) ueb++; } catch (e) {}
        var hatZahl = false;
        try { hatZahl = !!marker[p.parent.name + "|" + p.name]; } catch (e) {}
        if (!hatZahl && p.appliedMaster) { try { hatZahl = !!marker["M:" + p.appliedMaster.name]; } catch (e) {} }
        zeilen.push("S. " + p.name + ":  " + m + "   " + (ueb ? ueb + " überschrieben" : "") + (hatZahl ? "" : "   ⚠ keine Seitenzahl-Marke"));
    }
    function haeufigste(h) { var b = null, n = 0, k; for (k in h) if (h[k] > n) { n = h[k]; b = k; } return b; }
    var mL = haeufigste(zaehl.L), mR = haeufigste(zaehl.R) || mL;
    if (!mL) mL = mR;

    var w = new Window("dialog", "Seiten-Prüfer");
    w.alignChildren = "fill";
    var tf = w.add("edittext", undefined, doc.pages.length + " Seiten · " + ohne.length + " ohne Musterseite\n\n" + zeilen.join("\n"), { multiline: true, readonly: true });
    tf.preferredSize = [560, 320];
    var cZ = w.add("checkbox", undefined, "Seiten ohne Musterseite die häufigste Musterseite zuweisen" + (mL ? " (links: " + mL + ", rechts: " + mR + ")" : "")); cZ.enabled = ohne.length > 0 && !!mL;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Schließen", { name: "cancel" });
    bg.add("button", undefined, "OK", { name: "ok" });
    if (w.show() === 1 && cZ.value) {
        app.doScript(function () {
            for (var j = 0; j < ohne.length; j++) {
                var nm = ohne[j].side === PageSideOptions.LEFT_HAND ? mL : mR;
                try { ohne[j].appliedMaster = doc.masterSpreads.itemByName(nm); } catch (e) {}
            }
        }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Musterseiten zuweisen");
        alert(ohne.length + " Seite(n) zugewiesen.");
    }
})();
