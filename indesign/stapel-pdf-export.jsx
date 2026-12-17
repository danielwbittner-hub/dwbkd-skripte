// ============================================================================
// Stapel-PDF-Export.jsx  —  Adobe InDesign                        Version 1.0
// ----------------------------------------------------------------------------
// Exportiert alle InDesign-Dateien (.indd) eines Ordners (auf Wunsch samt
// Unterordnern) mit einem gewählten PDF-Vorgabe-Preset als PDF — ohne die
// Dokumente sichtbar zu öffnen und ohne sie zu verändern oder zu sichern.
// Das PDF landet neben der Datei oder in einem Unterordner „PDF“.
// Am Ende ein Protokoll mit Warnhinweisen je Datei (fehlende Verknüpfungen,
// Übersatz) und Fehlern.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {

    var ordner = Folder.selectDialog("Ordner mit InDesign-Dateien wählen");
    if (!ordner) return;

    var presets = [], i;
    for (i = 0; i < app.pdfExportPresets.length; i++) presets.push(app.pdfExportPresets[i].name);
    if (!presets.length) { alert("Keine PDF-Vorgaben gefunden."); return; }

    var w = new Window("dialog", "Stapel-PDF-Export");
    w.alignChildren = "left";
    w.add("statictext", undefined, "Ordner: " + ordner.fsName);
    var g = w.add("group"); g.add("statictext", undefined, "PDF-Vorgabe:");
    var dd = g.add("dropdownlist", undefined, presets); dd.selection = 0; dd.minimumSize.width = 260;
    var cSub = w.add("checkbox", undefined, "Unterordner einschließen");
    var cPdf = w.add("checkbox", undefined, "PDFs in Unterordner „PDF“ ablegen (sonst neben die Datei)"); cPdf.value = true;
    var cDat = w.add("checkbox", undefined, "Datum an den PDF-Namen hängen (_2026-12-17)");
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Exportieren", { name: "ok" });
    if (w.show() !== 1) return;

    var preset = app.pdfExportPresets.itemByName(dd.selection.text);

    function sammeln(f, rein, liste) {
        var a = f.getFiles(), k;
        for (k = 0; k < a.length; k++) {
            if (a[k] instanceof Folder) { if (rein && a[k].name !== "PDF" && a[k].name !== "Versionen") sammeln(a[k], rein, liste); }
            else if (/\.indd$/i.test(a[k].name) && a[k].name.charAt(0) !== ".") liste.push(a[k]);
        }
    }
    var dateien = [];
    sammeln(ordner, cSub.value, dateien);
    if (!dateien.length) { alert("Keine .indd-Dateien gefunden."); return; }

    function zweiStellig(n) { return (n < 10 ? "0" : "") + n; }
    var d = new Date(), stempel = d.getFullYear() + "-" + zweiStellig(d.getMonth() + 1) + "-" + zweiStellig(d.getDate());

    var pal = new Window("palette", "Stapel-PDF-Export");
    var bar = pal.add("progressbar", undefined, 0, dateien.length); bar.preferredSize = [360, 14];
    var lab = pal.add("statictext", undefined, ""); lab.preferredSize.width = 360;
    pal.show();

    var altInter = app.scriptPreferences.userInteractionLevel;
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.NEVER_INTERACT;

    var ok = 0, zeilen = [];
    for (i = 0; i < dateien.length; i++) {
        var f = dateien[i], doc = null;
        bar.value = i; lab.text = (i + 1) + "/" + dateien.length + "  " + f.displayName; pal.update();
        try {
            doc = app.open(f, false);
            var hinweise = [], j, fehlt = 0, uebersatz = 0;
            for (j = 0; j < doc.links.length; j++) if (doc.links[j].status === LinkStatus.LINK_MISSING) fehlt++;
            for (j = 0; j < doc.stories.length; j++) if (doc.stories[j].overflows) uebersatz++;
            if (fehlt) hinweise.push(fehlt + " fehlende Verknüpfung(en)");
            if (uebersatz) hinweise.push("Übersatztext");

            var ziel = f.parent;
            if (cPdf.value) { ziel = new Folder(f.parent.fsName + "/PDF"); if (!ziel.exists) ziel.create(); }
            var name = decodeURI(f.name).replace(/\.indd$/i, "") + (cDat.value ? "_" + stempel : "") + ".pdf";
            doc.exportFile(ExportFormat.PDF_TYPE, new File(ziel.fsName + "/" + name), false, preset);
            ok++;
            zeilen.push("✓ " + decodeURI(f.name) + (hinweise.length ? "   ⚠ " + hinweise.join(", ") : ""));
        } catch (e) {
            zeilen.push("✗ " + decodeURI(f.name) + "   FEHLER: " + e.message);
        }
        try { if (doc) doc.close(SaveOptions.NO); } catch (e2) {}
    }
    app.scriptPreferences.userInteractionLevel = altInter;
    pal.close();

    // Protokoll als Textdatei in den Ordner, Kurzfassung als Meldung
    var prot = new File(ordner.fsName + "/Stapel-PDF-Protokoll_" + stempel + ".txt");
    prot.encoding = "UTF-8"; prot.lineFeed = "Unix"; prot.open("w");
    prot.write("Stapel-PDF-Export · " + stempel + " · Vorgabe: " + dd.selection.text + "\n\n" + zeilen.join("\n") + "\n");
    prot.close();
    alert(ok + " von " + dateien.length + " PDFs erstellt.\n\n" + zeilen.slice(0, 15).join("\n") +
          (zeilen.length > 15 ? "\n…" : "") + "\n\nProtokoll: " + prot.name);
})();
