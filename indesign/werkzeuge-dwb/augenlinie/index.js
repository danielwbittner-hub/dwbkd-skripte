// Augenlinie dwb: alle Augen auf eine Linie. Bedienfeld-Teil.
"use strict";
(function () {
    const d = window.dwb, logik = window.augenLogik;
    const ARTEN = ["median", "fest", "gleich"];
    let werte = { hoehe: "40", kopfArt: 0, kopf: "30", linie: 0, blick: true, luecken: true };

    function lesen() {
        werte = {
            hoehe: d.$("hoehe").value, kopfArt: Math.max(0, d.$("kopfArt").selectedIndex), kopf: d.$("kopf").value,
            linie: Math.max(0, d.$("linie").selectedIndex), blick: d.$("blick").checked, luecken: d.$("luecken").checked
        };
    }
    function kopfZeile() {
        const soll = werte.kopfArt === 1 ? "" : "none";
        if (d.$("kopfZeile").style.display !== soll) { d.$("kopfZeile").style.display = soll; d.rollen(); }
    }
    function merken() { lesen(); kopfZeile(); d.sichern(werte); }

    function optionen() {
        lesen();
        return {
            augenhoehe: logik.eingabe(werte.hoehe, 10, 90, "Augenhöhe"),
            kopfArt: ARTEN[werte.kopfArt],
            kopf: werte.kopfArt === 1 ? logik.eingabe(werte.kopf, 5, 90, "Gesicht") : 0,
            absolut: werte.linie === 1, blickraum: werte.blick, luecken: werte.luecken
        };
    }

    const zeige = (id) => () => d.tu("zeige …", async () => { await d.kern("dwbZeige", { id }); d.status("Ausgewählt."); });

    function zeigen(liste) {
        d.liste("liste", liste.map((e) => ({
            stufe: e.stufe, titel: e.name, detail: e.text, rechts: e.seite ? "S. " + e.seite : "", klick: zeige(e.id)
        })), "Bildrahmen markieren, dann „Augen ausrichten“.");
    }

    async function ausrichten() {
        const o = optionen();
        const roh = await d.kern("augenLesen", { helfer: (await d.pluginPfad()) + "/helfer/augen" });
        const plan = logik.plane(roh.rahmen, JSON.parse(roh.gesichter), o);
        const erg = plan.saetze.length ? await d.kern("augenSetzen", { saetze: plan.saetze }) : { fehler: [] };
        for (const f of erg.fehler) {
            const e = plan.liste.find((x) => x.id === f.id);
            e.stufe = "ernst";
            e.text = "Nicht angefasst: " + f.grund;
        }
        zeigen(plan.liste);
        const aus = plan.ausgelassen + erg.fehler.length, ok = plan.ausgerichtet - erg.fehler.length;
        let text = ok + " ausgerichtet";
        if (plan.hinweise) text += ", " + plan.hinweise + " mit Hinweis";
        if (aus) text += ", " + aus + " nicht angefasst";
        if (plan.vorschlag) text += ". Mit Augenhöhe " + plan.vorschlag + " % passen alle ohne Lücke.";
        d.status(text, aus ? "fehler" : plan.hinweise ? "warn" : "erfolg");
    }

    async function bereit() {
        werte = await d.einstellungen(werte);
        d.$("hoehe").value = werte.hoehe;
        d.$("kopf").value = werte.kopf;
        d.$("kopfArt").selectedIndex = werte.kopfArt;
        d.$("linie").selectedIndex = werte.linie;
        d.$("blick").checked = werte.blick;
        d.$("luecken").checked = werte.luecken;
        kopfZeile();
        for (const id of ["hoehe", "kopf", "kopfArt", "linie", "blick", "luecken"]) {
            d.$(id).addEventListener("input", merken);
            d.$(id).addEventListener("change", merken);
        }
        d.klick("ausrichten", () => d.tu("suche Gesichter …", ausrichten));
        zeigen([]);
    }

    // Ohne echtes Foto: eine Datei ohne Gesicht durch den Helfer schicken (Pfad, Rechte, Antwort),
    // dann mit erfundenen Gesichtsdaten ausrichten und die Augenpunkte nachmessen.
    async function test(merke) {
        const datenordner = (await require("uxp").storage.localFileSystem.getDataFolder()).nativePath;
        const bild = JSON.stringify(datenordner + "/selbsttest-flaeche.jpg");
        const { app, ScriptLanguage } = require("indesign");
        const skript = (s) => app.doScript(s, ScriptLanguage.JAVASCRIPT);
        const id = Number(skript(
            'var me = app.scriptPreferences.measurementUnit; app.scriptPreferences.measurementUnit = MeasurementUnits.POINTS;' +
            'var q = app.documents.add(); var f = q.pages[0].rectangles.add({geometricBounds: [40, 40, 400, 300]});' +
            // Gemerkter Seitenbereich vom letzten JPG-Export kann InDesign abschießen (Baulehre 5).
            'f.fillColor = q.swatches.itemByName("Black"); var j = app.jpegExportPreferences, mr = j.jpegExportRange;' +
            'j.jpegExportRange = ExportRangeOrAllPages.EXPORT_ALL; q.exportFile(ExportFormat.JPG, File(' + bild + '), false); j.jpegExportRange = mr; q.close(SaveOptions.NO);' +
            'var t = app.documents.add(); var p = t.pages[0], alle = [];' +
            'for (var i = 0; i < 2; i++) { var r = p.rectangles.add({geometricBounds: [60, 60 + i * 180, 260, 210 + i * 180]});' +
            'r.place(File(' + bild + ')); r.fit(FitOptions.FILL_PROPORTIONALLY); r.fit(FitOptions.CENTER_CONTENT); alle.push(r); }' +
            't.select(alle); app.scriptPreferences.measurementUnit = me; t.id;'));
        try {
            const helfer = (await d.pluginPfad()) + "/helfer/augen";
            const roh = await d.kern("augenLesen", { helfer });
            const leer = JSON.parse(roh.gesichter);
            merke("Helfer: " + leer.length + " Antworten");
            if (leer.length !== 2 || leer.some((g) => g.fehler || g.gesichter.length)) throw new Error("Helfer antwortet nicht wie erwartet");
            const erfunden = leer.map((g, i) => Object.assign({}, g, {
                gesichter: [{ augen: [0.5, 0.45 + i * 0.05], kopf: [0.35, 0.3, 0.3, 0.2 + i * 0.05], drehung: 0 }]
            }));
            // Großes Gesicht = stark vergrößert, dann ist die Linie auch ohne Lücke erreichbar.
            const plan = logik.plane(roh.rahmen, erfunden, { augenhoehe: 0.4, kopfArt: "fest", kopf: 0.5, absolut: false, blickraum: true, luecken: true });
            const erg = await d.kern("augenSetzen", { saetze: plan.saetze });
            if (erg.fehler.length || erg.geaendert !== 2) throw new Error("Setzen: " + JSON.stringify(erg));
            const nach = await d.kern("augenLesen", { helfer });
            nach.rahmen.forEach((r) => {
                const i = roh.rahmen.findIndex((x) => x.id === r.id);
                const y = r.bild[1] + (0.45 + i * 0.05) * (r.bild[3] - r.bild[1]);
                const soll = r.rahmen[1] + 0.4 * (r.rahmen[3] - r.rahmen[1]);
                merke("Augen " + y.toFixed(2) + " / Linie " + soll.toFixed(2));
                if (Math.abs(y - soll) > 0.5) throw new Error("Augen nicht auf der Linie");
            });
            skript("app.activeDocument.undo();");
            const zurueck = await d.kern("augenLesen", { helfer });
            zurueck.rahmen.forEach((r) => {
                const alt = roh.rahmen.find((x) => x.id === r.id);
                if (r.bild.some((v, i) => Math.abs(v - alt.bild[i]) > 0.5)) throw new Error("Rückgängig stellt nicht alles her");
            });
        } finally {
            skript("app.documents.itemByID(" + id + ").close(SaveOptions.NO);");
        }
    }

    d.start({ panel: "dwbAugenlinie", bereit, test });
})();
