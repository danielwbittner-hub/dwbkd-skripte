// ============================================================================
// Formate-Report.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Schreibt alle Absatzformate als CSV (Excel-tauglich): Gruppe, Name,
// Schrift, Schnitt, Größe, Zeilenabstand, Ausrichtung, Verwendung (Anzahl
// Absätze), Grundformat. Dazu eine Warnliste „fast gleiche“ Formate
// (gleiche Schrift und Schnitt, Größe oder Zeilenabstand ≤ 0,5 pt Unterschied)
// und Formate, die nirgends verwendet werden. Das Dokument bleibt unverändert.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;

    // Verwendung zählen: je Geschichte alle Absatzformate auf einmal
    var zaehl = {}, s, i, arr;
    for (s = 0; s < doc.stories.length; s++) {
        try {
            arr = doc.stories[s].paragraphs.everyItem().appliedParagraphStyle;
            for (i = 0; i < arr.length; i++) { var id = arr[i].id; zaehl[id] = (zaehl[id] || 0) + 1; }
        } catch (e) {}
    }

    function sammeln(parent, gruppe, out) {
        var i, st;
        for (i = 0; i < parent.paragraphStyles.length; i++) {
            st = parent.paragraphStyles[i];
            if (st.name.charAt(0) === "[") continue;
            out.push({ s: st, gruppe: gruppe });
        }
        for (i = 0; i < parent.paragraphStyleGroups.length; i++)
            sammeln(parent.paragraphStyleGroups[i], (gruppe ? gruppe + " / " : "") + parent.paragraphStyleGroups[i].name, out);
    }
    var liste = []; sammeln(doc, "", liste);
    if (!liste.length) { alert("Keine eigenen Absatzformate vorhanden."); return; }

    function q(t) { return '"' + String(t).replace(/"/g, '""') + '"'; }
    function ausr(a) { try { return String(a).replace(/_ALIGN|_/g, " ").toLowerCase(); } catch (e) { return ""; } }

    var zeilen = ['"Gruppe";"Name";"Schrift";"Schnitt";"Größe pt";"Zeilenabstand";"Ausrichtung";"Verwendung";"Grundformat"'];
    var daten = [], k;
    for (k = 0; k < liste.length; k++) {
        var st = liste[k].s, d = { name: st.name, gruppe: liste[k].gruppe };
        try { d.font = st.appliedFont.name ? st.appliedFont.fontFamily : String(st.appliedFont); } catch (e) { d.font = String(st.appliedFont); }
        try { d.schnitt = st.fontStyle; } catch (e) { d.schnitt = ""; }
        try { d.gr = st.pointSize; } catch (e) { d.gr = ""; }
        try { d.zl = st.leading === Leading.AUTO ? "auto" : st.leading; } catch (e) { d.zl = ""; }
        try { d.ausr = ausr(st.justification); } catch (e) { d.ausr = ""; }
        d.n = zaehl[st.id] || 0;
        try { d.basis = st.basedOn && st.basedOn.name ? st.basedOn.name : ""; } catch (e) { d.basis = ""; }
        daten.push(d);
        zeilen.push([q(d.gruppe), q(d.name), q(d.font), q(d.schnitt), String(d.gr).replace(".", ","), String(d.zl).replace(".", ","), q(d.ausr), d.n, q(d.basis)].join(";"));
    }

    var warn = [], a, b, unbenutzt = [];
    for (a = 0; a < daten.length; a++) {
        if (daten[a].n === 0) unbenutzt.push(daten[a].name);
        for (b = a + 1; b < daten.length; b++) {
            var x = daten[a], y = daten[b];
            if (x.font === y.font && x.schnitt === y.schnitt && typeof x.gr === "number" && typeof y.gr === "number" &&
                Math.abs(x.gr - y.gr) <= 0.5 && (x.gr !== y.gr || String(x.zl) !== String(y.zl)) )
                warn.push(x.name + "  ≈  " + y.name + "   (" + x.gr + "/" + x.zl + " pt  vs  " + y.gr + "/" + y.zl + " pt)");
        }
    }

    var f = File.saveDialog("Formate-Report als CSV speichern", "CSV:*.csv");
    if (f) {
        if (!/\.csv$/i.test(f.name)) f = new File(f.fsName + ".csv");
        f.encoding = "UTF-8"; f.lineFeed = "Unix"; f.open("w"); f.write("﻿" + zeilen.join("\n") + "\n"); f.close();
    }

    var d2 = new Window("dialog", "Formate-Report");
    var t = daten.length + " Absatzformate" + (f ? " · CSV gespeichert: " + f.name : "") + "\n\n" +
        "FAST GLEICHE FORMATE (" + warn.length + "):\n" + (warn.length ? warn.join("\n") : "keine") + "\n\n" +
        "UNBENUTZT (" + unbenutzt.length + "):\n" + (unbenutzt.length ? unbenutzt.join(", ") : "keine");
    var tf = d2.add("edittext", undefined, t, { multiline: true, readonly: true }); tf.preferredSize = [560, 340];
    d2.add("button", undefined, "OK", { name: "ok" }); d2.show();
})();
