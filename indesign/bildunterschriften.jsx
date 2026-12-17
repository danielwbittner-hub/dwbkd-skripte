// ============================================================================
// Bildunterschriften.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Setzt unter jeden markierten Bildrahmen (ohne Auswahl: alle Bilder des
// Dokuments) einen Textrahmen mit Bildunterschrift aus den Datei-Metadaten.
// Vorlage mit Platzhaltern: {titel} {beschreibung} {autor} {ort} {datei}
// Beispiel:  {beschreibung} · {ort} · Foto: {autor}
// Fehlende Angaben fallen samt ihrem Trenner „ · “ weg; Bilder ganz ohne
// Metadaten werden übersprungen und gemeldet. Optional mit Absatzformat.
// Der Bildrahmen selbst wird nicht verändert. Ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument, i;

    var sty = ["(kein Format)"]; for (i = 0; i < doc.allParagraphStyles.length; i++) if (doc.allParagraphStyles[i].name.charAt(0) !== "[") sty.push(doc.allParagraphStyles[i].name);
    var w = new Window("dialog", "Bildunterschriften aus Metadaten");
    w.alignChildren = "left";
    w.add("statictext", undefined, "Vorlage ({titel} {beschreibung} {autor} {ort} {datei}):");
    var ft = w.add("edittext", undefined, "{beschreibung} · {ort} · Foto: {autor}"); ft.characters = 44;
    var g = w.add("group"); g.add("statictext", undefined, "Absatzformat:"); var dd = g.add("dropdownlist", undefined, sty); dd.selection = 0; dd.minimumSize.width = 200;
    var g2 = w.add("group"); g2.add("statictext", undefined, "Abstand unter Bild / Höhe (mm):");
    var fab = g2.add("edittext", undefined, "2"); fab.characters = 4; var fh = g2.add("edittext", undefined, "8"); fh.characters = 4;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Erzeugen", { name: "ok" });
    if (w.show() !== 1) return;

    var abst = parseFloat(fab.text.replace(",", ".")) || 2, hoehe = parseFloat(fh.text.replace(",", ".")) || 8;
    var ziele = [], q = app.selection.length ? app.selection : doc.allPageItems;
    for (i = 0; i < q.length; i++) { try { if (q[i].allGraphics && q[i].allGraphics.length && q[i].parentPage) ziele.push(q[i]); } catch (e) {} }
    if (!ziele.length) { alert("Keine Bildrahmen gefunden."); return; }

    function meta(rahmen) {
        var m = { titel: "", beschreibung: "", autor: "", ort: "", datei: "" };
        try {
            var gr = rahmen.allGraphics[0], x = gr.itemLink.linkXmp;
            m.datei = decodeURI(gr.itemLink.name).replace(/\.[^.]+$/, "");
            try { m.titel = x.documentTitle || ""; } catch (e) {}
            try { m.beschreibung = x.description || ""; } catch (e) {}
            try { m.autor = x.author || x.creator || ""; } catch (e) {}
            try { m.ort = x.cityName || x.city || ""; } catch (e) {}
        } catch (e) {}
        return m;
    }
    function fuellen(vorlage, m) {
        var teile = vorlage.split(" · "), out = [], i, ok;
        for (i = 0; i < teile.length; i++) {
            ok = true; var t = teile[i].replace(/\{(\w+)\}/g, function (a, k) { var v = m[k] || ""; if (!v && k !== "datei") ok = false; return v; });
            if (ok) out.push(t);
        }
        return out.join(" · ");
    }

    var neu = 0, leer = [];
    app.doScript(function () {
        var vp = doc.viewPreferences, h = vp.horizontalMeasurementUnits, v = vp.verticalMeasurementUnits, o = vp.rulerOrigin;
        vp.horizontalMeasurementUnits = vp.verticalMeasurementUnits = MeasurementUnits.MILLIMETERS; vp.rulerOrigin = RulerOrigin.SPREAD_ORIGIN;
        try {
            for (var k = 0; k < ziele.length; k++) {
                var m = meta(ziele[k]), s = fuellen(ft.text, m);
                if (s.replace(/\s|·|Foto:/g, "") === "" || (!m.titel && !m.beschreibung && !m.autor && !m.ort)) { leer.push(m.datei || "?"); continue; }
                var b = ziele[k].geometricBounds, pg = ziele[k].parentPage.parent;
                var tf = pg.textFrames.add(ziele[k].itemLayer, undefined, undefined, { geometricBounds: [b[2] + abst, b[1], b[2] + abst + hoehe, b[3]] });
                tf.contents = s;
                if (dd.selection.index > 0) tf.texts[0].appliedParagraphStyle = doc.allParagraphStyles[(function () { for (var j = 0; j < doc.allParagraphStyles.length; j++) if (doc.allParagraphStyles[j].name === dd.selection.text) return j; return 0; })()];
                else tf.texts[0].pointSize = 7;
                neu++;
            }
        } finally { vp.horizontalMeasurementUnits = h; vp.verticalMeasurementUnits = v; vp.rulerOrigin = o; }
    }, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Bildunterschriften");
    alert(neu + " Bildunterschrift(en) angelegt." + (leer.length ? "\n\nOhne Metadaten übersprungen (" + leer.length + "):\n" + leer.slice(0, 10).join("\n") : ""));
})();
