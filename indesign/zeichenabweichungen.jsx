// ============================================================================
// Zeichenabweichungen.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Spürt Zeichen-Abweichungen auf, die ein Absatzformat aushebeln: Textstellen,
// deren Schrift, Schnitt, Größe, Farbe oder Laufweite vom Absatzformat
// abweicht, ohne dass ein Zeichenformat angewendet ist.
// Standard: Fett/Kursiv wird ignoriert (Auszeichnung ist meist gewollt).
// Palette mit Liste, Klick markiert die Stelle; „Zurücksetzen“ nimmt die
// Abweichung der markierten Funde zurück (ein Rückgängig-Schritt).
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign
#targetengine "dwbZeichenAbw"

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument, funde = [];

    function name(x) { try { return x.name; } catch (e) { return String(x); } }
    function scan(ignorStil) {
        funde = [];
        var st = doc.stories.everyItem().getElements(), s, k;
        for (s = 0; s < st.length && funde.length < 800; s++) {
            var rs; try { rs = st[s].textStyleRanges.everyItem().getElements(); } catch (e) { continue; }
            for (k = 0; k < rs.length; k++) {
                var r = rs[k], ps, grund = [];
                try {
                    if (r.contents.replace(/\s/g, "") === "") continue;
                    var cs = r.appliedCharacterStyle; if (cs && cs.name.charAt(0) !== "[") continue;
                    ps = r.appliedParagraphStyle;
                    if (r.pointSize !== ps.pointSize) grund.push("Größe " + r.pointSize + " statt " + ps.pointSize);
                    if (name(r.appliedFont) !== name(ps.appliedFont)) grund.push("Schrift " + name(r.appliedFont));
                    if (!ignorStil && r.fontStyle !== ps.fontStyle) grund.push("Schnitt " + r.fontStyle);
                    if (name(r.fillColor) !== name(ps.fillColor)) grund.push("Farbe " + name(r.fillColor));
                    if (r.tracking !== ps.tracking) grund.push("Laufweite " + r.tracking);
                } catch (e) { continue; }
                if (ignorStil && grund.length === 0) continue;
                if (grund.length) {
                    var pg = "–"; try { pg = r.parentTextFrames[0].parentPage.name; } catch (e) {}
                    funde.push({ r: r, text: "S. " + pg + " · „" + String(r.contents).replace(/[\r\n]+/g, " ").substring(0, 30) + "“ · " + grund.join(", ") });
                }
            }
        }
    }

    var w = new Window("palette", "Zeichenabweichungen");
    w.alignChildren = "fill";
    var c = w.add("checkbox", undefined, "Fett/Kursiv ignorieren"); c.value = true;
    var lb = w.add("listbox", undefined, [], { multiselect: true }); lb.preferredSize = [520, 240];
    var info = w.add("statictext", undefined, ""); info.characters = 62;
    function fuellen() { scan(c.value); lb.removeAll(); for (var i = 0; i < funde.length; i++) lb.add("item", funde[i].text); info.text = funde.length + " Abweichung(en)" + (funde.length >= 800 ? " (Anzeige auf 800 begrenzt)" : "") + ". Klick markiert die Stelle."; }
    function gewaehlt() { var o = [], s = lb.selection; if (!s) return o; if (s.length === undefined) s = [s]; for (var i = 0; i < s.length; i++) o.push(funde[s[i].index].r); return o; }
    c.onClick = fuellen;
    lb.onChange = function () { var g = gewaehlt(); try { if (g.length === 1) { app.select(g[0]); } } catch (e) {} };
    var bg = w.add("group");
    var bN = bg.add("button", undefined, "Neu suchen"); bN.onClick = fuellen;
    var bR = bg.add("button", undefined, "Gewählte zurücksetzen");
    bR.onClick = function () {
        var g = gewaehlt(); if (!g.length) { info.text = "Bitte Funde markieren."; return; }
        app.doScript(function () { for (var i = 0; i < g.length; i++) try { g[i].clearOverrides(OverrideType.CHARACTER_ONLY); } catch (e) {} }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Zeichenabweichungen zurücksetzen");
        fuellen();
    };
    fuellen(); w.show();
})();
