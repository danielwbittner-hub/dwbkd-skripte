// ============================================================================
// Leere-Rahmen.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Spürt Reste auf, die sich im Lauf einer Arbeit ansammeln:
//   • leere, nicht verkettete Textrahmen
//   • unsichtbare Rahmen (ohne Bild, ohne Füllung, ohne Kontur)
//   • Linien mit 0 pt oder ohne Kontur
//   • Mini-Objekte (unter 0,5 mm) und Dubletten genau übereinander
//   • Objekte nur auf der Montagefläche (keiner Seite zugeordnet)
// Schwebende Palette: Klick auf einen Fund markiert das Objekt. Löschen nur
// nach Bestätigung und nur für die markierten Funde. Standard: nur anschauen.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign
#targetengine "dwbLeereRahmen"

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;
    var funde = [];

    function ohneFarbe(c) { try { return c.name === "None" || c.name === "[Ohne]" || c.name === "Ohne"; } catch (e) { return true; } }
    function scan() {
        funde = [];
        var vp = doc.viewPreferences, h = vp.horizontalMeasurementUnits, v = vp.verticalMeasurementUnits;
        vp.horizontalMeasurementUnits = vp.verticalMeasurementUnits = MeasurementUnits.MILLIMETERS;
        try {
            var its = doc.pageItems.everyItem().getElements(), i, it, bounds = {};
            for (i = 0; i < its.length; i++) {
                it = its[i];
                try { if (!it.itemLayer.visible) continue; } catch (e) {}
                var n = it.constructor.name, seite = "Montagefläche", pg = null;
                try { pg = it.parentPage; seite = pg ? "S. " + pg.name : "Montagefläche"; } catch (e) {}
                var grund = null;
                try {
                    var b = it.geometricBounds, bw = b[3] - b[1], bh = b[2] - b[0];
                    if (n === "TextFrame") { if (it.contents === "" && !it.previousTextFrame && !it.nextTextFrame && ohneFarbe(it.fillColor) && ohneFarbe(it.strokeColor)) grund = "leerer Textrahmen"; }
                    else if (n === "Rectangle" || n === "Oval" || n === "Polygon") { if (it.allGraphics.length === 0 && ohneFarbe(it.fillColor) && (ohneFarbe(it.strokeColor) || it.strokeWeight === 0)) grund = "unsichtbarer Rahmen"; }
                    else if (n === "GraphicLine") { if (it.strokeWeight === 0 || ohneFarbe(it.strokeColor)) grund = "Linie ohne Kontur"; }
                    if (!grund && n !== "GraphicLine" && (bw < 0.5 || bh < 0.5)) grund = "Mini-Objekt (" + Math.round(bw * 100) / 100 + " × " + Math.round(bh * 100) / 100 + " mm)";
                    if (!grund) { var key = n + b.join(","); if (bounds[key]) grund = "Dublette"; else bounds[key] = true; }
                    if (!grund && !pg && n !== "Group") grund = "nur auf der Montagefläche";
                } catch (e) {}
                if (grund) funde.push({ obj: it, text: seite + " · " + n + " · " + grund });
            }
        } finally { vp.horizontalMeasurementUnits = h; vp.verticalMeasurementUnits = v; }
    }

    var w = new Window("palette", "Leere Rahmen & Fragmente");
    w.alignChildren = "fill";
    var lb = w.add("listbox", undefined, [], { multiselect: true }); lb.preferredSize = [460, 260];
    var info = w.add("statictext", undefined, ""); info.characters = 56;
    function fuellen() { scan(); lb.removeAll(); for (var i = 0; i < funde.length; i++) lb.add("item", funde[i].text); info.text = funde.length + " Fund(e). Klick markiert das Objekt im Dokument."; }
    function gewaehlt() { var o = [], s = lb.selection; if (!s) return o; if (s.length === undefined) s = [s]; for (var i = 0; i < s.length; i++) o.push(funde[s[i].index].obj); return o; }
    lb.onChange = function () { var g = gewaehlt(); try { if (g.length) { app.select(g); if (g[0].parentPage) app.activeWindow.activePage = g[0].parentPage; } } catch (e) {} };
    var bg = w.add("group");
    var bN = bg.add("button", undefined, "Neu suchen"); bN.onClick = fuellen;
    var bA = bg.add("button", undefined, "Alle markieren"); bA.onClick = function () { try { var o = []; for (var i = 0; i < funde.length; i++) o.push(funde[i].obj); app.select(o); } catch (e) {} };
    var bD = bg.add("button", undefined, "Gewählte löschen …");
    bD.onClick = function () {
        var g = gewaehlt(); if (!g.length) return;
        if (!confirm(g.length + " Objekt(e) endgültig aus dem Dokument löschen?\n(Rückgängig mit Strg/Cmd+Z möglich.)")) return;
        app.doScript(function () { for (var i = 0; i < g.length; i++) try { g[i].remove(); } catch (e) {} }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Fragmente löschen");
        fuellen();
    };
    fuellen(); w.show();
})();
