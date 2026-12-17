// ============================================================================
// Rahmen-Werkzeuge.jsx  —  Adobe InDesign                         Version 1.0
// ----------------------------------------------------------------------------
// Schwebende Palette mit Handgriffen, die man täglich von Hand macht.
// Wirkt auf die markierten Objekte (Bezug = das zuerst markierte):
//   • Gleiche Breite / Höhe / Größe
//   • Abstände verteilen (fester Abstand in mm, waagerecht oder senkrecht)
//   • Raster: ordnet die Auswahl in Spalten mit festem Abstand an
//   • Textrahmen an Text anpassen (Höhe schrumpft/wächst auf die Textmenge)
//   • Bild füllt Rahmen / Bild passt in Rahmen (proportional)
//   • Rahmen auf Seite ziehen (Seitenformat ohne Anschnitt)
// Jede Aktion ist ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign
#targetengine "dwbRahmenWerkzeuge"

(function () {

    var w = new Window("palette", "Rahmen-Werkzeuge");
    w.orientation = "column"; w.alignChildren = "fill"; w.margins = 10; w.spacing = 6;

    function zeile(p) { var g = p.add("group"); g.alignChildren = "fill"; return g; }
    function knopf(g, text, fn) { var b = g.add("button", undefined, text); b.onClick = fn; return b; }
    function mm(f) { var v = parseFloat(String(f.text).replace(",", ".")); return isNaN(v) ? 0 : v; }

    var pg = w.add("panel", undefined, "Größe angleichen");
    pg.alignChildren = "fill"; pg.margins = [10, 16, 10, 8];
    var g1 = zeile(pg);
    knopf(g1, "Breite", function () { los("Gleiche Breite", function (it, ref) { it.geometricBounds = [it.geometricBounds[0], it.geometricBounds[1], it.geometricBounds[2], it.geometricBounds[1] + (ref[3] - ref[1])]; }); });
    knopf(g1, "Höhe", function () { los("Gleiche Höhe", function (it, ref) { it.geometricBounds = [it.geometricBounds[0], it.geometricBounds[1], it.geometricBounds[0] + (ref[2] - ref[0]), it.geometricBounds[3]]; }); });
    knopf(g1, "Größe", function () { los("Gleiche Größe", function (it, ref) { var b = it.geometricBounds; it.geometricBounds = [b[0], b[1], b[0] + (ref[2] - ref[0]), b[1] + (ref[3] - ref[1])]; }); });

    var pv = w.add("panel", undefined, "Abstand verteilen");
    pv.alignChildren = "fill"; pv.margins = [10, 16, 10, 8];
    var gv = zeile(pv); gv.add("statictext", undefined, "Abstand (mm):");
    var fAbst = gv.add("edittext", undefined, "5"); fAbst.characters = 5;
    var gv2 = zeile(pv);
    knopf(gv2, "↔ waagerecht", function () { verteilen(true); });
    knopf(gv2, "↕ senkrecht", function () { verteilen(false); });

    var pr = w.add("panel", undefined, "Raster");
    pr.alignChildren = "fill"; pr.margins = [10, 16, 10, 8];
    var gr = zeile(pr);
    gr.add("statictext", undefined, "Spalten:"); var fSp = gr.add("edittext", undefined, "3"); fSp.characters = 3;
    gr.add("statictext", undefined, "Abstand:"); var fRa = gr.add("edittext", undefined, "5"); fRa.characters = 4;
    knopf(pr, "In Raster anordnen", rasterAnordnen);

    var pt = w.add("panel", undefined, "Text & Bild");
    pt.alignChildren = "fill"; pt.margins = [10, 16, 10, 8];
    knopf(pt, "Textrahmen an Text anpassen", textAnpassen);
    var g3 = zeile(pt);
    knopf(g3, "Bild füllt Rahmen", function () { bild(FitOptions.FILL_PROPORTIONALLY); });
    knopf(g3, "Bild passt rein", function () { bild(FitOptions.PROPORTIONALLY); });
    knopf(pt, "Rahmen auf Seite ziehen", aufSeite);

    var info = w.add("statictext", undefined, "", { multiline: true }); info.preferredSize = [250, 30];
    w.show();

    // ------------------------------------------------------------ Kern
    function auswahl(min) {
        if (app.documents.length === 0) { info.text = "Kein Dokument offen."; return null; }
        var s = [], sel = app.selection, i;
        for (i = 0; i < sel.length; i++) {
            try { if (sel[i].geometricBounds && sel[i].parentPage !== undefined) s.push(sel[i]); } catch (e) {}
        }
        if (s.length < min) { info.text = "Bitte " + (min > 1 ? "mindestens " + min + " Objekte" : "ein Objekt") + " markieren."; return null; }
        return s;
    }
    // In mm und Doppelseiten-Nullpunkt arbeiten, danach alles zurück
    function inMM(fn) {
        var vp = app.activeDocument.viewPreferences;
        var h = vp.horizontalMeasurementUnits, v = vp.verticalMeasurementUnits, o = vp.rulerOrigin;
        vp.horizontalMeasurementUnits = vp.verticalMeasurementUnits = MeasurementUnits.MILLIMETERS;
        vp.rulerOrigin = RulerOrigin.SPREAD_ORIGIN;
        try { return fn(); }
        finally { vp.horizontalMeasurementUnits = h; vp.verticalMeasurementUnits = v; vp.rulerOrigin = o; }
    }
    function undo(name, fn) { app.doScript(function () { inMM(fn); }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, name); }

    function los(name, fn) {
        var s = auswahl(2); if (!s) return;
        undo(name, function () {
            var ref = s[0].geometricBounds.slice(0), i;
            for (i = 1; i < s.length; i++) fn(s[i], ref);
        });
        info.text = name + ": " + (s.length - 1) + " Objekt(e).";
    }

    function verteilen(waagerecht) {
        var s = auswahl(2); if (!s) return;
        var gap = mm(fAbst);
        undo("Abstand verteilen", function () {
            var k = waagerecht ? 1 : 0;           // sortieren nach linker bzw. oberer Kante
            s.sort(function (a, b) { return a.geometricBounds[k] - b.geometricBounds[k]; });
            var pos = s[0].geometricBounds[k], i, b;
            for (i = 0; i < s.length; i++) {
                b = s[i].geometricBounds;
                var d = pos - b[k];
                s[i].move(undefined, waagerecht ? [d + "mm", 0] : [0, d + "mm"]);
                b = s[i].geometricBounds;
                pos = (waagerecht ? b[3] : b[2]) + gap;
            }
        });
        info.text = "Abstand " + gap + " mm gesetzt.";
    }

    function rasterAnordnen() {
        var s = auswahl(2); if (!s) return;
        var sp = Math.max(1, Math.round(mm(fSp))), gap = mm(fRa);
        undo("Raster anordnen", function () {
            // Lesereihenfolge: erst oben→unten (grob), dann links→rechts
            s.sort(function (a, b) {
                var A = a.geometricBounds, B = b.geometricBounds;
                return Math.abs(A[0] - B[0]) > 3 ? A[0] - B[0] : A[1] - B[1];
            });
            var x0 = s[0].geometricBounds[1], y0 = s[0].geometricBounds[0], i, zw = 0, zh = 0, b;
            for (i = 0; i < s.length; i++) { b = s[i].geometricBounds; zw = Math.max(zw, b[3] - b[1]); zh = Math.max(zh, b[2] - b[0]); }
            for (i = 0; i < s.length; i++) {
                b = s[i].geometricBounds;
                var zx = x0 + (i % sp) * (zw + gap), zy = y0 + Math.floor(i / sp) * (zh + gap);
                s[i].move(undefined, [(zx - b[1]) + "mm", (zy - b[0]) + "mm"]);
            }
        });
        info.text = s.length + " Objekte in " + sp + " Spalten angeordnet (Zelle = größtes Objekt).";
    }

    function textAnpassen() {
        var s = auswahl(1); if (!s) return;
        var n = 0;
        undo("Textrahmen anpassen", function () {
            for (var i = 0; i < s.length; i++) {
                if (s[i].constructor.name !== "TextFrame") continue;
                var t = s[i].textFramePreferences, alt = t.autoSizingType, altRef = t.autoSizingReferencePoint;
                try {
                    t.autoSizingReferencePoint = AutoSizingReferenceEnum.TOP_LEFT_POINT;
                    t.autoSizingType = AutoSizingTypeEnum.HEIGHT_ONLY;
                    t.autoSizingType = AutoSizingTypeEnum.OFF;     // Größe bleibt stehen
                    n++;
                } catch (e) {}
                try { t.autoSizingReferencePoint = altRef; t.autoSizingType = alt; if (alt !== AutoSizingTypeEnum.OFF) {} } catch (e2) {}
            }
        });
        info.text = n + " Textrahmen angepasst (nur Höhe).";
    }

    function bild(modus) {
        var s = auswahl(1); if (!s) return;
        var n = 0;
        undo("Bild einpassen", function () {
            for (var i = 0; i < s.length; i++) {
                try { if (s[i].allGraphics && s[i].allGraphics.length > 0 || s[i].graphics && s[i].graphics.length > 0) { s[i].fit(modus); s[i].fit(FitOptions.CENTER_CONTENT); n++; } } catch (e) {}
            }
        });
        info.text = n + " Rahmen angepasst.";
    }

    function aufSeite() {
        var s = auswahl(1); if (!s) return;
        var n = 0;
        undo("Rahmen auf Seite", function () {
            for (var i = 0; i < s.length; i++) {
                try { s[i].geometricBounds = s[i].parentPage.bounds; n++; } catch (e) {}
            }
        });
        info.text = n + " Rahmen auf Seitenformat gezogen.";
    }
})();
