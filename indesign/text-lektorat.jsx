// ============================================================================
// Text-Lektorat.jsx  —  Adobe InDesign                            Version 1.0
// ----------------------------------------------------------------------------
// Export:  schreibt alle Absätze des Dokuments in eine CSV (Excel-tauglich):
//          Nr; Geschichte; Absatz; Seite; Original; Korrigiert
// Import:  Korrekturen in der Spalte „Korrigiert“ gehen zurück ins Dokument.
//          Es wird nur der geänderte Mittelteil ersetzt — Schriften, Formate
//          und Auszeichnungen um die Änderung bleiben erhalten.
//
// Regeln:  • Spalte „Korrigiert“ leer = nichts ändern.
//          • Stimmt „Original“ nicht mehr mit dem Dokument überein
//            (zwischendurch geändert), wird die Zeile übersprungen und gemeldet.
//          • Zeilenumbruch im Absatz (Umschalt+Enter) erscheint als „⏎“.
//          • Nicht erfasst: Fußnoten, Text in verankerten Objekten.
// Ein Rückgängig-Schritt beim Import.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;
    var LB = String.fromCharCode(8232);

    var w = new Window("dialog", "Text-Lektorat");
    w.alignChildren = "left";
    var rE = w.add("radiobutton", undefined, "Export: Texte in eine CSV schreiben"); rE.value = true;
    var rI = w.add("radiobutton", undefined, "Import: korrigierte CSV ins Dokument zurückspielen");
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Weiter", { name: "ok" });
    if (w.show() !== 1) return;

    function sicht(t) { return t.replace(/[\r\u0007]+$/, "").replace(new RegExp(LB, "g"), "⏎"); }
    function csvZelle(t) { return '"' + String(t).replace(/"/g, '""') + '"'; }

    function parseCSV(text, trenner) {
        var rows = [], row = [], cur = "", q = false, i, c;
        for (i = 0; i < text.length; i++) {
            c = text.charAt(i);
            if (q) {
                if (c === '"') { if (text.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; }
                else cur += c;
            } else if (c === '"') q = true;
            else if (c === trenner) { row.push(cur); cur = ""; }
            else if (c === "\n" || c === "\r") {
                if (c === "\r" && text.charAt(i + 1) === "\n") i++;
                row.push(cur); cur = ""; rows.push(row); row = [];
            } else cur += c;
        }
        if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
        return rows;
    }

    function seiteVon(p) {
        try { return p.parentTextFrames[0].parentPage.name; } catch (e) { return "–"; }
    }

    // ------------------------------------------------------------------ Export
    if (rE.value) {
        var f = File.saveDialog("CSV speichern", "CSV:*.csv");
        if (!f) return;
        if (!/\.csv$/i.test(f.name)) f = new File(f.fsName + ".csv");
        var z = ['"Nr";"Geschichte";"Absatz";"Seite";"Original";"Korrigiert"'], n = 0, s, k, ps;
        for (s = 0; s < doc.stories.length; s++) {
            var st = doc.stories[s];
            ps = st.paragraphs.everyItem().getElements();
            for (k = 0; k < ps.length; k++) {
                var t = sicht(ps[k].contents);
                if (t.replace(/\s/g, "") === "") continue;
                n++;
                z.push([n, st.id, k + 1, seiteVon(ps[k]), csvZelle(t), '""'].join(";"));
            }
        }
        f.encoding = "UTF-8"; f.lineFeed = "Unix"; f.open("w");
        f.write("﻿" + z.join("\n") + "\n"); f.close();
        alert(n + " Absätze exportiert.\n\nIn Excel öffnen (Trennzeichen Semikolon), Korrekturen in die Spalte „Korrigiert“ schreiben, als CSV (UTF-8) speichern und hier wieder importieren.\n\n" + f.fsName);
        return;
    }

    // ------------------------------------------------------------------ Import
    var fi = File.openDialog("Korrigierte CSV wählen", "CSV:*.csv;Text:*.txt");
    if (!fi) return;
    fi.encoding = "UTF-8"; fi.open("r"); var roh = fi.read(); fi.close();
    roh = roh.replace(/^﻿/, "");
    var trenner = (roh.split("\n")[0].split(";").length >= roh.split("\n")[0].split(",").length) ? ";" : ",";
    var rows = parseCSV(roh, trenner);

    var stat = { ok: 0, gleich: 0, konflikt: [], fehler: [] };
    function importieren() {
        var i, r, cache = {};
        for (i = 1; i < rows.length; i++) {
            r = rows[i];
            if (r.length < 6) continue;
            var neu = r[5];
            if (neu === "" || neu === r[4]) { stat.gleich++; continue; }
            try {
                var sid = parseInt(r[1], 10), idx = parseInt(r[2], 10) - 1;
                var st = cache[sid];
                if (!st) {
                    for (var s = 0; s < doc.stories.length; s++) if (doc.stories[s].id === sid) { st = doc.stories[s]; break; }
                    cache[sid] = st;
                }
                if (!st) { stat.konflikt.push("Nr " + r[0] + ": Geschichte nicht mehr da"); continue; }
                var p = st.paragraphs[idx];
                var alt = sicht(p.contents);
                if (alt !== r[4]) { stat.konflikt.push("Nr " + r[0] + ": Text im Dokument inzwischen anders"); continue; }
                neu = neu.replace(/\r?\n/g, "⏎");
                var a = alt, pre = 0, suf = 0;
                while (pre < a.length && pre < neu.length && a.charAt(pre) === neu.charAt(pre)) pre++;
                while (suf < a.length - pre && suf < neu.length - pre &&
                       a.charAt(a.length - 1 - suf) === neu.charAt(neu.length - 1 - suf)) suf++;
                var altMitte = a.length - pre - suf, neuMitte = neu.substring(pre, neu.length - suf).replace(/⏎/g, LB);
                if (altMitte === 0) p.insertionPoints[pre].contents = neuMitte;
                else if (neuMitte === "") p.characters.itemByRange(pre, pre + altMitte - 1).remove();
                else p.characters.itemByRange(pre, pre + altMitte - 1).contents = neuMitte;
                stat.ok++;
            } catch (e) { stat.fehler.push("Nr " + r[0] + ": " + e.message); }
        }
    }
    app.doScript(importieren, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Text-Lektorat Import");

    var m = "Korrekturen eingespielt: " + stat.ok + "\nUnverändert/leer: " + stat.gleich;
    if (stat.konflikt.length) m += "\n\nÜbersprungen (" + stat.konflikt.length + "):\n" + stat.konflikt.slice(0, 8).join("\n");
    if (stat.fehler.length) m += "\n\nFehler (" + stat.fehler.length + "):\n" + stat.fehler.slice(0, 8).join("\n");
    alert(m);
})();
