// ============================================================================
// Verknuepfungen-Aufraeumen.jsx  —  Adobe InDesign                Version 1.0
// ----------------------------------------------------------------------------
// Bringt die Verknüpfungen eines Dokuments in Ordnung:
//   • Fehlende suchen: durchsucht einen gewählten Ordner (samt Unterordnern)
//     nach dem Dateinamen und verknüpft neu
//   • Einsammeln: kopiert alle verknüpften Dateien in den Ordner „Links“
//     neben dem Dokument und verknüpft darauf um (Originale bleiben liegen)
//   • Geänderte aktualisieren
// Jede Funktion einzeln wählbar. Es wird nie etwas gelöscht oder überschrieben.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;
    if (doc.links.length === 0) { alert("Das Dokument hat keine Verknüpfungen."); return; }

    var w = new Window("dialog", "Verknüpfungen aufräumen");
    w.alignChildren = "left";
    var cU = w.add("checkbox", undefined, "Geänderte Verknüpfungen aktualisieren"); cU.value = true;
    var cF = w.add("checkbox", undefined, "Fehlende in einem Ordner suchen und neu verknüpfen"); cF.value = true;
    var cE = w.add("checkbox", undefined, "Alle Verknüpfungen in den Ordner „Links“ einsammeln"); cE.value = false;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Los", { name: "ok" });
    if (w.show() !== 1) return;

    var suchOrdner = null;
    if (cF.value) { suchOrdner = Folder.selectDialog("Ordner, in dem die fehlenden Dateien liegen"); if (!suchOrdner) cF.value = false; }
    if (cE.value && !doc.saved) { alert("Zum Einsammeln muss das Dokument erst gesichert sein."); return; }

    var log = { akt: 0, neu: 0, nichtGefunden: [], kopiert: 0, fehler: [] };

    function indexAufbauen(ordner, idx) {
        var a = ordner.getFiles(), i;
        for (i = 0; i < a.length; i++) {
            if (a[i] instanceof Folder) { if (a[i].name.charAt(0) !== ".") indexAufbauen(a[i], idx); }
            else { var n = decodeURI(a[i].name).toLowerCase(); if (!idx[n]) idx[n] = a[i]; }
        }
        return idx;
    }

    function lauf() {
        var i, l;
        if (cU.value) {
            for (i = 0; i < doc.links.length; i++) {
                l = doc.links[i];
                try { if (l.status === LinkStatus.LINK_OUT_OF_DATE) { l.update(); log.akt++; } } catch (e) { log.fehler.push(l.name + ": " + e.message); }
            }
        }
        if (cF.value) {
            var idx = indexAufbauen(suchOrdner, {});
            for (i = 0; i < doc.links.length; i++) {
                l = doc.links[i];
                try {
                    if (l.status !== LinkStatus.LINK_MISSING) continue;
                    var f = idx[decodeURI(l.name).toLowerCase()];
                    if (f) { l.relink(f); log.neu++; } else log.nichtGefunden.push(l.name);
                } catch (e) { log.fehler.push(l.name + ": " + e.message); }
            }
        }
        if (cE.value) {
            var ziel = new Folder(doc.fullName.parent.fsName + "/Links");
            if (!ziel.exists) ziel.create();
            var kopiert = {};
            for (i = 0; i < doc.links.length; i++) {
                l = doc.links[i];
                try {
                    if (l.status === LinkStatus.LINK_MISSING) continue;
                    var quelle = new File(l.filePath);
                    if (!quelle.exists || quelle.parent.fsName === ziel.fsName) continue;
                    var key = quelle.fsName, zf = kopiert[key];
                    if (!zf) {
                        var name = decodeURI(quelle.name), base = name.replace(/\.[^.]+$/, ""), ext = name.indexOf(".") >= 0 ? name.replace(/^.*(\.[^.]+)$/, "$1") : "", n = 2;
                        zf = new File(ziel.fsName + "/" + name);
                        while (zf.exists) { zf = new File(ziel.fsName + "/" + base + "_" + n + ext); n++; }
                        quelle.copy(zf); kopiert[key] = zf; log.kopiert++;
                    }
                    l.relink(zf);
                } catch (e) { log.fehler.push(l.name + ": " + e.message); }
            }
        }
    }
    app.doScript(lauf, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Verknüpfungen aufräumen");

    var m = "Aktualisiert: " + log.akt + "\nNeu verknüpft: " + log.neu + "\nEingesammelt (kopiert): " + log.kopiert;
    if (log.nichtGefunden.length) m += "\n\nNicht gefunden (" + log.nichtGefunden.length + "):\n" + log.nichtGefunden.slice(0, 10).join("\n");
    if (log.fehler.length) m += "\n\nFehler (" + log.fehler.length + "):\n" + log.fehler.slice(0, 6).join("\n");
    alert(m);
})();
