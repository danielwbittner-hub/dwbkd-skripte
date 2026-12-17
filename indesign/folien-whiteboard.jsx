// ============================================================================
// Folien-Whiteboard.jsx  —  Adobe InDesign                        Version 1.0
// ----------------------------------------------------------------------------
// Bereitet ein Layout für das dwbkd-Whiteboard vor:
//   • exportiert jede Seite/Doppelseite als JPG (Ordner neben dem Dokument:
//     „<Name>_Folien“, Dateien 01.jpg, 02.jpg …)
//   • schreibt „folien.txt“ mit der Überschrift jeder Seite (größte Schrift
//     der Seite) — daraus lassen sich die Folien-Rahmen auf dem Board
//     beschriften
// Die Bilder legst du danach per Drag & Drop ins Board (Bilder lassen sich dort
// nur so einbetten); den Rahmen-Gerüst-Aufbau kann Claude über den
// Board-Zugang anhand der folien.txt übernehmen.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;
    if (!doc.saved) { alert("Bitte das Dokument erst sichern."); return; }

    var w = new Window("dialog", "Folien für das Whiteboard");
    w.alignChildren = "left";
    var g = w.add("group"); g.add("statictext", undefined, "Auflösung (ppi):"); var fr = g.add("edittext", undefined, "150"); fr.characters = 5;
    var cD = w.add("checkbox", undefined, "Doppelseiten als eine Folie exportieren"); cD.value = doc.documentPreferences.facingPages;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Exportieren", { name: "ok" });
    if (w.show() !== 1) return;

    var basis = decodeURI(doc.name).replace(/\.indd$/i, "");
    var ziel = new Folder(doc.fullName.parent.fsName + "/" + basis + "_Folien"), n = 2;
    while (ziel.exists) { ziel = new Folder(doc.fullName.parent.fsName + "/" + basis + "_Folien_" + n); n++; }
    ziel.create();

    function titel(seiten) {
        var best = "", max = 0, i, j, tfs, t, ps;
        for (i = 0; i < seiten.length; i++) {
            tfs = seiten[i].textFrames.everyItem().getElements();
            for (j = 0; j < tfs.length; j++) {
                try {
                    t = tfs[j].paragraphs[0].contents.replace(/[\r\u0007\u2028]+/g, " ").replace(/^\s+|\s+$/g, "");
                    ps = tfs[j].paragraphs[0].pointSize;
                    if (t !== "" && typeof ps === "number" && ps > max) { max = ps; best = t; }
                } catch (e) {}
            }
        }
        return best;
    }

    var einheiten = [], i;
    if (cD.value) for (i = 0; i < doc.spreads.length; i++) einheiten.push({ pgs: doc.spreads[i].pages.everyItem().getElements(), name: doc.spreads[i].pages[0].name });
    else for (i = 0; i < doc.pages.length; i++) einheiten.push({ pgs: [doc.pages[i]], name: doc.pages[i].name });

    var pr = app.jpegExportPreferences, alt = { r: pr.exportResolution, q: pr.jpegQuality, m: pr.pageString, s: pr.exportingSpread };
    pr.exportResolution = parseInt(fr.text, 10) || 150; pr.jpegQuality = JPEGOptionsQuality.HIGH;
    pr.exportingSpread = cD.value;
    var zeilen = [], fehler = 0;
    for (i = 0; i < einheiten.length; i++) {
        var nr = (i + 1 < 10 ? "0" : "") + (i + 1);
        try {
            pr.pageString = einheiten[i].name;
            doc.exportFile(ExportFormat.JPG, new File(ziel.fsName + "/" + nr + ".jpg"), false);
        } catch (e) { fehler++; }
        zeilen.push(nr + ". " + (titel(einheiten[i].pgs) || "(ohne Überschrift)"));
    }
    try { pr.exportResolution = alt.r; pr.jpegQuality = alt.q; pr.pageString = alt.m; pr.exportingSpread = alt.s; } catch (e2) {}

    var t = new File(ziel.fsName + "/folien.txt");
    t.encoding = "UTF-8"; t.lineFeed = "Unix"; t.open("w"); t.write(zeilen.join("\n") + "\n"); t.close();
    alert(einheiten.length + " Folien exportiert" + (fehler ? " (" + fehler + " Fehler)" : "") + ".\n\n" + ziel.fsName);
    ziel.execute();
})();
