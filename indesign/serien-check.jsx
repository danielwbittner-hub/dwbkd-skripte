// ============================================================================
// Serien-Check.jsx  —  Adobe InDesign                             Version 1.0
// ----------------------------------------------------------------------------
// Prüft eine Datenquelle (CSV/TXT) VOR der Datenzusammenführung:
//   • Trennzeichen erkennen (Tab, Semikolon, Komma)
//   • Zeilen mit falscher Spaltenzahl
//   • leere Pflichtfelder je Spalte, doppelte Zeilen, doppelte Spaltennamen
//   • Bildspalten (Name beginnt mit @): gibt es die Dateien wirklich?
//   • Leerzeichen am Rand, Sonderzeichen im Spaltennamen (InDesign mag das nicht)
// Auf Wunsch schreibt es eine bereinigte Fassung: Tab-getrennt, UTF-8,
// Ränder getrimmt — genau das, was „Datenquelle auswählen“ zuverlässig liest.
// Das Original und das Dokument bleiben unverändert.
// Bilddateien relativ angegebener Pfade werden neben der Datenquelle gesucht.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    var f = File.openDialog("Datenquelle wählen", "Daten:*.csv;*.txt;*.tsv");
    if (!f) return;
    f.encoding = "UTF-8"; f.open("r"); var roh = f.read().replace(/^﻿/, ""); f.close();
    var kopf = roh.split(/\r?\n/)[0];
    var cand = [["\t", kopf.split("\t").length], [";", kopf.split(";").length], [",", kopf.split(",").length]];
    cand.sort(function (a, b) { return b[1] - a[1]; });
    var tr = cand[0][0], trName = tr === "\t" ? "Tab" : (tr === ";" ? "Semikolon" : "Komma");

    var rows = [], row = [], cur = "", q = false, i, c;
    for (i = 0; i < roh.length; i++) {
        c = roh.charAt(i);
        if (q) { if (c === '"') { if (roh.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
        else if (c === '"') q = true;
        else if (c === tr) { row.push(cur); cur = ""; }
        else if (c === "\n" || c === "\r") { if (c === "\r" && roh.charAt(i + 1) === "\n") i++; row.push(cur); cur = ""; rows.push(row); row = []; }
        else cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    while (rows.length && rows[rows.length - 1].join("") === "") rows.pop();
    if (rows.length < 2) { alert("Keine Datenzeilen gefunden."); return; }

    var kopfz = rows[0], n = kopfz.length, rep = [], j, r;
    rep.push("Datei: " + f.displayName + "\nTrennzeichen: " + trName + "   Spalten: " + n + "   Datenzeilen: " + (rows.length - 1) + "\n");

    // Spaltennamen
    var seen = {}, probs = 0;
    for (j = 0; j < n; j++) {
        var nm = kopfz[j].replace(/^\s+|\s+$/g, "");
        if (nm === "") { rep.push("✗ Spalte " + (j + 1) + " hat keinen Namen."); probs++; }
        if (seen[nm]) { rep.push("✗ Spaltenname doppelt: „" + nm + "“"); probs++; }
        seen[nm] = true;
        if (/[^\wÄÖÜäöüß@ \-]/.test(nm)) { rep.push("⚠ Sonderzeichen im Spaltennamen: „" + nm + "“"); probs++; }
    }

    // Zeilen
    var leer = []; for (j = 0; j < n; j++) leer[j] = 0;
    var dup = {}, falsch = [], dups = [], bilder = [], rand = 0, bildSp = [];
    for (j = 0; j < n; j++) if (kopfz[j].charAt(0) === "@") bildSp.push(j);
    for (i = 1; i < rows.length; i++) {
        r = rows[i];
        if (r.length !== n) falsch.push((i + 1) + " (" + r.length + " statt " + n + ")");
        var key = r.join("\u0001");
        if (dup[key]) dups.push(i + 1); else dup[key] = true;
        for (j = 0; j < n; j++) {
            var v = r[j] === undefined ? "" : r[j];
            if (v.replace(/\s/g, "") === "") leer[j]++;
            if (v !== v.replace(/^\s+|\s+$/g, "")) rand++;
        }
        for (j = 0; j < bildSp.length; j++) {
            var p = (r[bildSp[j]] || "").replace(/^\s+|\s+$/g, "");
            if (p === "") continue;
            var bf = /^(\/|[A-Za-z]:)/.test(p) ? new File(p) : new File(f.parent.fsName + "/" + p);
            if (!bf.exists) bilder.push("Zeile " + (i + 1) + ": " + p);
        }
    }
    if (falsch.length) { rep.push("✗ Zeilen mit falscher Spaltenzahl: " + falsch.slice(0, 12).join(", ")); probs++; }
    if (dups.length)   { rep.push("⚠ Doppelte Zeilen: " + dups.slice(0, 12).join(", ")); probs++; }
    if (rand)          { rep.push("⚠ " + rand + " Felder mit Leerzeichen am Rand (werden bereinigt)."); }
    for (j = 0; j < n; j++) if (leer[j] > 0 && leer[j] < rows.length - 1) rep.push("⚠ Spalte „" + kopfz[j] + "“: " + leer[j] + " leere Felder");
    if (bildSp.length) rep.push(bilder.length ? "✗ Fehlende Bilddateien (" + bilder.length + "):\n   " + bilder.slice(0, 12).join("\n   ") : "✓ Alle Bilddateien gefunden.");
    if (bilder.length) probs++;
    if (!probs) rep.push("\n✓ Keine groben Probleme gefunden.");

    var d = new Window("dialog", "Serien-Check");
    var tf = d.add("edittext", undefined, rep.join("\n"), { multiline: true, readonly: true }); tf.preferredSize = [600, 320];
    var g = d.add("group"); g.alignment = "right";
    var bS = g.add("button", undefined, "Bereinigte Fassung speichern");
    g.add("button", undefined, "Schließen", { name: "ok" });
    bS.onClick = function () {
        var out = new File(f.parent.fsName + "/" + decodeURI(f.name).replace(/\.[^.]+$/, "") + "_bereinigt.txt"), k = 2;
        while (out.exists) { out = new File(f.parent.fsName + "/" + decodeURI(f.name).replace(/\.[^.]+$/, "") + "_bereinigt_" + k + ".txt"); k++; }
        var z = [], a, b, t;
        for (a = 0; a < rows.length; a++) {
            t = [];
            for (b = 0; b < n; b++) t.push(String(rows[a][b] === undefined ? "" : rows[a][b]).replace(/^\s+|\s+$/g, "").replace(/[\t\r\n]+/g, " "));
            z.push(t.join("\t"));
        }
        out.encoding = "UTF-8"; out.lineFeed = "Unix"; out.open("w"); out.write("﻿" + z.join("\n") + "\n"); out.close();
        alert("Gespeichert: " + out.fsName);
    };
    d.show();
})();
