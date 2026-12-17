// ============================================================================
// Objektformate-Regeln.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Weist Objekten ohne Objektformat ein Format zu — nach Objektart:
//   Textrahmen · Rahmen mit Bild · leere Rechtecke/Ovale/Polygone · Linien
// Zeigt vorher, wie viele Objekte betroffen sind. Optional werden lokale
// Abweichungen auf das Format zurückgesetzt. Bereich: Auswahl oder Dokument.
// Gruppierte und verschachtelte Objekte sind eingeschlossen. Ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;
    var arten = ["Textrahmen", "Rahmen mit Bild", "Leere Rahmen (Rechteck/Oval/Polygon)", "Linien"];

    function art(it) {
        var t = it.constructor.name;
        if (t === "TextFrame") return 0;
        if (t === "GraphicLine") return 3;
        if (t === "Rectangle" || t === "Oval" || t === "Polygon") { try { return it.allGraphics.length ? 1 : 2; } catch (e) { return 2; } }
        return -1;
    }
    function ohneFormat(it) { try { var n = it.appliedObjectStyle.name; return n.charAt(0) === "["; } catch (e) { return false; } }

    var styles = [], names = [], i;
    for (i = 0; i < doc.allObjectStyles.length; i++) if (doc.allObjectStyles[i].name.charAt(0) !== "[") { styles.push(doc.allObjectStyles[i]); names.push(doc.allObjectStyles[i].name); }
    if (!styles.length) { alert("Im Dokument gibt es keine eigenen Objektformate."); return; }

    function kandidaten(nurAuswahl) {
        var q = nurAuswahl ? app.selection : doc.allPageItems, out = [], k;
        for (k = 0; k < q.length; k++) if (art(q[k]) >= 0) out.push(q[k]);
        return out;
    }

    var w = new Window("dialog", "Objektformate-Regeln");
    w.alignChildren = "left";
    var cA = w.add("checkbox", undefined, "Nur markierte Objekte"); cA.enabled = app.selection.length > 0; cA.value = app.selection.length > 0;
    var zeile = [], dd = [];
    for (i = 0; i < arten.length; i++) {
        var g = w.add("group"); var c = g.add("checkbox", undefined, arten[i]); c.preferredSize.width = 250;
        var d = g.add("dropdownlist", undefined, ["(nicht ändern)"].concat(names)); d.selection = 0; d.minimumSize.width = 190;
        zeile.push(c); dd.push(d); c.value = false;
    }
    var cR = w.add("checkbox", undefined, "Lokale Abweichungen auf das Format zurücksetzen");
    var info = w.add("statictext", undefined, ""); info.characters = 56;
    function zaehlen() {
        var k = kandidaten(cA.value), n = [0, 0, 0, 0], j;
        for (j = 0; j < k.length; j++) if (ohneFormat(k[j])) n[art(k[j])]++;
        info.text = "Ohne Objektformat: " + n[0] + " Textrahmen · " + n[1] + " Bildrahmen · " + n[2] + " leere Rahmen · " + n[3] + " Linien";
    }
    cA.onClick = zaehlen; zaehlen();
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Zuweisen", { name: "ok" });
    if (w.show() !== 1) return;

    var n = 0;
    app.doScript(function () {
        var k = kandidaten(cA.value), j;
        for (j = 0; j < k.length; j++) {
            var a = art(k[j]);
            if (!zeile[a].value || dd[a].selection.index === 0 || !ohneFormat(k[j])) continue;
            try { k[j].applyObjectStyle(styles[dd[a].selection.index - 1], cR.value, false); n++; } catch (e) {}
        }
    }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Objektformate zuweisen");
    alert(n + " Objekt(e) zugewiesen.");
})();
