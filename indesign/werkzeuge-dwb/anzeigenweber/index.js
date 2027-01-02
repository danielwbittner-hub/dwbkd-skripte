// Anzeigenweber dwb: Bedienfeld-Teil.
"use strict";
(function () {
    const d = window.dwb, logik = window.anzeigenLogik;
    const FORMEN = ["auto", "band", "winkel"], LAGEN = ["egal", "unten", "aussen"];
    const VORGABE = { bereich: "", anteil: "60", abstand: "", form: "auto", start: "1" };
    let gewaehlt = [], letzte = "";

    const mm = (n) => String(Math.round(n * 10) / 10).replace(".", ",");
    const mehrzahl = (n) => n + (n === 1 ? " Anzeige" : " Anzeigen");
    const zeige = (id) => d.tu("zeige …", async () => { await d.kern("dwbZeige", { id }); d.status("Ausgewählt."); });

    function formular(liste) {
        const a = liste[0];
        gewaehlt = liste.map((x) => x.id);
        d.$("wer").textContent = !a ? "keine Anzeige gewählt"
            : liste.length === 1 ? a.name + " · " + mm(a.b) + " × " + mm(a.h) + " mm"
                : mehrzahl(liste.length) + ": ausgefüllte Felder gelten für alle";
        const einzeln = liste.length === 1;
        d.$("name").value = einzeln ? a.name : "";
        d.$("name").disabled = !einzeln;
        d.$("kennwort").value = einzeln ? a.kennwort : "";
        d.$("verbot").value = einzeln ? a.verbot : "";
        d.$("lage").selectedIndex = einzeln ? Math.max(0, LAGEN.indexOf(a.lage)) : 0;
        d.$("fest").checked = einzeln && a.fest;
    }

    async function alleZeigen() {
        const stand = await d.kern("anzStand");
        const rang = (a) => (a.nr < 0 ? 1e9 : a.nr);
        const sortiert = stand.anzeigen.slice().sort((a, b) => rang(a) - rang(b) || a.name.localeCompare(b.name, "de"));
        d.liste("liste", sortiert.map((a) => ({
            stufe: a.problem ? "warn" : a.nr < 0 ? "info" : "gut",
            titel: a.name,
            detail: [mm(a.b) + " × " + mm(a.h) + " mm", a.kennwort, a.verbot && "nicht neben " + a.verbot,
                a.lage === "unten" ? "unten" : a.lage === "aussen" ? "außen" : "", a.fest && "Festplatz", a.problem].filter(Boolean).join(" · "),
            rechts: a.nr < 0 ? "Ablage" : "S. " + a.seite,
            klick: () => { formular([a]); zeige(a.id); }
        })), "Noch keine Anzeige gemerkt.");
        const ablage = stand.anzeigen.filter((a) => a.nr < 0).length;
        d.status(mehrzahl(stand.anzeigen.length) + ", davon " + ablage + " auf der Montagefläche.");
    }

    async function merken() {
        const r = await d.kern("anzMerken");
        await alleZeigen();
        d.status(r.neu + " neu gemerkt" + (r.schon ? ", " + r.schon + " waren es schon" : "") +
            (r.gesperrt ? ", " + r.gesperrt + " gesperrt (bitte entsperren)" : "") + ".", r.gesperrt ? "warn" : "erfolg");
    }

    async function loesen() {
        const n = await d.kern("anzLoesen", {});
        formular([]);
        await alleZeigen();
        d.status(mehrzahl(n) + " gelöst.", "erfolg");
    }

    async function ausAuswahl() {
        const ids = await d.kern("anzAuswahl");
        if (!ids.length) throw new Error("In der Auswahl ist keine gemerkte Anzeige.");
        const stand = await d.kern("anzStand");
        formular(stand.anzeigen.filter((a) => ids.indexOf(a.id) >= 0));
        d.status("Geladen.");
    }

    async function uebernehmen() {
        if (!gewaehlt.length) throw new Error("Erst eine Anzeige in der Liste anklicken oder „Aus Auswahl laden“.");
        const einzeln = gewaehlt.length === 1;
        const lage = LAGEN[d.$("lage").selectedIndex] || "egal";
        const arg = { ids: gewaehlt };
        const kennwort = d.$("kennwort").value, verbot = d.$("verbot").value, fest = d.$("fest").checked;
        if (einzeln) {
            Object.assign(arg, { kennwort, verbot, lage, fest });
            if (d.$("name").value.trim()) arg.name = d.$("name").value;
        } else {
            if (kennwort.trim()) arg.kennwort = kennwort;
            if (verbot.trim()) arg.verbot = verbot;
            if (lage !== "egal") arg.lage = lage;
            if (fest) arg.fest = true;
        }
        const n = await d.kern("anzSetzen", arg);
        await alleZeigen();
        d.status(mehrzahl(n) + " eingestellt.", "erfolg");
    }

    async function pinnen(an) {
        const ids = await d.kern("anzAuswahl");
        if (!ids.length) throw new Error("In der Auswahl ist keine gemerkte Anzeige.");
        await d.kern("anzSetzen", { ids, fest: an });
        d.status(mehrzahl(ids.length) + (an ? " festgepinnt." : ": Pin gelöst."), "erfolg");
    }

    const werte = () => ({
        bereich: d.$("bereich").value, anteil: d.$("anteil").value, abstand: d.$("abstand").value,
        form: FORMEN[d.$("form").selectedIndex] || "auto", start: d.$("start").value
    });
    const sichern = () => d.sichern(werte());

    async function verteilen(richtung) {
        const stand = await d.kern("anzStand");
        if (!stand.anzeigen.length) throw new Error("Noch keine Anzeigen gemerkt (Reiter „Anzeigen“).");
        const e = logik.vorbereiten(stand, werte());
        if (richtung < 0 && e.start <= 1) { d.status("Das ist schon Variante 1."); return; }
        const erg = richtung ? logik.variante(e, e.start + richtung, richtung, letzte) : logik.verteile(e);
        const tat = await d.kern("anzVerteilen", {
            plan: erg.platz.map((p) => ({ id: p.id, nr: p.nr, x: p.x, y: p.y })),
            rest: erg.rest.map((r) => r.id),
            bereich: e.seiten.filter((s) => s.im).map((s) => s.nr)
        });
        letzte = logik.signatur(erg);
        d.$("start").value = String(erg.start);
        await sichern();
        const funde = await ueberlappungenLaden(e.seiten.filter((s) => s.im).map((s) => s.nr));

        const name = (id) => (stand.anzeigen.find((a) => a.id === id) || {}).name || "Anzeige";
        d.liste("ergebnis", erg.rest.map((r) => ({ stufe: "ernst", titel: "Rest: " + name(r.id), detail: r.grund, klick: () => zeige(r.id) }))
            .concat(erg.wunschFehlt.map((id) => ({ stufe: "warn", titel: name(id), detail: "Wunschlage nicht erfüllt", klick: () => zeige(id) })))
            .concat(stand.anzeigen.filter((a) => a.problem).map((a) =>
                ({ stufe: "warn", titel: a.name, detail: "bleibt liegen: " + a.problem, klick: () => zeige(a.id) })))
            .concat(erg.seiten.map((s) => ({ stufe: "info", titel: "Seite " + s.name, detail: mehrzahl(s.n), rechts: Math.round(s.anteil * 100) + " %" }))),
        "Nichts zu verteilen.");
        d.status("Variante " + erg.start + ": " + mehrzahl(erg.platz.length) + " verteilt" +
            (erg.rest.length ? ", " + erg.rest.length + " Rest" : "") +
            (funde ? ", " + ueberlappt(funde) + " (Reiter „Prüfen“)" : "") +
            (tat.geblieben.length ? ". Bitte von Hand wegräumen: " + tat.geblieben.join(", ") : "."),
        erg.rest.length || funde || tat.geblieben.length ? "warn" : "erfolg");
    }

    const ueberlappt = (n) => n + (n === 1 ? " Überlappung" : " Überlappungen");

    // Füllt die Liste auf „Prüfen“ und gibt die Zahl der Funde zurück. Umflossener Text zählt nicht.
    async function ueberlappungenLaden(bereich) {
        const g = await d.kern("anzGelaende", { bereich });
        const funde = logik.ueberlappungen(g.anzeigen, g.andere);
        const umflossen = (f) => f.a.umfluss && f.b.text;
        d.liste("funde", funde.map((f) => ({
            stufe: f.anzeige ? "ernst" : umflossen(f) ? "info" : "warn", titel: f.a.name,
            detail: (f.anzeige ? "überlappt Anzeige " : umflossen(f) ? "Text umfließt: " : "überlappt ") + f.b.name,
            rechts: f.a.seite ? "S. " + f.a.seite : "", klick: () => zeige(f.a.id)
        })), "Keine Überlappungen.");
        return funde.filter((f) => !umflossen(f)).length;
    }

    async function ueberlappung() {
        const stand = await d.kern("anzStand");
        const n = await ueberlappungenLaden(Array.from(logik.seitenBereich(d.$("bereich").value, stand.seiten.map((s) => s.name))));
        d.status(n ? ueberlappt(n) : "Keine Überlappungen.", n ? "warn" : "erfolg");
    }

    async function belegliste() {
        const stand = await d.kern("anzStand");
        if (!stand.anzeigen.length) throw new Error("Noch keine Anzeigen gemerkt.");
        const ordner = await d.ordnerWaehlen();
        if (!ordner) { d.status("Abgebrochen."); return; }
        const pfad = ordner + "/Belegliste " + stand.name.replace(/\.indd$/i, "") + ".csv";
        await d.kern("anzListeSchreiben", { pfad, text: logik.belegliste(stand) });
        d.status("Belegliste liegt in " + pfad, "erfolg");
    }

    async function bereit() {
        const w = await d.einstellungen(VORGABE);
        for (const id of ["bereich", "anteil", "abstand", "start"]) {
            d.$(id).value = w[id];
            d.$(id).addEventListener("input", sichern);
            d.$(id).addEventListener("change", sichern);
        }
        d.$("form").selectedIndex = Math.max(0, FORMEN.indexOf(w.form));
        d.$("form").addEventListener("change", sichern);
        d.klick("merken", () => d.tu("merke …", merken));
        d.klick("loesen", () => d.tu("löse …", loesen));
        d.klick("alle", () => d.tu("suche …", alleZeigen));
        d.klick("ausAuswahl", () => d.tu("lade …", ausAuswahl));
        d.klick("uebernehmen", () => d.tu("übernehme …", uebernehmen));
        d.klick("verteilen", () => d.tu("rechne und verteile …", () => verteilen(0)));
        d.klick("mischen", () => d.tu("mische …", () => verteilen(1)));
        d.klick("zurueck", () => d.tu("blättere zurück …", () => verteilen(-1)));
        d.klick("pinnen", () => d.tu("pinne …", () => pinnen(true)));
        d.klick("entpinnen", () => d.tu("löse …", () => pinnen(false)));
        d.klick("ueberlappung", () => d.tu("prüfe …", ueberlappung));
        d.klick("belegliste", () => d.tu("schreibe Liste …", belegliste));
        d.liste("liste", [], "„Alle zeigen“ listet die gemerkten Anzeigen.");
        d.liste("ergebnis", [], "Noch nicht verteilt.");
        d.liste("funde", [], "Noch nicht geprüft.");
        formular([]);
    }

    // Testdokument mit acht Anzeigen auf der Montagefläche: merken, verteilen, nachmessen.
    async function test(merke) {
        const { app, ScriptLanguage } = require("indesign");
        const skript = (t) => app.doScript(t, ScriptLanguage.JAVASCRIPT);
        const id = Number(skript(
            '(function () { var sp = app.scriptPreferences, alt = sp.measurementUnit; sp.measurementUnit = MeasurementUnits.POINTS;' +
            'var d = app.documents.add(), dp = d.documentPreferences; dp.facingPages = true; dp.pageWidth = 595; dp.pageHeight = 842; dp.pagesPerDocument = 4;' +
            'var s = d.spreads[0], b = s.pages[0].bounds, teile = [], i, m = [[180,130],[180,180],[250,120],[120,250],[200,100],[160,90],[300,150],[100,100]];' +
            'for (i = 0; i < d.pages.length; i++) { var mp = d.pages[i].marginPreferences; mp.top = mp.bottom = mp.left = mp.right = 36; mp.columnCount = 3; mp.columnGutter = 12; }' +
            'for (i = 0; i < m.length; i++) { var x = b[1] - 500, y = b[0] + i * 40;' +
            ' var r = s.rectangles.add({ geometricBounds: [y, x, y + m[i][1], x + m[i][0]] }); r.strokeWeight = 1; teile.push(r); }' +
            'app.select(teile); sp.measurementUnit = alt; return d.id; })();'));
        try {
            const gemerkt = await d.kern("anzMerken");
            if (gemerkt.neu !== 8) throw new Error("Erwartet 8 gemerkte Anzeigen, sind " + gemerkt.neu);
            const vorher = await d.kern("anzStand");
            const e = logik.vorbereiten(vorher, VORGABE);
            const erg = logik.verteile(e);
            if (erg.rest.length) throw new Error("Rest: " + erg.rest.map((r) => r.grund).join(", "));
            await d.kern("anzVerteilen", { plan: erg.platz, rest: [], bereich: [0, 1, 2, 3] });
            const nachher = await d.kern("anzStand");
            for (const a of nachher.anzeigen) {
                const v = vorher.anzeigen.find((x) => x.id === a.id), s = nachher.seiten[a.nr];
                if (!s) throw new Error(a.name + " liegt nicht auf einer Seite");
                if (Math.abs(a.b - v.b) > 0.01 || Math.abs(a.h - v.h) > 0.01) throw new Error(a.name + ": Maß verändert");
                if (a.x < s.satz.x - 0.05 || a.y < s.satz.y - 0.05 || a.x + a.b > s.satz.x + s.satz.b + 0.05 || a.y + a.h > s.satz.y + s.satz.h + 0.05)
                    throw new Error(a.name + " ragt über den Satzspiegel");
            }
            const g = await d.kern("anzGelaende", { bereich: [0, 1, 2, 3] });
            const funde = logik.ueberlappungen(g.anzeigen, g.andere);
            if (funde.length) throw new Error(funde.length + " Überlappungen");
            merke("8 Anzeigen verteilt, Maße unverändert, keine Überlappung");
        } finally {
            skript("app.documents.itemByID(" + id + ").close(SaveOptions.NO);");
        }
    }

    d.start({ panel: "dwbAnzeigenweber", bereit, test });
})();
