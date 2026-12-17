// ============================================================================
// Anschnitt-Ausdehnen.jsx  —  Adobe InDesign                      Version 1.0
// ----------------------------------------------------------------------------
// Zieht Rechtecke und Textrahmen, die am Seitenrand enden, exakt bis an den
// Anschnitt (Format des Dokuments, je Seite/Doppelseite). Optional werden
// Rahmen, die weiter als der Anschnitt hinausragen, darauf gekürzt.
//
// Bewusst NICHT angefasst: gedrehte/geneigte Objekte, Gruppen, Linien,
// gesperrte Objekte und Objekte auf gesperrten Ebenen (werden gezählt).
// Innenkante am Bund bleibt wie sie ist, wenn dort kein Anschnitt gesetzt ist.
// Ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {

    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;

    // ------------------------------------------------------------------ Dialog
    var w = new Window("dialog", "Anschnitt ausdehnen");
    w.orientation = "column"; w.alignChildren = "left";

    var pg = w.add("panel", undefined, "Bereich");
    pg.alignChildren = "left"; pg.margins = [14, 18, 14, 10];
    var hatAuswahl = app.selection.length > 0;
    var rA = pg.add("radiobutton", undefined, "Markierte Objekte");
    var rS = pg.add("radiobutton", undefined, "Aktuelle Seite / Doppelseite");
    var rD = pg.add("radiobutton", undefined, "Ganzes Dokument");
    rA.enabled = hatAuswahl;
    (hatAuswahl ? rA : rD).value = true;

    var og = w.add("group"); og.add("statictext", undefined, "Toleranz zum Seitenrand (mm):");
    var tolF = og.add("edittext", undefined, "1"); tolF.characters = 5;
    var cK = w.add("checkbox", undefined, "Rahmen, die über den Anschnitt hinausragen, darauf kürzen");
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Ausdehnen", { name: "ok" });
    if (w.show() !== 1) return;

    var tol = parseFloat(String(tolF.text).replace(",", "."));
    if (isNaN(tol) || tol < 0) tol = 1;
    var kuerzen = cK.value;
    var modus = rA.value ? "auswahl" : (rS.value ? "seite" : "doc");

    // --------------------------------------------------------------- Hilfsfunktionen
    // Bleed-Maße in mm je Seite: Rückgabe {l,r} (außen/innen je nach Seitenseite)
    function bleedLinks(seite) {
        var dp = doc.documentPreferences;
        if (!dp.facingPages) return dp.documentBleedInsideOrLeftOffset;
        return seite.side === PageSideOptions.LEFT_HAND
            ? dp.documentBleedOutsideOrRightOffset : dp.documentBleedInsideOrLeftOffset;
    }
    function bleedRechts(seite) {
        var dp = doc.documentPreferences;
        if (!dp.facingPages) return dp.documentBleedOutsideOrRightOffset;
        return seite.side === PageSideOptions.RIGHT_HAND
            ? dp.documentBleedOutsideOrRightOffset : dp.documentBleedInsideOrLeftOffset;
    }
    function typOK(it) {
        var t = it.constructor.name;
        return t === "Rectangle" || t === "TextFrame";
    }
    function gesperrt(it) {
        try { if (it.locked) return true; } catch (e) {}
        try { if (it.itemLayer.locked) return true; } catch (e) {}
        return false;
    }

    var zaehler = { geaendert: 0, uebersprungen: 0 };

    function ausdehnenAuf(spread, it, S) {
        if (!typOK(it)) { zaehler.uebersprungen++; return; }
        if (gesperrt(it)) { zaehler.uebersprungen++; return; }
        var rot = 0, sch = 0;
        try { rot = it.rotationAngle; sch = it.shearAngle; } catch (e) {}
        if (rot % 90 !== 0 || sch !== 0) { zaehler.uebersprungen++; return; }

        var b = it.geometricBounds.slice(0);   // [oben, links, unten, rechts]
        // liegt das Objekt überhaupt auf dieser Doppelseite?
        if (b[3] < S.l - S.bl || b[1] > S.r + S.br || b[2] < S.t - S.bt || b[0] > S.b + S.bb) return;

        var eps = 0.01, neu = b.slice(0);
        // Kante: nah am Rand (innerhalb Toleranz) ODER schon im Anschnitt, aber zu kurz
        function kante(wert, rand, bleed, aussenPlus) {
            // aussenPlus: +1 wenn "außen" in Richtung wachsender Koordinate liegt
            var ziel = rand + aussenPlus * bleed;
            var abstandAussen = (wert - rand) * aussenPlus;     // >0: ragt über den Rand
            if (abstandAussen >= -tol && abstandAussen < bleed - eps) return ziel;   // an den Anschnitt
            if (kuerzen && abstandAussen > bleed + eps) return ziel;                 // zu weit draußen
            return wert;
        }
        if (S.bt > 0) neu[0] = kante(b[0], S.t, S.bt, -1);
        if (S.bl > 0) neu[1] = kante(b[1], S.l, S.bl, -1);
        if (S.bb > 0) neu[2] = kante(b[2], S.b, S.bb, +1);
        if (S.br > 0) neu[3] = kante(b[3], S.r, S.br, +1);

        var anders = false;
        for (var i = 0; i < 4; i++) if (Math.abs(neu[i] - b[i]) > 0.001) anders = true;
        if (!anders) return;
        try { it.geometricBounds = neu; zaehler.geaendert++; } catch (e) { zaehler.uebersprungen++; }
    }

    function spreadWerte(spread) {
        var pgs = spread.pages, p0 = pgs[0], pl = pgs[pgs.length - 1];
        var dp = doc.documentPreferences;
        return {
            t: p0.bounds[0], l: p0.bounds[1], b: pl.bounds[2], r: pl.bounds[3],
            bt: dp.documentBleedTopOffset, bb: dp.documentBleedBottomOffset,
            bl: bleedLinks(p0), br: bleedRechts(pl)
        };
    }

    function los() {
        // Einheiten/Nullpunkt vorübergehend auf mm + Doppelseite
        var vp = doc.viewPreferences;
        var alt = { h: vp.horizontalMeasurementUnits, v: vp.verticalMeasurementUnits, o: vp.rulerOrigin };
        vp.horizontalMeasurementUnits = MeasurementUnits.MILLIMETERS;
        vp.verticalMeasurementUnits = MeasurementUnits.MILLIMETERS;
        vp.rulerOrigin = RulerOrigin.SPREAD_ORIGIN;
        try {
            var spreads = [], i, j;
            if (modus === "auswahl") {
                var sel = app.selection, gesehen = {};
                for (i = 0; i < sel.length; i++) {
                    var it = sel[i], sp = null;
                    try { sp = it.parentPage ? it.parentPage.parent : null; } catch (e) {}
                    if (!sp) { zaehler.uebersprungen++; continue; }
                    var S = spreadWerte(sp);
                    ausdehnenAuf(sp, it, S);
                }
            } else {
                if (modus === "seite") spreads = [app.activeWindow.activeSpread];
                else for (i = 0; i < doc.spreads.length; i++) spreads.push(doc.spreads[i]);
                for (i = 0; i < spreads.length; i++) {
                    var S2 = spreadWerte(spreads[i]), items = spreads[i].pageItems.everyItem().getElements();
                    for (j = 0; j < items.length; j++) ausdehnenAuf(spreads[i], items[j], S2);
                }
            }
        } finally {
            vp.horizontalMeasurementUnits = alt.h; vp.verticalMeasurementUnits = alt.v; vp.rulerOrigin = alt.o;
        }
    }

    var dp0 = doc.documentPreferences;
    if (dp0.documentBleedTopOffset + dp0.documentBleedBottomOffset +
        dp0.documentBleedInsideOrLeftOffset + dp0.documentBleedOutsideOrRightOffset === 0) {
        alert("Im Dokument ist kein Anschnitt eingestellt (Datei > Dokument einrichten).");
        return;
    }
    app.doScript(los, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Anschnitt ausdehnen");

    alert("Fertig.\n\nAnschnitt gesetzt: " + zaehler.geaendert + " Objekt(e)\n" +
          "Nicht angefasst (Gruppe, gedreht, gesperrt, Linie …): " + zaehler.uebersprungen);
})();
