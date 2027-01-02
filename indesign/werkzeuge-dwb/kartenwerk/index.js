// Kartenwerk dwb: aus der Bestellliste zu druckfertigen Visitenkarten. Bedienfeld-Teil.
"use strict";
(function () {
    const d = window.dwb, logik = window.kartenLogik;
    const MODI = ["voll", "gemischt"];
    const VORGABE = { ordner: "", vorgabe: "a3_3x7", bogenB: "297", bogenH: "420", spalten: "3", zeilen: "7",
                      abstand: "0", anschnitt: "", modus: "voll", kopien: "1" };
    const FELDER_TEXT = ["bogenB", "bogenH", "spalten", "zeilen", "abstand", "anschnitt", "kopien"];
    let e = Object.assign({}, VORGABE), listenPfad = "", blaetter = null, blattNr, tab = null;

    const warte = () => new Promise((weiter) => setTimeout(weiter, 30));
    const kurz = (pfad) => pfad.split("/").pop();

    function optionen(id, texte, gewaehlt) {
        const s = d.$(id);
        s.textContent = "";
        for (const t of texte) s.appendChild(d.el("option", "", t));
        s.selectedIndex = gewaehlt;
    }

    // ------------------------------------------------------------ Liste
    async function lesen(pfad) {
        const roh = await d.kern("kwLesen", { pfad, helfer: (await d.pluginPfad()) + "/lesen.py" });
        const antwort = JSON.parse(String(roh).trim());
        if (antwort.fehler) throw new Error(antwort.fehler);
        return antwort.blaetter;
    }

    function listeZeigen() {
        d.$("listeName").textContent = listenPfad ? kurz(listenPfad) : "noch keine gewählt";
        d.$("listeName").setAttribute("title", listenPfad);
        d.$("blattZeile").classList.toggle("verborgen", !blaetter || blaetter.length < 2);
        if (!tab) {
            optionen("platzWahl", ["erst Liste wählen"], 0);
            d.liste("zuordnung", [], "Noch keine Liste geladen.");
            return;
        }
        optionen("blattWahl", blaetter.map((b) => b.name), tab.blatt);
        optionen("platzWahl", tab.spalten.filter((s) => s), 0);
        const n = tab.personen.length;
        d.$("listeInfo").textContent = n + (n === 1 ? " Person" : " Personen") + ", Überschriften in Zeile " + (tab.kopf + 1) +
            (tab.uebersprungen.length ? ". Ohne Namen übersprungen: Zeile " + tab.uebersprungen.join(", ") : "") + ".";
        const da = logik.FELDER.filter(([k]) => tab.zuordnung[k] !== undefined);
        const fehlt = logik.FELDER.filter(([k]) => tab.zuordnung[k] === undefined).map((f) => f[1]);
        const zeilen = da.map(([k, titel]) => ({ stufe: "gut", titel, rechts: tab.spalten[tab.zuordnung[k]] }));
        if (fehlt.length) zeilen.push({ stufe: "info", titel: "Nicht in der Liste", detail: fehlt.join(", ") });
        d.liste("zuordnung", zeilen, "Keine bekannte Überschrift gefunden.");
    }

    async function listeLaden(pfad, nr) {
        const neu = await lesen(pfad);
        const t = logik.tabelle(neu, nr);
        listenPfad = pfad;
        blaetter = neu;
        blattNr = nr;
        tab = t;
        listeZeigen();
        d.status(t.personen.length ? "Liste gelesen: " + t.personen.length + " Personen." : "In diesem Blatt steht niemand.",
                 t.personen.length ? "erfolg" : "warn");
    }

    // ------------------------------------------------------------ Einstellungen
    function formular() {
        for (const id of FELDER_TEXT) d.$(id).value = e[id];
        const schluessel = Object.keys(logik.VORGABEN);
        optionen("vorgabe", schluessel.map((k) => logik.VORGABEN[k].titel), Math.max(0, schluessel.indexOf(e.vorgabe)));
        optionen("modus", ["je Person ein Bogen", "gemischt, Stapelschnitt"], Math.max(0, MODI.indexOf(e.modus)));
        d.$("ordnerName").textContent = e.ordner ? kurz(e.ordner) : "kein Ordner gewählt";
        d.$("ordnerName").setAttribute("title", e.ordner);
        sichtbarkeit();
    }

    function sichtbarkeit() {
        d.$("freiFelder").classList.toggle("verborgen", e.vorgabe !== "frei");
        d.$("kopienZeile").classList.toggle("verborgen", e.modus !== "gemischt");
        d.rollen();
    }

    function merken() {
        for (const id of FELDER_TEXT) e[id] = d.$(id).value;
        e.vorgabe = Object.keys(logik.VORGABEN)[d.$("vorgabe").selectedIndex] || e.vorgabe;
        e.modus = MODI[d.$("modus").selectedIndex] || e.modus;
        d.sichern(e);
        sichtbarkeit();
    }

    // ------------------------------------------------------------ Nutzenbogen
    // info: Maße der Karte in Punkt (aus Vorlage oder Sammeldokument).
    function plan(info, anzahl, rueck) {
        const v = logik.VORGABEN[e.vorgabe], frei = e.vorgabe === "frei", mm = logik.PT;
        const anschnitt = String(e.anschnitt).trim() === "" ? info.anschnitt : logik.zahl(e.anschnitt, NaN) * mm;
        const abstand = logik.zahl(e.abstand, 0) * mm;
        if (!isFinite(anschnitt)) throw new Error("Anschnitt: bitte eine Zahl in mm oder leer lassen.");
        const b = frei ? logik.zahl(e.bogenB, 0) : v.b, h = frei ? logik.zahl(e.bogenH, 0) : v.h;
        if (!(b > 0 && h > 0)) throw new Error("Bitte Bogenbreite und -höhe in mm eintragen.");
        return { anschnitt, plan: logik.nutzen({
            personen: anzahl, rueck, breite: info.breite, hoehe: info.hoehe, bogenB: b * mm, bogenH: h * mm,
            spalten: frei ? logik.zahl(e.spalten, 0) : v.spalten, zeilen: frei ? logik.zahl(e.zeilen, 0) : v.zeilen,
            abstand, anschnitt, modus: e.modus, kopien: logik.zahl(e.kopien, 1), drehbar: !frei }) };
    }

    async function nutzenBauen(dok, info, ohne, ordner) {
        const gut = info.personen.filter((p) => !p.uebersatz && ohne.indexOf(p.nr) < 0);
        if (!gut.length) return { text: "Kein Nutzenbogen: Keine Karte ist ohne Fehler.", fehlt: info.personen.length };
        const je = gut[0].seiten.length;
        if (je > 2 || gut.some((p) => p.seiten.length !== je)) throw new Error("Jede Person braucht eine oder zwei Seiten. Bitte das Sammeldokument prüfen.");
        const p = plan(info, gut.length, je === 2);
        const titel = e.vorgabe === "frei" ? p.plan.seiten[0].length + " Nutzen" : logik.VORGABEN[e.vorgabe].titel.replace(/×/g, "x").replace(/ · /g, " ");
        const datei = await d.kern("kwBogen", { dok, ordner, name: "Nutzenbogen " + titel, plan: p.plan, anschnitt: p.anschnitt,
                                                seiten: [].concat(...gut.map((x) => x.seiten)) });
        return { datei, fehlt: info.personen.length - gut.length,
                 text: p.plan.boegen + (p.plan.boegen === 1 ? " Bogen" : " Bögen") + ", " + gut.length + " Personen" +
                       (je === 2 ? ", Rückseiten gespiegelt" : "") + (p.plan.warnungen.length ? ". " + p.plan.warnungen.join(" ") : "") };
    }

    // ------------------------------------------------------------ Erzeugen
    const zeigeSeite = (dok, seite) => () => d.tu("zeige …", async () => { await d.kern("kwZeige", { dok, seite }); d.status("Seite " + seite + " im Sammeldokument."); });
    const zeigen = (zeilen) => d.liste("ergebnis", zeilen, "Noch nichts erzeugt.");

    // ziel.ordner: Ausgabeordner. Gibt die Ergebniszeilen zurück (auch für den Selbsttest).
    async function erzeugen(ziel) {
        const v = await d.kern("kwVorlage", {});
        const probleme = v.probleme.map((p) => ({ stufe: p.stufe, titel: "Vorlage", detail: p.text }));
        if (v.probleme.some((p) => p.stufe === "ernst")) {
            zeigen(probleme);
            throw new Error("Die Vorlage ist noch nicht bereit – siehe Liste.");
        }
        const auftrag = logik.auftraege(tab, v.texte);
        if (auftrag.unbekannt.length)
            throw new Error("Für <<" + auftrag.unbekannt.join(">>, <<") + ">> gibt es keine Spalte. Platzhalter oder Überschrift anpassen.");
        if (!auftrag.personen.length) throw new Error("In der Liste steht niemand mit Namen.");
        plan(v, auftrag.personen.length, v.seiten === 2);   // passt der Bogen? Lieber vorher merken.

        d.status("Setze " + auftrag.personen.length + " Karten …");
        await warte();
        const datum = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const r = await d.kern("kwSetzen", { ordner: ziel.ordner, name: "Visitenkarten " + datum, personen: auftrag.personen });
        const ernst = r.berichte.map((b, i) => (b.some((m) => m.ernst) ? i : -1)).filter((i) => i >= 0);
        d.status("Freigabe-PDFs …");
        await warte();
        const namen = await d.kern("kwFreigabe", { dok: r.dok, ordner: ziel.ordner, ernst });
        const info = await d.kern("kwSeiten", { dok: r.dok });

        const personen = info.personen.map((p) => {
            const b = r.berichte[p.nr] || [];
            const hinweise = auftrag.hinweise.filter((h) => h.datei === p.datei).map((h) => h.text);
            const schlimm = ernst.indexOf(p.nr) >= 0 || p.uebersatz;
            return {
                stufe: schlimm ? "ernst" : b.length || hinweise.length ? "warn" : "gut",
                titel: p.datei.replace(/_/g, ", "),
                detail: b.map((m) => (m.hinten ? "Rückseite: " : "") + m.art + " („" + m.zeile + "“)").concat(hinweise).join("; "),
                rechts: "S. " + p.seiten[0], klick: zeigeSeite(r.dok, p.seiten[0])
            };
        });
        let bogen;
        d.status("Nutzenbogen …");
        await warte();
        try { bogen = await nutzenBauen(r.dok, info, ernst, ziel.ordner); }
        catch (f) { bogen = { text: f.message, fehler: true }; }
        const woher = auftrag.zuordnung.length
            ? [{ stufe: "info", titel: "Zuordnung – bitte am ersten PDF prüfen", detail: auftrag.zuordnung.join(" · ") }] : [];
        const kopf = probleme.concat(woher, [{
            stufe: bogen.fehler || bogen.fehlt ? "ernst" : "gut", titel: "Nutzenbogen",
            detail: bogen.text + (bogen.fehlt ? ". Nicht drauf: " + bogen.fehlt + " (rot). Im Sammeldokument korrigieren, dann „Nur Nutzenbogen“." : "")
        }]);
        const ergebnis = { zeilen: kopf.concat(personen), ernst: ernst.length, personen: personen.length, dok: r.dok,
                           datei: r.datei, freigaben: namen, bogen };
        zeigen(ergebnis.zeilen);
        return ergebnis;
    }

    async function nurNutzen() {
        const info = await d.kern("kwSeiten", {});
        const ordner = info.ordner || e.ordner;
        if (!ordner) throw new Error("Erst den Ausgabeordner wählen.");
        const bogen = await nutzenBauen(0, info, [], ordner);
        // Wer beim Erzeugen rot war, kann inzwischen korrigiert sein: mit drauf, aber beim Namen genannt.
        const rot = info.personen.filter((p) => p.rot && !p.uebersatz).map((p) => p.datei.replace(/_/g, ", "));
        zeigen([{ stufe: bogen.fehlt ? "ernst" : "gut", titel: "Nutzenbogen aus " + info.name,
                  detail: bogen.text + (bogen.fehlt ? ". Ausgelassen wegen Übersatz: " + bogen.fehlt : "") }]
            .concat(rot.map((n) => ({ stufe: "warn", titel: n, detail: "War beim Erzeugen rot und ist jetzt auf dem Bogen – bitte prüfen." }))));
        d.status((bogen.datei ? "Nutzenbogen: " + kurz(bogen.datei) : bogen.text) + (rot.length ? " – " + rot.length + " vorher rot, bitte prüfen" : ""),
                 bogen.fehlt || rot.length ? "warn" : "erfolg");
    }

    async function bereit() {
        e = await d.einstellungen(VORGABE);
        formular();
        listeZeigen();
        zeigen([]);
        for (const id of FELDER_TEXT) d.$(id).addEventListener("input", merken);
        for (const id of ["vorgabe", "modus"]) d.$(id).addEventListener("change", merken);

        d.klick("listeWaehlen", () => d.tu("lese Liste …", async () => {
            const p = await d.dateiWaehlen(["csv", "txt", "tsv", "xlsx", "xlsm"]);
            if (p) await listeLaden(p); else d.status("bereit");
        }));
        d.$("blattWahl").addEventListener("change", () => d.tu("lese Blatt …", async () => {
            const nr = d.$("blattWahl").selectedIndex;
            if (tab && nr >= 0 && nr !== tab.blatt) await listeLaden(listenPfad, nr); else d.status("bereit");
        }));
        d.klick("einfuegen", () => d.tu("füge ein …", async () => {
            if (!tab) throw new Error("Erst eine Liste wählen.");
            const name = tab.spalten.filter((s) => s)[d.$("platzWahl").selectedIndex];
            await d.kern("kwPlatzhalter", { name });
            d.status("<<" + name + ">> eingefügt.", "erfolg");
        }));
        d.klick("qrMarke", () => d.tu("markiere …", async () => {
            await d.kern("kwQRMarke", {});
            d.status("Der Rahmen heißt jetzt „QR“.", "erfolg");
        }));
        d.klick("ordnerWaehlen", () => d.tu("wähle …", async () => {
            const p = await d.ordnerWaehlen();
            if (p) { e.ordner = p; d.sichern(e); formular(); }
            d.status("bereit");
        }));
        d.klick("erzeugen", () => d.tu("prüfe Vorlage und Liste …", async () => {
            if (!tab) throw new Error("Erst im Reiter „Liste“ eine Bestellliste wählen.");
            if (!e.ordner) throw new Error("Erst den Ausgabeordner wählen.");
            await listeLaden(listenPfad, blattNr);          // Änderungen an der Liste gleich mitnehmen
            d.status("prüfe Vorlage …");
            const x = await erzeugen({ ordner: e.ordner });
            const warn = x.ernst || x.bogen.fehler || x.bogen.fehlt;
            d.status(x.personen + " Karten, " + x.freigaben.length + " Freigabe-PDFs" +
                     (x.ernst ? ", " + x.ernst + (x.ernst === 1 ? " passt" : " passen") + " nicht (rot)" : "") + (x.bogen.fehler ? ", ohne Nutzenbogen" : "") + ".",
                     warn ? "fehler" : "erfolg");
        }));
        d.klick("nurNutzen", () => d.tu("schieße aus …", nurNutzen));
    }

    // ------------------------------------------------------------ Selbsttest
    // Eigene Vorlage (ungesichert) und Liste mit erfundenen Daten; alles im Datenordner, danach wieder weg.
    async function test(merke) {
        const ordner = (await require("uxp").storage.localFileSystem.getDataFolder()).nativePath;
        const { app, ScriptLanguage } = require("indesign");
        const es = (text) => app.doScript(text, ScriptLanguage.JAVASCRIPT);
        const vorher = { e: Object.assign({}, e), tab, blaetter, blattNr, listenPfad };
        const csv = await d.datenSchreiben("selbsttest-liste.csv",
            "Vorname;Name;Funktion;Telefon;Mobil\r\nErika;Muster;Vertrieb;+49 681 000-1;\r\n" +
            "Maximiliane;Brandenburger-Wolfenstein;Technik;+49 681 000-2;0170 0000000\r\n");
        const aus = ordner + "/selbsttest";
        es('new Folder(' + JSON.stringify(aus) + ').create();');
        const vorlage = Number(es(
            '(function () { var s = app.scriptPreferences, m = s.measurementUnit; s.measurementUnit = MeasurementUnits.POINTS;' +
            'var d = app.documents.add(), p = d.documentPreferences; p.facingPages = false; p.pageWidth = 241; p.pageHeight = 156;' +
            'var t = d.pages[0].textFrames.add(); t.geometricBounds = [20, 20, 36, 220]; t.contents = "<<Vorname>> <<Name>>"; t.parentStory.pointSize = "10pt";' +
            'var u = d.pages[0].textFrames.add(); u.geometricBounds = [60, 20, 110, 220]; u.contents = "<<Funktion>>\\rTel. <<Telefon>>\\nMobil <<Mobil>>"; u.parentStory.pointSize = "8pt";' +
            'var q = d.pages[0].rectangles.add(); q.geometricBounds = [60, 160, 130, 230]; q.name = "QR";' +
            's.measurementUnit = m; return d.id; })();'));
        try {
            await listeLaden(csv);
            if (tab.personen.length !== 2) throw new Error("Liste: 2 Personen erwartet, " + tab.personen.length + " gelesen.");
            merke("Liste gelesen, Zuordnung: " + Object.keys(tab.zuordnung).join(", "));
            Object.assign(e, VORGABE, { vorgabe: "a4_2x5" });
            const ergebnis = await erzeugen({ ordner: aus });
            merke(ergebnis.zeilen.map((z) => "\n  [" + z.stufe + "] " + z.titel + " · " + (z.detail || "")).join(""));
            if (ergebnis.personen !== 2 || ergebnis.freigaben.length !== 2) throw new Error("2 Karten und 2 Freigabe-PDFs erwartet.");
            if (ergebnis.ernst || !ergebnis.bogen.datei) throw new Error("Nutzenbogen fehlt: " + ergebnis.bogen.text);
            const texte = es('(function () { var d = app.documents.itemByID(' + Number(ergebnis.dok) + '), a = [], i; ' +
                             'for (i = 0; i < d.stories.length; i++) a.push(d.stories[i].contents); return a.join("#"); })();');
            if (String(texte).indexOf("<<") >= 0) throw new Error("Platzhalter sind stehen geblieben.");
            if (String(texte).split("Mobil ").length !== 2) throw new Error("Die leere Mobil-Zeile wurde nicht genau einmal entfernt.");
            merke("Karten, PDFs und Nutzenbogen erzeugt");
        } finally {
            es('(function () { var i, d, a, f = new Folder(' + JSON.stringify(aus) + '); ' +
               'for (i = app.documents.length - 1; i >= 0; i--) { d = app.documents[i]; if (d.id === ' + vorlage + ' || (d.saved && d.fullName.fsName.indexOf("de.dwb.kartenwerk") >= 0)) d.close(SaveOptions.NO); } ' +
               'a = f.getFiles(); for (i = 0; i < a.length; i++) a[i].remove(); f.remove(); new File(' + JSON.stringify(csv) + ').remove(); })();');
            ({ tab, blaetter, blattNr, listenPfad } = vorher);
            e = vorher.e;
            listeZeigen();
            zeigen([]);
        }
    }

    d.start({ panel: "dwbKartenwerk", bereit, test });
})();
