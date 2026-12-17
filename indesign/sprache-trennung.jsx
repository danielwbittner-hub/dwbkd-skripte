// ============================================================================
// Sprache-Trennung.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Zeigt, in welchen Sprachen der Text gesetzt ist (Zeichenzahl je Sprache) und
// wie viele Absätze ohne Silbentrennung stehen — wichtig bei von Kunden
// übernommenem Text. Auf Wunsch wird eine Sprache einheitlich gesetzt und die
// Silbentrennung eingeschaltet (im Text und in den Absatzformaten).
// Bereich: Auswahl oder ganzes Dokument. Ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument, i, s;

    function geschichten(nurAuswahl) {
        var out = [], seen = {}, sel = app.selection;
        if (nurAuswahl) { for (i = 0; i < sel.length; i++) { try { var st = sel[i].parentStory || sel[i]; if (st && st.id !== undefined && !seen[st.id]) { seen[st.id] = 1; out.push(st); } } catch (e) {} } }
        else out = doc.stories.everyItem().getElements();
        return out;
    }
    function analyse(nurAuswahl) {
        var spr = {}, ohneTr = 0, gesamt = 0, st = geschichten(nurAuswahl), k;
        for (s = 0; s < st.length; s++) {
            try {
                var r = st[s].textStyleRanges.everyItem().getElements();
                for (k = 0; k < r.length; k++) { var n = r[k].appliedLanguage.name; spr[n] = (spr[n] || 0) + r[k].contents.length; }
                var hy = st[s].paragraphs.everyItem().hyphenation;
                for (k = 0; k < hy.length; k++) { gesamt++; if (hy[k] === false) ohneTr++; }
            } catch (e) {}
        }
        return { spr: spr, ohneTr: ohneTr, gesamt: gesamt };
    }

    var sprachen = app.languagesWithVendors.everyItem().name;
    var w = new Window("dialog", "Sprache & Silbentrennung");
    w.alignChildren = "left";
    var cA = w.add("checkbox", undefined, "Nur Auswahl"); cA.enabled = app.selection.length > 0; cA.value = app.selection.length > 0;
    var info = w.add("statictext", undefined, "", { multiline: true }); info.preferredSize = [420, 110];
    function zeigen() {
        var a = analyse(cA.value), z = [], n;
        for (n in a.spr) z.push(n + ": " + a.spr[n] + " Zeichen");
        info.text = z.join("\n") + "\n\nAbsätze ohne Silbentrennung: " + a.ohneTr + " von " + a.gesamt;
    }
    cA.onClick = zeigen; zeigen();
    var g = w.add("group"); var cS = g.add("checkbox", undefined, "Sprache setzen:"); var dd = g.add("dropdownlist", undefined, sprachen); dd.minimumSize.width = 260;
    for (i = 0; i < sprachen.length; i++) if (/Deutsch: 2006/.test(sprachen[i])) { dd.selection = i; break; } if (!dd.selection) dd.selection = 0;
    var cT = w.add("checkbox", undefined, "Silbentrennung einschalten");
    var cF = w.add("checkbox", undefined, "Auch in Absatzformaten setzen"); cF.value = true;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Schließen", { name: "cancel" });
    bg.add("button", undefined, "Anwenden", { name: "ok" });
    if (w.show() !== 1 || (!cS.value && !cT.value)) return;

    var lang = app.languagesWithVendors.itemByName(dd.selection.text);
    app.doScript(function () {
        var st = geschichten(cA.value), k;
        for (s = 0; s < st.length; s++) {
            try {
                if (cS.value) st[s].texts[0].appliedLanguage = lang;
                if (cT.value) st[s].paragraphs.everyItem().hyphenation = true;
            } catch (e) {}
        }
        if (cF.value && !cA.value) {
            var ps = doc.allParagraphStyles;
            for (k = 0; k < ps.length; k++) { try { if (cS.value) ps[k].appliedLanguage = lang; if (cT.value) ps[k].hyphenation = true; } catch (e) {} }
        }
    }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Sprache & Silbentrennung");
    alert("Fertig.");
})();
