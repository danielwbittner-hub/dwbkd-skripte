#target indesign
// Seiten zu Ebenen – dwbkd
// Fasst alle Seiten des Dokuments auf EINER Seite zusammen: Jede bisherige Seite wird
// zu einer eigenen Ebene („Seite 1“, „Seite 2“ …), die Objekte behalten ihre Position
// auf der Seite. Ebene „Seite 1“ steht ganz oben, danach in Seitenreihenfolge nach unten.
// Musterobjekte (Hintergründe, Seitenzahlen …) werden mit auf die jeweilige Ebene geholt.
// Danach bleibt nur Seite 1 übrig. Tipp: vorher Datei > Speichern unter … als Kopie.
// © 2026 dwbkd · www.dwbkd.de
(function () {
    if (app.documents.length === 0) { alert("Bitte zuerst ein Dokument öffnen."); return; }
    var doc = app.activeDocument;
    var n = doc.pages.length;
    if (n < 2) { alert("Das Dokument hat nur eine Seite."); return; }
    if (!confirm("Alle " + n + " Seiten werden auf Seite 1 zusammengelegt – je Seite eine Ebene.\n" +
                 "Die Seiten 2–" + n + " werden danach gelöscht (per Rückgängig ein Schritt zurückholbar).\n\nFortfahren?")) return;

    var fehler = [], musterAnzahl = 0, musterFehler = 0;
    app.doScript(function () {
        var ziel = doc.pages[0];
        var ebenenSicherung = [];
        for (var i = 0; i < doc.layers.length; i++) {
            ebenenSicherung.push([doc.layers[i], doc.layers[i].locked, doc.layers[i].visible]);
            doc.layers[i].locked = false; doc.layers[i].visible = true;
        }
        // Ebenen anlegen: „Seite n“ zuerst, dann „Seite 1“ zuletzt (liegt dadurch oben)
        var ebenen = [];
        for (var p = n; p >= 1; p--) {
            var name = "Seite " + p, l = null;
            try { l = doc.layers.itemByName(name); l.name; } catch (e) { l = doc.layers.add({ name: name }); }
            ebenen[p] = l;
        }
        // Musterobjekte (z. B. Hintergründe) als echte Seitenobjekte auf jede Seite holen,
        // damit sie auf der jeweiligen „Seite n“-Ebene mitwandern. Sie liegen dort ganz hinten.
        var musterIds = {};
        for (var pp = 0; pp < n; pp++) {
            var sx = doc.pages[pp], mm = null;
            try { mm = sx.appliedMaster; } catch (e) {}
            if (!mm || !mm.isValid) continue;
            var mseite = null;
            for (var mi = 0; mi < mm.pages.length; mi++) { if (mm.pages[mi].side == sx.side) { mseite = mm.pages[mi]; break; } }
            if (!mseite) mseite = mm.pages[0];
            var mitems = mm.allPageItems;       // echte Stapelreihenfolge, vorn zuerst
            for (var mj = 0; mj < mitems.length; mj++) {
                var mi2 = mitems[mj], pg = null;
                try { pg = mi2.parentPage; } catch (e) {}
                if (!pg || pg.id !== mseite.id) continue;
                try { var neuItem = mi2.override(sx); if (neuItem) { musterIds[neuItem.id] = mj; musterAnzahl++; } }
                catch (e) { musterFehler++; }
            }
        }
        // Erst alle Objekte samt Lage relativ zur Seite einsammeln (bei Doppelseiten
        // liefert page.pageItems die ganze Doppelseite – darum über parentPage).
        // Stapelreihenfolge: item.index zählt nur je Objektart (Rechtecke, Textrahmen …) und taugt
        // nicht dafür; allPageItems einer Doppelseite liefert die echte Reihenfolge, vorn zuerst.
        var rang = {};
        for (var sp = 0; sp < doc.spreads.length; sp++) {
            var zl = doc.spreads[sp].allPageItems;
            for (var zi = 0; zi < zl.length; zi++) rang[zl[zi].id] = zi;
        }
        var liste = [];
        var alle = doc.pageItems.everyItem().getElements();
        for (var k = 0; k < alle.length; k++) {
            var it = alle[k], seite = null;
            try { seite = it.parentPage; } catch (e) {}
            if (!seite) { try { seite = it.parent.pages[0]; } catch (e) {} }   // Montagefläche: erste Seite der Doppelseite
            if (!seite) continue;
            if (seite.parent.constructor.name === "MasterSpread") continue;   // Muster selbst nicht anfassen
            var sb = seite.bounds, g = it.geometricBounds;
            liste.push({ it: it, p: seite.documentOffset + 1, dy: g[0] - sb[0], dx: g[1] - sb[1], ly: it.itemLayer.index, z: (musterIds[it.id] !== undefined) ? musterIds[it.id] : rang[it.id], m: (musterIds[it.id] !== undefined) ? 0 : 1 });
        }
        // Stapelreihenfolge innerhalb einer Seite erhalten: von unten nach oben abarbeiten
        // (untere Original-Ebene zuerst, darin erst Musterobjekte, dann hinterstes Objekt zuerst), jedes Objekt nach vorn.
        liste.sort(function (a, b) { return (a.p - b.p) || (b.ly - a.ly) || (a.m - b.m) || (b.z - a.z); });
        // Einzelseiten statt Doppelseiten, damit alles auf einer Seite landen kann
        try { doc.documentPreferences.facingPages = false; } catch (e) {}
        for (var m = 0; m < liste.length; m++) {
            var e = liste[m];
            try {
                if (e.it.locked) e.it.locked = false;
                e.it.itemLayer = ebenen[e.p];
                if (e.p > 1) {
                    e.it.move(ziel);
                    var g2 = e.it.geometricBounds, zb2 = ziel.bounds;
                    e.it.move(undefined, [(zb2[1] + e.dx) - g2[1], (zb2[0] + e.dy) - g2[0]]);
                }
                e.it.bringToFront();       // nach dem Verschieben, sonst geht die Stapelreihenfolge verloren
            } catch (err) { fehler.push("Seite " + e.p + ": " + err.message); }
        }
        // Ebenenreihenfolge festlegen: „Seite 1“ ganz oben, dann 2, 3 … (über allen alten Ebenen)
        for (var q = n; q >= 1; q--) ebenen[q].move(LocationOptions.AT_BEGINNING);
        for (var s = n - 1; s >= 1; s--) doc.pages[s].remove();
        for (var j = 0; j < ebenenSicherung.length; j++) {
            try { ebenenSicherung[j][0].locked = ebenenSicherung[j][1]; ebenenSicherung[j][0].visible = ebenenSicherung[j][2]; } catch (e) {}
        }
    }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Seiten zu Ebenen");
    alert("Fertig: " + n + " Seiten → Seite 1 mit " + n + " Ebenen." + (musterAnzahl ? "\n" + musterAnzahl + " Musterobjekte übernommen." : "") + (musterFehler ? "\n" + musterFehler + " Musterobjekte ließen sich nicht übernehmen." : "") + (fehler.length ? "\n\nProbleme (" + fehler.length + "):\n" + fehler.slice(0, 8).join("\n") : ""));
})();
