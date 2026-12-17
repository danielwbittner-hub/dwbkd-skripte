// ============================================================================
// Liste-Ersetzen.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Wendet eine Suchen-/Ersetzen-Liste (CSV/TXT) auf das Dokument an und
// protokolliert, wie oft jede Zeile getroffen hat.
//
// Aufbau der Datei (Semikolon, Komma oder Tab; Kopfzeile erlaubt):
//     Suchen ; Ersetzen ; Modus ; Groß/Klein
//     Strasse ; Straße ; Text ;
//     (\d+) Euro ; $1 € ; GREP ;
//   Modus: „Text“ (Standard) oder „GREP“.  Groß/Klein: „ja“ = beachten.
//   Ersetzen darf leer sein (= löschen). Zeilen mit # am Anfang sind Kommentare.
// „Nur zählen“ ändert nichts und zeigt nur die Treffer.  Ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;

    var f = File.openDialog("Suchen-/Ersetzen-Liste wählen", "Liste:*.csv;*.txt");
    if (!f) return;

    var w = new Window("dialog", "Liste ersetzen");
    w.alignChildren = "left";
    w.add("statictext", undefined, f.displayName);
    var cZ = w.add("checkbox", undefined, "Nur zählen (nichts ändern)"); cZ.value = true;
    var cA = w.add("checkbox", undefined, "Nur in der Auswahl (markierter Text/Rahmen)");
    cA.enabled = app.selection.length > 0;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Los", { name: "ok" });
    if (w.show() !== 1) return;

    f.encoding = "UTF-8"; f.open("r"); var roh = f.read().replace(/^﻿/, ""); f.close();
    var kopf = roh.split(/\r?\n/)[0];
    var tr = kopf.indexOf("\t") >= 0 ? "\t" : (kopf.split(";").length >= kopf.split(",").length ? ";" : ",");

    function parse(text) {
        var rows = [], row = [], cur = "", q = false, i, c;
        for (i = 0; i < text.length; i++) {
            c = text.charAt(i);
            if (q) { if (c === '"') { if (text.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
            else if (c === '"') q = true;
            else if (c === tr) { row.push(cur); cur = ""; }
            else if (c === "\n" || c === "\r") { if (c === "\r" && text.charAt(i + 1) === "\n") i++; row.push(cur); cur = ""; rows.push(row); row = []; }
            else cur += c;
        }
        if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
        return rows;
    }
    var rows = parse(roh), regeln = [], i;
    for (i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (!r[0] || r[0].charAt(0) === "#") continue;
        if (i === 0 && /^(suchen|find|such)/i.test(r[0])) continue;
        regeln.push({ s: r[0], e: r[1] || "", grep: /grep/i.test(r[2] || ""), gk: /^(ja|1|x|true)/i.test(r[3] || "") });
    }
    if (!regeln.length) { alert("Keine Regeln gefunden."); return; }

    var ziel = doc;
    if (cA.value) { try { ziel = app.selection[0]; if (ziel.constructor.name === "TextFrame") ziel = ziel.parentStory; } catch (e) {} }

    var protokoll = [];
    function lauf() {
        var k;
        for (k = 0; k < regeln.length; k++) {
            var g = regeln[k], treffer = 0;
            try {
                if (g.grep) {
                    app.findGrepPreferences = NothingEnum.NOTHING; app.changeGrepPreferences = NothingEnum.NOTHING;
                    app.findGrepPreferences.findWhat = g.s; app.changeGrepPreferences.changeTo = g.e;
                    treffer = (cZ.value ? ziel.findGrep() : ziel.changeGrep()).length;
                } else {
                    app.findTextPreferences = NothingEnum.NOTHING; app.changeTextPreferences = NothingEnum.NOTHING;
                    app.findTextPreferences.findWhat = g.s; app.changeTextPreferences.changeTo = g.e;
                    app.findChangeTextOptions.caseSensitive = g.gk;
                    treffer = (cZ.value ? ziel.findText() : ziel.changeText()).length;
                }
            } catch (e) { treffer = "FEHLER " + e.message; }
            protokoll.push(treffer + "×   " + g.s + (g.e !== "" ? "  →  " + g.e : "  →  (löschen)") + (g.grep ? "   [GREP]" : ""));
        }
        app.findTextPreferences = NothingEnum.NOTHING; app.changeTextPreferences = NothingEnum.NOTHING;
        app.findGrepPreferences = NothingEnum.NOTHING; app.changeGrepPreferences = NothingEnum.NOTHING;
    }
    app.doScript(lauf, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Liste ersetzen");

    var d = new Window("dialog", cZ.value ? "Treffer (nur gezählt)" : "Ersetzt");
    var tf = d.add("edittext", undefined, protokoll.join("\n"), { multiline: true, readonly: true });
    tf.preferredSize = [560, 300];
    d.add("button", undefined, "OK", { name: "ok" });
    d.show();
})();
