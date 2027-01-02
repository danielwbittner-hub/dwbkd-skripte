// Satzmeister dwb: Satzbild prüfen, Überschriften sinnvoll umbrechen. Bedienfeld-Teil.
"use strict";
(function () {
    const d = window.dwb, logik = window.satzLogik;
    const GRENZEN = { treppe: [2, 20], ausgang: [1, 80], locker: [25, 300], gasse: [3, 20] };
    const HOECHSTENS = 150;   // mehr Zeilen machen das Bedienfeld zäh
    let opt = Object.assign({}, logik.VORGABE);

    // ------------------------------------------------------------ Satzbild
    const zeige = (f) => () => d.tu("zeige …", async () => {
        await d.kern("satzZeige", { s: f.s, a: f.a, b: f.b, soll: f.soll });
        d.status(f.titel + (f.seite ? " · Seite " + f.seite : ""));
    });

    async function pruefen(bereich) {
        const start = Date.now();
        const daten = await d.kern("satzLesen", { bereich });
        const { funde, zeilen } = logik.pruefe(daten, opt);
        const eintraege = funde.slice(0, HOECHSTENS).map((f) => ({
            stufe: f.stufe, titel: f.titel, detail: f.detail, rechts: f.seite ? "S. " + f.seite : "", klick: zeige(f)
        }));
        if (funde.length > HOECHSTENS) eintraege.push({ stufe: "info", titel: (funde.length - HOECHSTENS) + " weitere Funde", detail: "Erst beheben, dann neu prüfen, oder nur eine Auswahl prüfen." });
        d.liste("liste", eintraege, zeilen ? "Nichts zu beanstanden." : "Kein Text auf den Seiten.");
        const dauer = ((Date.now() - start) / 1000).toFixed(1).replace(".", ",");
        const text = funde.length + (funde.length === 1 ? " Fund" : " Funde") + " in " + zeilen + " Zeilen (" + dauer + " s)";
        if (daten.fehlend) d.status(text + ". " + daten.fehlend + " Text(e) ließen sich nicht lesen: " + daten.grund, "warn");
        else d.status(text, funde.length ? "" : "erfolg");
    }

    // ------------------------------------------------------------ Sinnzeile
    function variantenZeigen(mass, ergebnis) {
        const box = d.$("varianten");
        box.textContent = "";
        const mittig = mass.ausrichtung.indexOf("CENTER") >= 0;
        ergebnis.varianten.forEach((v) => {
            const feld = d.el("div", "knopf variante" + (mittig ? " mitte" : ""));
            feld.setAttribute("role", "button");
            feld.setAttribute("tabindex", "0");
            v.zeilen.forEach((z, i) => {
                feld.appendChild(d.el("div", "vzeile", z));
                const balken = d.el("div", "balken");
                balken.style.width = v.breiten[i] + "%";
                feld.appendChild(balken);
            });
            feld.addEventListener("click", () => d.tu("setze Umbrüche …", async () => {
                await d.kern("satzUmbruch", { s: mass.s, a: mass.a, glatt: ergebnis.glatt, brueche: v.brueche, zeilen: v.zeilen.length });
                box.querySelectorAll(".variante").forEach((x) => x.classList.toggle("gesetzt", x === feld));
                d.status(v.zeilen.length + " Zeilen gesetzt.", "erfolg");
            }));
            box.appendChild(feld);
        });
        d.rollen();
    }

    async function vorschlagen() {
        d.$("varianten").textContent = "";
        const mass = await d.kern("satzSinnLesen", {});
        const ergebnis = logik.sinnVarianten(mass);
        variantenZeigen(mass, ergebnis);
        if (!ergebnis.varianten.length) { d.status(ergebnis.grund, "warn"); return; }
        const block = mass.ausrichtung.indexOf("JUSTIFIED") >= 0;
        d.status(block ? "Achtung: Im Blocksatz zieht ein harter Umbruch die Zeile auf volle Breite. Besser linksbündig oder mittig setzen." : "Die beste Variante steht oben.", block ? "warn" : "");
    }

    async function zuruecksetzen() {
        const r = await d.kern("satzZuruecksetzen", {});
        d.$("varianten").querySelectorAll(".variante").forEach((x) => x.classList.remove("gesetzt"));
        d.status(r.geaendert ? "Umbrüche entfernt." : "Hier war kein Umbruch zu entfernen.", "erfolg");
    }

    // ------------------------------------------------------------ Schwellen und Liste
    function optUebernehmen() {
        for (const name in GRENZEN) {
            const wert = parseInt(d.$(name).value, 10);
            // Unfertige oder unsinnige Eingaben: dann gilt die Vorgabe.
            opt[name] = wert >= GRENZEN[name][0] && wert <= GRENZEN[name][1] ? wert : logik.VORGABE[name];
        }
        opt.eigene = d.$("eigene").value;
        d.sichern(opt);
    }

    async function bereit() {
        opt = await d.einstellungen(logik.VORGABE);
        for (const name of Object.keys(GRENZEN).concat("eigene")) {
            d.$(name).value = String(opt[name]);
            d.$(name).addEventListener("input", optUebernehmen);
            d.$(name).addEventListener("change", optUebernehmen);
        }
        d.$("mitgeliefert").textContent = logik.TRENNLISTE.length + " Beispiele: " + logik.TRENNLISTE.join(", ");
        d.klick("pruefeAlles", () => d.tu("prüfe Dokument …", () => pruefen("dokument")));
        d.klick("pruefeAuswahl", () => d.tu("prüfe Auswahl …", () => pruefen("auswahl")));
        d.klick("vorschlagen", () => d.tu("messe Überschrift …", vorschlagen));
        d.klick("zuruecksetzen", () => d.tu("entferne Umbrüche …", zuruecksetzen));
        d.klick("listeZeigen", () => { d.$("mitgeliefert").classList.toggle("sichtbar"); d.rollen(); });
        d.liste("liste", [], "Noch nicht geprüft.");
    }

    // Eigenes Testdokument: eine sinnentstellende und eine Einheiten-Trennung, dazu eine Überschrift.
    async function test(merke) {
        const { app, ScriptLanguage } = require("indesign");
        const tun = (code) => app.doScript(code, ScriptLanguage.JAVASCRIPT);
        const id = Number(tun(
            '(function () { var me = app.scriptPreferences.measurementUnit; app.scriptPreferences.measurementUnit = MeasurementUnits.POINTS;' +
            'var d = app.documents.add(), p = d.pages[0], s = p.bounds;' +
            'function rahmen(oben, text, trennen) { var t = p.textFrames.add({ geometricBounds: [s[0] + oben, s[1] + 40, s[0] + oben + 90, s[1] + 300] });' +
            ' t.contents = text; var st = t.parentStory; st.pointSize = "10pt"; st.leading = "12pt"; st.justification = Justification.LEFT_ALIGN; st.hyphenation = trennen; return t; }' +
            'function schmal(t, ende) { var g = t.geometricBounds; for (var w = 30; w < 260; w += 0.5) { t.geometricBounds = [g[0], g[1], g[2], g[1] + w];' +
            ' var z = t.parentStory.lines.everyItem().contents; if (!t.overflows && z.length > 1 && z[0].slice(-ende.length) === ende) return; } }' +
            'schmal(rahmen(40, "Urin\\u00ADstinkt", true), "Urin\\u00AD");' +
            'schmal(rahmen(140, "Genau 25 km weit gewandert", false), "25 ");' +
            'var k = rahmen(240, "Alte B\\u00FCcher, neue R\\u00E4ume: Die Stadtbibliothek \\u00F6ffnet im Fr\\u00FChjahr", false); k.parentStory.pointSize = "18pt"; k.parentStory.leading = "20pt";' +
            'app.scriptPreferences.measurementUnit = me; app.select(k); return d.id; })();'));
        try {
            const funde = logik.pruefe(await d.kern("satzLesen", { bereich: "dokument" }), logik.VORGABE).funde;
            funde.forEach((f) => merke("  [" + f.art + "] " + f.titel + " · " + f.detail));
            for (const art of ["sinn", "paar"]) if (!funde.some((f) => f.art === art)) throw new Error("Fund „" + art + "“ fehlt");
            const mass = await d.kern("satzSinnLesen", {});
            const r = logik.sinnVarianten(mass);
            if (!r.varianten.length) throw new Error("Keine Variante: " + r.grund);
            const v = r.varianten[0];
            merke("  Sinnzeile: " + v.zeilen.join(" / "));
            const gesetzt = await d.kern("satzUmbruch", { s: mass.s, a: mass.a, glatt: r.glatt, brueche: v.brueche, zeilen: v.zeilen.length });
            if (gesetzt.zeilen !== v.zeilen.length) throw new Error("Zeilenzahl nach dem Setzen: " + gesetzt.zeilen);
            await d.kern("satzZuruecksetzen", {});
            if ((await d.kern("satzSinnLesen", {})).text !== mass.text) throw new Error("Zurücksetzen stellt den Text nicht her");
        } finally {
            tun("app.documents.itemByID(" + id + ").close(SaveOptions.NO);");
        }
    }

    d.start({ panel: "dwbSatzmeister", bereit, test });
})();
