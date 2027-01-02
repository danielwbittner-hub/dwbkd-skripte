// Gegenlese dwb: Fassung gegen Fassung. Bedienfeld-Teil.
"use strict";
(function () {
    const d = window.dwb, logik = window.gegenLogik;
    let altPfad = "", funde = [], altName = "", neuName = "";

    function altSetzen(pfad) {
        altPfad = pfad;
        d.$("altName").textContent = pfad ? pfad.split("/").pop() : "noch keiner gewählt";
        d.$("altName").setAttribute("title", pfad);
    }

    const zeige = (id) => () => d.tu("zeige …", async () => { await d.kern("dwbZeige", { id }); d.status("Ausgewählt."); });

    function zeigen() {
        d.liste("liste", funde.map((f) => ({
            stufe: f.stufe, titel: f.titel, detail: f.detail, rechts: f.seite ? "S. " + f.seite : "",
            klick: f.id ? zeige(f.id) : null
        })), "Noch nicht verglichen. Alten Stand wählen, dann „Vergleichen“.");
    }

    async function vergleichen() {
        if (!altPfad) { d.status("Erst den alten Stand wählen.", "fehler"); return; }
        const neu = await d.kern("gegenStand", {});
        const alt = await d.kern("gegenStand", { pfad: altPfad });
        funde = logik.vergleiche(alt, neu);
        altName = alt.name;
        neuName = neu.name;
        zeigen();
        const ernst = funde.filter((f) => f.stufe === "ernst").length;
        if (!funde.length) d.status("Keine Unterschiede.", "erfolg");
        else d.status(funde.length + (funde.length === 1 ? " Änderung" : " Änderungen") + (ernst ? ", " + ernst + " am Siegel" : ""), ernst ? "fehler" : "");
    }

    async function protokoll() {
        if (!neuName) { d.status("Erst vergleichen.", "fehler"); return; }
        const ordner = await d.ordnerWaehlen();
        if (!ordner) { d.status("Abgebrochen."); return; }
        const pfad = ordner + "/Änderungen " + neuName.replace(/\.indd$/i, "") + " " + new Date().toISOString().slice(0, 10) + ".pdf";
        await d.kern("gegenProtokoll", { pfad, titel: "Änderungen: " + neuName + " gegenüber " + altName, zeilen: funde });
        d.status("Protokoll liegt in " + pfad, "erfolg");
    }

    async function siegel(an) {
        const n = await d.kern("gegenSiegel", { an });
        d.status(n + (an ? " Objekt(e) versiegelt." : " Siegel gelöst."), "erfolg");
    }

    async function siegelPruefen() {
        const alle = await d.kern("gegenSiegelPruefen", {});
        const bruch = alle.map((e) => ({ e, grund: logik.siegelBruch(e) })).filter((x) => x.grund);
        d.liste("liste", bruch.map(({ e, grund }) => ({
            stufe: "ernst", titel: "Siegel gebrochen" + (e.bild ? ": " + e.bild : ""), detail: grund,
            rechts: e.seite ? "S. " + e.seite : "", klick: zeige(e.id)
        })), alle.length ? "Alle " + alle.length + " Siegel sind unversehrt." : "Es gibt keine versiegelten Objekte.");
        d.status(bruch.length ? bruch.length + " Siegel gebrochen" : "Siegel in Ordnung", bruch.length ? "fehler" : "erfolg");
    }

    async function bereit() {
        d.klick("waehlen", () => d.tu("wähle …", async () => {
            const p = await d.dateiWaehlen(["indd", "idml"]);
            if (p) altSetzen(p);
            d.status("bereit");
        }));
        d.klick("letzte", () => d.tu("suche …", async () => {
            altSetzen(await d.kern("gegenLetzteVersion", {}));
            d.status("Letzte Version gewählt.");
        }));
        d.klick("vergleichen", () => d.tu("vergleiche …", vergleichen));
        d.klick("protokoll", () => d.tu("schreibe Protokoll …", protokoll));
        d.klick("versiegeln", () => d.tu("versiegle …", () => siegel(true)));
        d.klick("loesen", () => d.tu("löse …", () => siegel(false)));
        d.klick("siegelPruefen", () => d.tu("prüfe Siegel …", siegelPruefen));
        zeigen();
    }

    // Zwei Testdokumente mit bekannten Änderungen; erwartet werden genau diese.
    async function test(merke) {
        const datenordner = (await require("uxp").storage.localFileSystem.getDataFolder()).nativePath;
        const pfad = datenordner + "/selbsttest-alt.indd";
        const { app, ScriptLanguage } = require("indesign");
        const id = Number(app.doScript(
            'var me = app.scriptPreferences.measurementUnit; app.scriptPreferences.measurementUnit = MeasurementUnits.POINTS;' +
            'var d = app.documents.add(); var p = d.pages[0]; var t = p.textFrames.add();' +
            't.geometricBounds = [40, 40, 200, 300]; t.contents = "Das Fest ist am Samstag.";' +
            'var r = p.rectangles.add(); r.geometricBounds = [300, 40, 400, 240]; r.insertLabel("dwbSiegel", "200|100|0|0");' +
            'd.save(File(' + JSON.stringify(pfad) + ')); d.close();' +
            'var n = app.open(File(' + JSON.stringify(pfad) + ')); n.save(File(' + JSON.stringify(datenordner + "/selbsttest-neu.indd") + '));' +
            'n.textFrames[0].contents = "Das Fest ist am Sonntag."; var q = n.rectangles[0]; var g = q.geometricBounds;' +
            'q.geometricBounds = [g[0], g[1], g[2] - 10, g[3]]; app.scriptPreferences.measurementUnit = me; n.id;',
            ScriptLanguage.JAVASCRIPT));
        try {
            const neu = await d.kern("gegenStand", {});
            const alt = await d.kern("gegenStand", { pfad });
            const res = logik.vergleiche(alt, neu);
            res.forEach((f) => merke("  [" + f.stufe + "] " + f.titel + " · " + f.detail));
            if (res.length !== 2) throw new Error("Erwartet 2 Änderungen, gefunden " + res.length);
            if (res[0].stufe !== "ernst") throw new Error("Siegelbruch nicht als ernst gemeldet");
        } finally {
            app.doScript('app.documents.itemByID(' + id + ').close(SaveOptions.NO);', ScriptLanguage.JAVASCRIPT);
        }
    }

    d.start({ panel: "dwbGegenlese", bereit, test });
})();
