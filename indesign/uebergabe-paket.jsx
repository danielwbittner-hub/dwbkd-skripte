// ============================================================================
// Uebergabe-Paket.jsx  —  Adobe InDesign                          Version 1.0
// ----------------------------------------------------------------------------
// Ein Klick für die Kundenübergabe: sichert das Dokument, verpackt es mit
// Schriften und Verknüpfungen (Datei > Verpacken, aber ohne Dialogkette),
// legt ein PDF mit gewählter Vorgabe dazu und schreibt einen Bericht
// (Format, Seiten, Anschnitt, Schriften, Verknüpfungen, Farbfelder).
//
//   <Name>_Uebergabe_2026-12-17/
//       Name.indd, Document fonts/, Links/, Name.pdf, Uebergabe-Bericht.txt
//
// Bestehende Ordner werden nie überschrieben (es wird hochgezählt).
// Hinweis: Schriften nur weitergeben, wenn die Lizenz es erlaubt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {

    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;
    if (!doc.saved) { alert("Das Dokument wurde noch nie gesichert.\nBitte erst „Sichern unter …“."); return; }

    var presets = ["(kein PDF)"], i;
    for (i = 0; i < app.pdfExportPresets.length; i++) presets.push(app.pdfExportPresets[i].name);

    var w = new Window("dialog", "Übergabe-Paket");
    w.alignChildren = "left";
    var cF = w.add("checkbox", undefined, "Schriften kopieren"); cF.value = true;
    var cL = w.add("checkbox", undefined, "Verknüpfungen kopieren"); cL.value = true;
    var cH = w.add("checkbox", undefined, "Verborgene Ebenen einschließen"); cH.value = false;
    var g = w.add("group"); g.add("statictext", undefined, "PDF beilegen:");
    var dd = g.add("dropdownlist", undefined, presets); dd.selection = Math.min(1, presets.length - 1); dd.minimumSize.width = 240;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Paket schnüren", { name: "ok" });
    if (w.show() !== 1) return;

    function zz(n) { return (n < 10 ? "0" : "") + n; }
    var d = new Date(), stempel = d.getFullYear() + "-" + zz(d.getMonth() + 1) + "-" + zz(d.getDate());
    var basis = decodeURI(doc.name).replace(/\.indd$/i, "");
    var ziel = new Folder(doc.fullName.parent.fsName + "/" + basis + "_Uebergabe_" + stempel), n = 2;
    while (ziel.exists) { ziel = new Folder(doc.fullName.parent.fsName + "/" + basis + "_Uebergabe_" + stempel + "_" + n); n++; }
    ziel.create();

    try { if (doc.modified) doc.save(); } catch (e) { alert("Sichern fehlgeschlagen: " + e); return; }

    var meldung = [];
    try {
        // (Ordner, Schriften, Grafiken, Profile, Grafiken aktualisieren, verborgene Ebenen, Preflight ignorieren, Bericht)
        doc.packageForPrint(ziel, cF.value, cL.value, true, true, cH.value, true, false);
        meldung.push("Paket: ok");
    } catch (e) { alert("Verpacken fehlgeschlagen:\n" + e.message); return; }

    var pdfName = "";
    if (dd.selection.index > 0) {
        try {
            pdfName = basis + ".pdf";
            doc.exportFile(ExportFormat.PDF_TYPE, new File(ziel.fsName + "/" + pdfName), false,
                           app.pdfExportPresets.itemByName(dd.selection.text));
            meldung.push("PDF: " + pdfName);
        } catch (e) { meldung.push("PDF fehlgeschlagen: " + e.message); pdfName = ""; }
    }

    // ------------------------------------------------------------------ Bericht
    var dp = doc.documentPreferences, z = [], vp = doc.viewPreferences;
    var altH = vp.horizontalMeasurementUnits, altV = vp.verticalMeasurementUnits;
    vp.horizontalMeasurementUnits = vp.verticalMeasurementUnits = MeasurementUnits.MILLIMETERS;   // Maße im Bericht in mm
    function mm(x) { return Math.round(x * 10) / 10; }
    z.push("ÜBERGABE-BERICHT  ·  " + basis + "  ·  " + stempel, "");
    z.push("Seiten: " + doc.pages.length + "   Format: " + mm(dp.pageWidth) + " × " + mm(dp.pageHeight) + " mm");
    z.push("Anschnitt (o/u/i/a): " + dp.documentBleedTopOffset + " / " + dp.documentBleedBottomOffset + " / " +
           dp.documentBleedInsideOrLeftOffset + " / " + dp.documentBleedOutsideOrRightOffset + "  mm");
    z.push("Farbmodus Profil: CMYK " + (doc.cmykProfile || "?") + "  ·  RGB " + (doc.rgbProfile || "?"), "");
    z.push("SCHRIFTEN");
    var fehltS = 0;
    for (i = 0; i < doc.fonts.length; i++) {
        var f = doc.fonts[i], st = "";
        try { st = f.status === FontStatus.INSTALLED ? "" : "   [" + String(f.status) + "]"; if (f.status === FontStatus.NOT_AVAILABLE) fehltS++; } catch (e) {}
        z.push("  " + f.fontFamily + " " + f.fontStyleName + "  (" + f.fontType + ")" + st);
    }
    z.push("", "VERKNÜPFUNGEN");
    var fehltL = 0;
    for (i = 0; i < doc.links.length; i++) {
        var l = doc.links[i], ls = "";
        try { if (l.status === LinkStatus.LINK_MISSING) { ls = "   [FEHLT]"; fehltL++; } else if (l.status === LinkStatus.LINK_OUT_OF_DATE) ls = "   [GEÄNDERT]"; } catch (e) {}
        z.push("  " + l.name + "  (S. " + (function () { try { return l.parent.parentPage.name; } catch (e) { return "–"; } })() + ")" + ls);
    }
    z.push("", "FARBFELDER");
    for (i = 0; i < doc.swatches.length; i++) {
        var s = doc.swatches[i];
        if (s.name.charAt(0) === "[" || s.constructor.name === "Swatch") continue;
        var m = ""; try { m = s.model === ColorModel.SPOT ? "Sonderfarbe" : "Prozess " + s.space; } catch (e) {}
        z.push("  " + s.name + "  " + m);
    }
    if (fehltS || fehltL) z.push("", "⚠ ACHTUNG: " + fehltS + " fehlende Schrift(en), " + fehltL + " fehlende Verknüpfung(en).");

    vp.horizontalMeasurementUnits = altH; vp.verticalMeasurementUnits = altV;
    var rep = new File(ziel.fsName + "/Uebergabe-Bericht.txt");
    rep.encoding = "UTF-8"; rep.lineFeed = "Unix"; rep.open("w"); rep.write(z.join("\n") + "\n"); rep.close();

    alert("Übergabe-Paket fertig.\n\n" + meldung.join("\n") +
          (fehltS || fehltL ? "\n\n⚠ " + fehltS + " fehlende Schrift(en), " + fehltL + " fehlende Verknüpfung(en) – siehe Bericht." : "") +
          "\n\nOrdner: " + ziel.fsName);
    ziel.execute();
})();
