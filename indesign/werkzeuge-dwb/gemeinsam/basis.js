// Gemeinsamer Bedienfeld-Unterbau der dwb-Werkzeuge. Stellt window.dwb bereit.
// Die „Baulehre N“-Verweise stehen in ../README.md.
"use strict";
(function () {
    const uxp = require("uxp");
    const lfs = uxp.storage.localFileSystem;
    const indesign = () => require("indesign");
    const $ = (id) => document.getElementById(id);
    let kernText = null;

    // ------------------------------------------------------------ Brücke zu InDesign
    async function kernLaden() {
        const ordner = await lfs.getPluginFolder();
        let text = "";
        for (const name of ["basis.jsxinc", "kern.jsxinc"]) {
            const datei = await ordner.getEntry(name);
            text += String(await datei.read()).replace(/^\uFEFF/, "") + "\n";
        }
        return text;
    }

    // dwb.kern("funktionsname", {…}) → Rückgabewert der ExtendScript-Funktion.
    async function kern(funktion, arg) {
        if (kernText === null) kernText = await kernLaden();
        // ExtendScript streicht unsichtbare Zeichen (bedingter Trennstrich, BOM, Nullbreite) aus Quelltext: maskieren.
        const literal = JSON.stringify(arg === undefined ? {} : arg)
            .replace(/[\u00AD\u200B-\u200F\u2028\u2029\u2060\uFEFF]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
        const { app, ScriptLanguage } = indesign();
        const roh = String(app.doScript(kernText + "\n;dwbLauf(" + funktion + ", " + literal + ");",
                                        ScriptLanguage.JAVASCRIPT) || "");
        let antwort;
        try { antwort = JSON.parse(roh); }
        catch (e) { throw new Error("Unlesbare Antwort aus InDesign: " + roh.slice(0, 200)); }
        if (!antwort.ok) throw new Error(antwort.fehler + (antwort.zeile ? " (Zeile " + antwort.zeile + ")" : ""));
        return antwort.wert;
    }

    // ------------------------------------------------------------ Status und Arbeit
    function status(text, art) {
        const feld = $("status");
        if (!feld) return;
        feld.textContent = String(text);
        feld.setAttribute("title", String(text));
        feld.className = "status" + (art ? " " + art : "");
    }

    let arbeitet = false;
    // Führt eine Aktion aus: Doppelklicks gesperrt, Fehler landen in der Statuszeile.
    async function tu(meldung, aktion) {
        if (arbeitet) return;
        arbeitet = true;
        document.body.classList.add("arbeitet");
        status(meldung || "arbeitet …");
        try {
            await new Promise((weiter) => setTimeout(weiter, 30));   // Status erst zeichnen lassen
            await aktion();
        } catch (e) {
            status((e && e.message) || String(e), "fehler");
        } finally {
            arbeitet = false;
            document.body.classList.remove("arbeitet");
        }
    }

    // ------------------------------------------------------------ Knöpfe (DIVs, Baulehre 30)
    function knopfGesperrt(element, aus) {
        if (!element) return;
        if (aus) { element.setAttribute("disabled", ""); element.setAttribute("tabindex", "-1"); }
        else { element.removeAttribute("disabled"); element.setAttribute("tabindex", "0"); }
    }
    function knopfVon(ziel) {
        for (let el = ziel; el && el !== document; el = el.parentNode)
            if (el.classList && el.classList.contains("knopf")) return el;
        return null;
    }
    function waechter() {
        const wurzel = $("wandInhalt");
        wurzel.addEventListener("click", (e) => {
            const k = knopfVon(e.target);
            if (k && (k.hasAttribute("disabled") || arbeitet)) { e.stopPropagation(); e.preventDefault(); }
        }, true);
        wurzel.addEventListener("keydown", (e) => {
            const taste = e.key || e.code;
            if (taste !== "Enter" && taste !== "NumpadEnter" && taste !== " " && taste !== "Space") return;
            const k = knopfVon(e.target);
            if (!k) return;
            e.preventDefault();
            e.stopPropagation();
            if (!k.hasAttribute("disabled") && !arbeitet) k.dispatchEvent(new Event("click"));
        }, true);
    }
    function klick(id, fn) { const el = $(id); if (el) el.addEventListener("click", fn); }

    // ------------------------------------------------------------ Liste
    function el(tag, klasse, text) {
        const e = document.createElement(tag);
        if (klasse) e.className = klasse;
        if (text !== undefined) e.textContent = text;
        return e;
    }
    // eintraege: [{ stufe: "ernst"|"warn"|"gut"|"info", titel, detail, rechts, klick, tipp }]
    function liste(ziel, eintraege, leerText) {
        const box = typeof ziel === "string" ? $(ziel) : ziel;
        box.textContent = "";
        if (!eintraege.length) {
            box.appendChild(el("div", "leerText", leerText || "Nichts zu zeigen."));
        }
        for (const e of eintraege) {
            const zeile = el("div", "zeile " + (e.stufe || "info") + (e.klick ? " klickbar" : ""));
            zeile.appendChild(el("span", "punkt", "■"));
            const mitte = el("div", "mitte");
            mitte.appendChild(el("div", "titel", e.titel));
            if (e.detail) mitte.appendChild(el("div", "detail", e.detail));
            zeile.appendChild(mitte);
            if (e.rechts) zeile.appendChild(el("span", "rechts", e.rechts));
            zeile.setAttribute("title", e.tipp || (e.titel + (e.detail ? "\n" + e.detail : "")));
            if (e.klick) zeile.addEventListener("click", e.klick);
            box.appendChild(zeile);
        }
        rollen();
    }

    // ------------------------------------------------------------ Reiter
    // Markup: <div class="reiter"><div role="button" tabindex="0" class="knopf reiterKnopf" data-reiter="a">A</div>…</div>
    //         <div class="blatt" id="blatt-a">…</div>
    function reiter(name) {
        document.querySelectorAll(".reiterKnopf").forEach((k) =>
            k.classList.toggle("aktiv", k.getAttribute("data-reiter") === name));
        document.querySelectorAll(".blatt").forEach((b) =>
            b.classList.toggle("sichtbar", b.id === "blatt-" + name));
        rollen();
    }

    // ------------------------------------------------------------ Rollen und Helligkeit
    let hoeheZuletzt = 0;
    function rollen() {
        const wand = document.querySelector(".wand"), inhalt = $("wandInhalt");
        let h = 0;
        try { h = document.documentElement.clientHeight || 0; } catch (e) {}
        if (h > 40 && h !== hoeheZuletzt) { hoeheZuletzt = h; wand.style.height = inhalt.style.height = h + "px"; }
        const oben = wand.querySelector(".rollhinweis.oben"), unten = wand.querySelector(".rollhinweis.unten");
        if (oben) oben.classList.toggle("sichtbar", inhalt.clientHeight > 0 && inhalt.scrollTop > 2);
        if (unten) unten.classList.toggle("sichtbar",
            inhalt.clientHeight > 0 && inhalt.scrollTop + inhalt.clientHeight < inhalt.scrollHeight - 2);
    }
    function helligkeit() {
        let hell = false;
        try { hell = indesign().app.generalPreferences.uiBrightnessPreference > 0.6; } catch (e) {}
        document.documentElement.classList.toggle("hell", hell);
        rollen();
    }

    // ------------------------------------------------------------ Dateien und Einstellungen
    async function datenDatei(name) {
        const ordner = await lfs.getDataFolder();
        try { return await ordner.getEntry(name); } catch (e) { return null; }
    }
    async function datenSchreiben(name, text) {
        const ordner = await lfs.getDataFolder();
        const datei = await ordner.createFile(name, { overwrite: true });
        await datei.write(text);
        return datei.nativePath;
    }
    async function einstellungen(vorgabe) {
        try {
            const datei = await datenDatei("einstellungen.json");
            if (datei) return Object.assign({}, vorgabe, JSON.parse(await datei.read()));
        } catch (e) { /* dann die Vorgabe */ }
        return Object.assign({}, vorgabe);
    }
    async function sichern(werte) {
        try { await datenSchreiben("einstellungen.json", JSON.stringify(werte, null, 2)); } catch (e) {}
    }
    async function dateiWaehlen(endungen) {
        const datei = await lfs.getFileForOpening(endungen ? { types: endungen } : {});
        return datei ? datei.nativePath : "";
    }
    async function ordnerWaehlen() {
        const ordner = await lfs.getFolder();
        return ordner ? ordner.nativePath : "";
    }
    async function pluginPfad() { return (await lfs.getPluginFolder()).nativePath; }

    // ------------------------------------------------------------ Selbsttest und Start
    // Liegt im Datenordner „selbsttest.txt“, läuft der Test beim Start von selbst.
    async function selbsttest(fn) {
        const zeilen = [];
        const merke = (t) => { zeilen.push(String(t)); status("Selbsttest: " + t); };
        try {
            merke("InDesign " + indesign().app.version);
            await fn(merke);
            merke("SELBSTTEST BESTANDEN");
        } catch (e) {
            zeilen.push("SELBSTTEST GESCHEITERT: " + ((e && e.message) || e) + (e && e.stack ? " | " + e.stack : ""));
        }
        await datenSchreiben("selbsttest-protokoll.txt", zeilen.join("\n"));
        status("Selbsttest fertig, Protokoll im Datenordner.");
    }

    // dwb.start({ panel: "dwbX", bereit: async () => {}, test: async (merke) => {} })
    function start(o) {
        let gestartet = false;
        const los = async () => {
            if (gestartet || !$("wandInhalt")) return;
            gestartet = true;
            waechter();
            const inhalt = $("wandInhalt"), wand = document.querySelector(".wand");
            inhalt.addEventListener("scroll", rollen);
            const schritt = (richtung) => { inhalt.scrollTop += richtung * Math.max(40, inhalt.clientHeight * 0.8); rollen(); };
            wand.querySelector(".rollhinweis.oben").addEventListener("click", () => schritt(-1));
            wand.querySelector(".rollhinweis.unten").addEventListener("click", () => schritt(1));
            document.querySelectorAll(".reiterKnopf").forEach((k) =>
                k.addEventListener("click", () => reiter(k.getAttribute("data-reiter"))));
            window.addEventListener("resize", rollen);
            helligkeit();
            setInterval(helligkeit, 3000);
            try { if (o.bereit) await o.bereit(); } catch (e) { status("Start: " + ((e && e.message) || e), "fehler"); }
            if (o.test) {
                setTimeout(async () => {
                    const marke = await datenDatei("selbsttest.txt");
                    if (marke) { await marke.delete(); await selbsttest(o.test); }
                }, 900);
            }
        };
        try {
            uxp.entrypoints.setup({
                panels: {
                    [o.panel]: {
                        show() { los(); rollen(); },
                        menuItems: o.test ? [{ id: "selbsttest", label: "Selbsttest" }] : [],
                        invokeMenu(id) { if (id === "selbsttest") selbsttest(o.test); }
                    }
                }
            });
        } catch (e) { status("Bedienfeld konnte sich nicht anmelden: " + e, "fehler"); }
        document.addEventListener("DOMContentLoaded", los);
        los();
    }

    window.dwb = {
        $, el, kern, status, tu, klick, knopfGesperrt, liste, reiter, rollen,
        einstellungen, sichern, datenSchreiben, datenDatei, dateiWaehlen, ordnerWaehlen, pluginPfad, start
    };
})();
