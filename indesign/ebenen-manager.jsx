// ============================================================================
// Ebenen-Manager.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Schwebende Palette für Ebenen: Liste mit Sichtbarkeit/Sperre/Objektzahl,
// Alle ein-/ausblenden, sperren/entsperren, und Aktionen per Namensmuster
// (z. B. „Hinweis*, Schnitt*“; * = beliebig, mehrere durch Komma).
// Presets: „Kundenansicht“ blendet Ebenen mit Hilfs-Namen aus
// (Hinweis*, Notiz*, Schnitt*, Hilfs*, Bemaßung*), „Alles zeigen“ blendet alle ein.
// Dazu die Meldung leerer Ebenen. Gelöscht wird nichts.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign
#targetengine "dwbEbenenManager"

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;

    var w = new Window("palette", "Ebenen-Manager");
    w.alignChildren = "fill";
    var lb = w.add("listbox", undefined, [], { numberOfColumns: 4, showHeaders: true, columnTitles: ["Ebene", "sichtbar", "gesperrt", "Objekte"], columnWidths: [180, 60, 60, 60], multiselect: true });
    lb.preferredSize = [380, 220];
    var info = w.add("statictext", undefined, ""); info.characters = 48;

    function aktualisieren() {
        lb.removeAll();
        var i, l, leer = [];
        for (i = 0; i < doc.layers.length; i++) {
            l = doc.layers[i];
            var n = 0; try { n = l.allPageItems.length; } catch (e) {}
            var it = lb.add("item", l.name);
            it.subItems[0].text = l.visible ? "ja" : "–"; it.subItems[1].text = l.locked ? "ja" : "–"; it.subItems[2].text = String(n);
            if (n === 0) leer.push(l.name);
        }
        info.text = doc.layers.length + " Ebenen" + (leer.length ? " · leer: " + leer.join(", ") : "");
    }
    function auswahlEbenen() {
        var out = [], i; if (!lb.selection) return out;
        var sel = lb.selection.length === undefined ? [lb.selection] : lb.selection;
        for (i = 0; i < sel.length; i++) out.push(doc.layers[sel[i].index]);
        return out;
    }
    function alle(fn) { app.doScript(function () { for (var i = 0; i < doc.layers.length; i++) try { fn(doc.layers[i]); } catch (e) {} }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Ebenen"); aktualisieren(); }
    function musterZuRegex(s) {
        var teile = s.split(","), r = [], i;
        for (i = 0; i < teile.length; i++) { var t = teile[i].replace(/^\s+|\s+$/g, ""); if (t) r.push("^" + t.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$"); }
        return r.length ? new RegExp(r.join("|"), "i") : null;
    }

    var g1 = w.add("group");
    var b;
    b = g1.add("button", undefined, "Alle zeigen"); b.onClick = function () { alle(function (l) { l.visible = true; }); };
    b = g1.add("button", undefined, "Alle sperren"); b.onClick = function () { alle(function (l) { l.locked = true; }); };
    b = g1.add("button", undefined, "Alle entsperren"); b.onClick = function () { alle(function (l) { l.locked = false; }); };

    var g2 = w.add("group");
    b = g2.add("button", undefined, "Auswahl zeigen/verbergen"); b.onClick = function () { var s = auswahlEbenen(); app.doScript(function () { for (var i = 0; i < s.length; i++) s[i].visible = !s[i].visible; }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Ebenen"); aktualisieren(); };
    b = g2.add("button", undefined, "Auswahl sperren/entsperren"); b.onClick = function () { var s = auswahlEbenen(); app.doScript(function () { for (var i = 0; i < s.length; i++) s[i].locked = !s[i].locked; }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Ebenen"); aktualisieren(); };

    var pg = w.add("panel", undefined, "Namensmuster"); pg.alignChildren = "fill";
    var tm = pg.add("edittext", undefined, "Hinweis*, Notiz*, Schnitt*, Hilfs*, Bemaßung*");
    var g3 = pg.add("group");
    b = g3.add("button", undefined, "Passende verbergen"); b.onClick = function () { var re = musterZuRegex(tm.text); if (re) alle(function (l) { if (re.test(l.name)) l.visible = false; }); };
    b = g3.add("button", undefined, "Passende zeigen"); b.onClick = function () { var re = musterZuRegex(tm.text); if (re) alle(function (l) { if (re.test(l.name)) l.visible = true; }); };
    b = g3.add("button", undefined, "Passende sperren"); b.onClick = function () { var re = musterZuRegex(tm.text); if (re) alle(function (l) { if (re.test(l.name)) l.locked = true; }); };
    var g4 = w.add("group");
    b = g4.add("button", undefined, "Preset: Kundenansicht"); b.onClick = function () { var re = musterZuRegex("Hinweis*, Notiz*, Schnitt*, Hilfs*, Bemaßung*"); alle(function (l) { if (re.test(l.name)) l.visible = false; }); };
    b = g4.add("button", undefined, "Neu laden"); b.onClick = aktualisieren;
    aktualisieren(); w.show();
})();
