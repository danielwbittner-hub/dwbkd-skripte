// ============================================================================
// Uebersatz-Sammler.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Schwebende Palette: sammelt alle Textabschnitte mit Übersatz (Seite, Anfang
// des Textes, Zahl der überstehenden Zeichen). Klick springt zur Stelle.
// Reparatur auf Knopfdruck: „Folgeseiten anlegen“ hängt für den markierten
// Fund neue Seiten mit verketteten Rahmen im Satzspiegel an, bis der Text
// passt (höchstens 30 Seiten; ein Rückgängig-Schritt). Nichts wird gelöscht
// oder gekürzt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign
#targetengine "dwbUebersatz"

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument, funde = [];

    function scan() {
        funde = [];
        var st = doc.stories.everyItem().getElements(), i;
        for (i = 0; i < st.length; i++) {
            try {
                if (!st[i].overflows) continue;
                var frames = st[i].textContainers, last = frames[frames.length - 1];
                var rest = st[i].insertionPoints[-1].index - last.insertionPoints[-1].index;
                var seite = "–"; try { seite = last.parentPage ? "S. " + last.parentPage.name : "Montagefläche"; } catch (e) {}
                var anf = String(st[i].contents).replace(/[\r\n\u2028]+/g, " ").substring(0, 40);
                funde.push({ story: st[i], frame: last, text: seite + " · " + rest + " Zeichen zu viel · „" + anf + "…“" });
            } catch (e) {}
        }
    }
    var w = new Window("palette", "Übersatz-Sammler");
    w.alignChildren = "fill";
    var lb = w.add("listbox", undefined, []); lb.preferredSize = [480, 220];
    var info = w.add("statictext", undefined, ""); info.characters = 60;
    function fuellen() { scan(); lb.removeAll(); for (var i = 0; i < funde.length; i++) lb.add("item", funde[i].text); info.text = funde.length ? funde.length + " Übersatz-Fund(e). Klick springt hin." : "Kein Übersatz gefunden."; }
    lb.onChange = function () { if (!lb.selection) return; var f = funde[lb.selection.index]; try { app.select(f.frame); if (f.frame.parentPage) app.activeWindow.activePage = f.frame.parentPage; } catch (e) {} };
    var bg = w.add("group");
    var bN = bg.add("button", undefined, "Neu suchen"); bN.onClick = fuellen;
    var bF = bg.add("button", undefined, "Folgeseiten anlegen");
    bF.onClick = function () {
        if (!lb.selection) { info.text = "Bitte zuerst einen Fund markieren."; return; }
        var f = funde[lb.selection.index], neu = 0;
        app.doScript(function () {
            var cur = f.frame, n = 0;
            while (f.story.overflows && n < 30) {
                var pg = cur.parentPage; if (!pg) break;
                var np = doc.pages.add(LocationOptions.AFTER, pg), mp = np.marginPreferences;
                var vp = doc.viewPreferences, hh = vp.horizontalMeasurementUnits, vv = vp.verticalMeasurementUnits, o = vp.rulerOrigin;
                vp.horizontalMeasurementUnits = vp.verticalMeasurementUnits = MeasurementUnits.POINTS; vp.rulerOrigin = RulerOrigin.PAGE_ORIGIN;
                var b = np.bounds, tf;
                try { tf = np.textFrames.add({ geometricBounds: [mp.top, mp.left, (b[2] - b[0]) - mp.bottom, (b[3] - b[1]) - mp.right] }); }
                finally { vp.horizontalMeasurementUnits = hh; vp.verticalMeasurementUnits = vv; vp.rulerOrigin = o; }
                cur.nextTextFrame = tf; cur = tf; n++;
            }
            neu = n;
        }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Folgeseiten anlegen");
        fuellen(); info.text = neu + " Seite(n) angehängt. " + info.text;
    };
    fuellen(); w.show();
})();
