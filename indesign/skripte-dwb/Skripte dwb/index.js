// ============================================================================
// Skripte dwb — UXP-Bedienfeld für Adobe InDesign                Version 1.2
// ----------------------------------------------------------------------------
// Eigene Skript-Ablage zum Anklicken: beliebige Skriptdateien von Hand
// hinterlegen, in verschachtelten Ordnern ordnen und per Klick starten.
//
//  • GESPERRT (Standard, wird gemerkt): nur starten und Ordner auf-/zuklappen.
//    Nichts lässt sich verschieben, umbenennen oder löschen.
//  • ENTSPERRT: Skripte und Ordner anlegen, umbenennen, entfernen und per
//    Ziehen am Griff (⋮⋮) umsortieren — vor/hinter einen Eintrag oder in einen
//    Ordner hinein; Ordner lassen sich in Ordner ziehen. Die Pfeile ↑ ↓ tun
//    dasselbe in kleinen Schritten.
//
// Die Liste liegt im Datenordner des Plugins (skripte.json). Gemerkt werden nur
// PFADE: Die Skripte bleiben, wo sie sind, und laufen wie aus dem
// Skriptbedienfeld (app.doScript).
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

const DATEI = "skripte.json";
const SICHERUNG = "skripte.bak.json";
const ENDUNG_SCAN = /\.(jsx|jsxbin|idjs)$/i;       // Ordner einlesen: ohne .js (zu viel Beifang)
const ENDUNG_WAHL = ["jsx", "jsxbin", "js", "idjs"]; // einzeln hinzufügen: alles erlaubt
const MAX_EINLESEN = 200;
// Farben für Schaltflächen (frei wählbar im entsperrten Zustand)
const FARBEN = [["Rot", "#E5322D"], ["Orange", "#F28C28"], ["Gelb", "#FFD400"], ["Grün", "#2FA84F"], ["Türkis", "#14B8A6"],
                ["Blau", "#2F6FED"], ["Violett", "#7C4DFF"], ["Pink", "#EC4899"], ["Schwarz", "#1A1A1A"], ["Sand", "#E8D9B5"]];
const HEX = /^#[0-9a-f]{6}$/i;
const MAX_TIEFE = 3;

let baum = [];               // Knoten: { typ: "skript", name, pfad } | { typ: "ordner", name, offen, kinder: [] }
let gesperrt = true;
let geladen = false;
let speichernOK = true;      // aus, wenn die Datei nicht lesbar war (dann nie überschreiben)
let sicherungGemacht = false;
let ladeVorgang = null;
let statusHaltBis = 0;
let hoeheZuletzt = 0;
let takt = null;
let schreibKette = Promise.resolve();
let filterText = "";
let zeilen = [];             // sichtbare Zeilen: { el, k }
let drag = null;
let farbWahl = null;         // Knoten, dessen Farbleiste gerade offen ist
let entfernBitte = null;     // Ordner, der gerade „wirklich?“ zeigt

function indesign() { return require("indesign"); }
function dateisystem() { return require("uxp").storage.localFileSystem; }

// ------------------------------------------------------------------- Status
function statusSchreiben(text, fehler) {
    const s = document.getElementById("status");
    if (!s) return;
    s.textContent = String(text); s.setAttribute("title", String(text));
    s.classList.toggle("fehler", !!fehler);
}
function status(text)       { statusHaltBis = Date.now() + 4000; statusSchreiben(text, false); }
function statusFehler(text) { statusHaltBis = Date.now() + 9000; statusSchreiben(text, true); }

// ----------------------------------------------------------------- Baum-Helfer
function nameAusPfad(pfad) {
    const teil = String(pfad).split(/[\\/]/).pop() || String(pfad);
    return teil.replace(/\.[^.]+$/, "").replace(/_/g, " ");
}
function skript(pfad, name, farbe) { return { typ: "skript", name: name || nameAusPfad(pfad), pfad: String(pfad), farbe: HEX.test(farbe) ? farbe : "" }; }
function ordner(name, kinder, farbe) { return { typ: "ordner", name: name, offen: true, kinder: kinder || [], farbe: HEX.test(farbe) ? farbe : "" }; }
// Schriftfarbe nach Helligkeit der Schaltfläche
function tinte(hex) { const n = parseInt(hex.substr(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.58 ? "#111111" : "#ffffff"; }

function findeEltern(ziel, liste) {
    liste = liste || baum;
    for (let i = 0; i < liste.length; i++) {
        if (liste[i] === ziel) return { liste: liste, index: i };
        if (liste[i].typ === "ordner") { const r = findeEltern(ziel, liste[i].kinder); if (r) return r; }
    }
    return null;
}
function enthaelt(ordnerKnoten, kandidat) {
    if (ordnerKnoten === kandidat) return true;
    if (ordnerKnoten.typ !== "ordner") return false;
    return ordnerKnoten.kinder.some(k => enthaelt(k, kandidat));
}
function alleSkripte(liste, aus) {
    aus = aus || [];
    liste.forEach(k => { if (k.typ === "skript") aus.push(k); else alleSkripte(k.kinder, aus); });
    return aus;
}
function pfadVorhanden(pfad) { return alleSkripte(baum).some(k => k.pfad === pfad); }

// Verschiebt k relativ zu ziel: "vor", "nach" (Geschwister) oder "in" (Ende des Ordners ziel).
// ziel === null heißt: ans Ende der obersten Ebene.
function gueltigesZiel(k, ziel, pos) {
    if (ziel === null) return true;
    if (k === ziel) return false;
    if (k.typ === "ordner" && enthaelt(k, ziel)) return false;
    if (pos === "in" && ziel.typ !== "ordner") return false;
    return true;
}
function verschiebe(k, ziel, pos) {
    if (!gueltigesZiel(k, ziel, pos)) return false;
    const von = findeEltern(k); if (!von) return false;
    von.liste.splice(von.index, 1);
    if (ziel === null) baum.push(k);
    else if (pos === "in") { ziel.kinder.push(k); ziel.offen = true; }
    else { const nach = findeEltern(ziel); nach.liste.splice(nach.index + (pos === "nach" ? 1 : 0), 0, k); }
    return true;
}
function einenSchritt(k, richtung) {
    const e = findeEltern(k); if (!e) return;
    const ziel = e.index + richtung;
    if (ziel < 0 || ziel >= e.liste.length) return;
    const t = e.liste[ziel]; e.liste[ziel] = k; e.liste[e.index] = t;
    speichern(); zeichnen();
}

// ------------------------------------------------------------ Speichern/Laden
async function datenOrdner() { return await dateisystem().getDataFolder(); }

function normalisieren(roh) {
    const aus = [];
    (Array.isArray(roh) ? roh : []).forEach(x => {
        if (!x || typeof x !== "object") return;
        if (x.typ === "ordner") {
            const o = ordner(String(x.name || "Ordner"), normalisieren(x.kinder), x.farbe);
            o.offen = x.offen !== false; aus.push(o);
        } else if (typeof x.pfad === "string" && x.pfad) aus.push(skript(x.pfad, String(x.name || ""), x.farbe));
    });
    return aus;
}
// Fassung 1 kannte nur eine flache Liste mit Gruppennamen.
function ausFlacherListe(liste) {
    const wurzel = [], gruppen = {};
    liste.forEach(e => {
        if (!e || typeof e.pfad !== "string" || !e.pfad) return;
        const s = skript(e.pfad, String(e.name || ""));
        const g = String(e.gruppe || "");
        if (!g) { wurzel.push(s); return; }
        if (!gruppen[g]) { gruppen[g] = ordner(g); wurzel.push(gruppen[g]); }
        gruppen[g].kinder.push(s);
    });
    return wurzel;
}
async function laden() {
    try {
        const ord = await datenOrdner();
        let datei = null;
        try { datei = await ord.getEntry(DATEI); } catch (e) { datei = null; }
        if (datei) {
            let j;
            try { j = JSON.parse(await datei.read()); }
            catch (e) {
                speichernOK = false;
                statusFehler("Liste beschädigt — Änderungen werden NICHT gespeichert (skripte.json im Plugin-Datenordner).");
                geladen = true; return;
            }
            if (j && Array.isArray(j.baum)) { baum = normalisieren(j.baum); gesperrt = j.gesperrt !== false; }
            else if (j && Array.isArray(j.eintraege)) baum = ausFlacherListe(j.eintraege);
            else if (Array.isArray(j)) baum = ausFlacherListe(j);
        }
        speichernOK = true;
    } catch (e) { statusFehler("Liste konnte nicht gelesen werden: " + e); }
    geladen = true;
}
function ordnerKopie(liste) {
    return liste.map(k => k.typ === "ordner" ? { typ: "ordner", name: k.name, offen: k.offen, farbe: k.farbe || "", kinder: ordnerKopie(k.kinder) }
                                             : { typ: "skript", name: k.name, pfad: k.pfad, farbe: k.farbe || "" });
}
// Schreibvorgänge laufen hintereinander. Vor dem ersten Überschreiben der
// Sitzung bleibt die alte Datei als skripte.bak.json erhalten.
function speichern() {
    if (!speichernOK) return Promise.resolve();
    const inhalt = JSON.stringify({ version: 3, gesperrt: gesperrt, baum: ordnerKopie(baum) }, null, 1);
    schreibKette = schreibKette.then(async () => {
        try {
            const ord = await datenOrdner();
            if (!sicherungGemacht) {
                sicherungGemacht = true;
                try {
                    const alt = await ord.getEntry(DATEI);
                    const bak = await ord.createFile(SICHERUNG, { overwrite: true });
                    await bak.write(await alt.read());
                } catch (e) { /* noch keine Datei: nichts zu sichern */ }
            }
            const datei = await ord.createFile(DATEI, { overwrite: true });
            await datei.write(inhalt);
        } catch (e) { statusFehler("Speichern fehlgeschlagen: " + e); }
    });
    return schreibKette;
}

// -------------------------------------------------------------------- Starten
function ausfuehren(k) {
    try {
        const { app, ScriptLanguage } = indesign();
        const pfad = JSON.stringify(k.pfad).replace(new RegExp("[" + String.fromCharCode(8232, 8233) + "]", "g"), m => "\\u" + m.charCodeAt(0).toString(16));
        const code =
            'app.insertLabel("dwbSkripteStatus", "");' +
            'try { var f = File(' + pfad + ');' +
            'if (!f.exists) { app.insertLabel("dwbSkripteStatus", "FEHLT"); }' +
            'else { app.doScript(f, ScriptLanguage.JAVASCRIPT); }' +
            '} catch (e) { app.insertLabel("dwbSkripteStatus", "FEHLER: " + e.message); }';
        app.doScript(code, ScriptLanguage.JAVASCRIPT);
        let s = "";
        try { s = String(app.extractLabel("dwbSkripteStatus") || ""); } catch (e) { s = ""; }
        if (s === "FEHLT") statusFehler("Datei nicht gefunden: " + k.pfad + " — im Bearbeitungsmodus entfernen oder neu hinzufügen.");
        else if (s.indexOf("FEHLER") === 0) statusFehler(k.name + ": " + s.substring(8));
        else status(k.name + " ausgeführt.");
    } catch (err) {
        statusFehler(k.name + ": " + String((err && err.message) || err));
    }
}

// ------------------------------------------------------------------ Hinzufügen
async function dateienHinzufuegen() {
    try {
        let wahl = await dateisystem().getFileForOpening({ allowMultiple: true, types: ENDUNG_WAHL });
        if (!wahl) return;
        if (!Array.isArray(wahl)) wahl = [wahl];
        let neu = 0;
        wahl.forEach(f => { const p = f.nativePath; if (p && !pfadVorhanden(p)) { baum.push(skript(p)); neu++; } });
        await speichern(); zeichnen();
        status(neu + " Skript(e) unten angefügt — per Ziehen einsortieren.");
    } catch (e) { statusFehler("Hinzufügen: " + e); }
}
function ordnerAnlegen() {
    const o = ordner("Neuer Ordner");
    baum.push(o); speichern(); zeichnen();
    const z = zeilen.find(r => r.k === o);
    try { const f = z && z.el.querySelector("input"); if (f) { f.focus(); f.select(); } } catch (e) {}
    status("Ordner angelegt — Namen eintippen, Skripte hineinziehen.");
}
async function platteScannen(ord, tiefe, zaehler) {
    let eintr = [];
    try { eintr = await ord.getEntries(); } catch (e) { return []; }
    eintr.sort((a, b) => String(a.name).localeCompare(String(b.name), "de"));
    const aus = [];
    for (const x of eintr) {
        if (zaehler.n >= MAX_EINLESEN) { zaehler.voll = true; break; }
        if (String(x.name).charAt(0) === ".") continue;
        if (x.isFile && ENDUNG_SCAN.test(x.name)) { if (!pfadVorhanden(x.nativePath)) { aus.push(skript(x.nativePath)); zaehler.n++; } }
        else if (x.isFolder && tiefe < MAX_TIEFE) {
            const kinder = await platteScannen(x, tiefe + 1, zaehler);
            if (kinder.length) aus.push(ordner(x.name, kinder));
        }
    }
    return aus;
}
async function ordnerEinlesen() {
    try {
        const ord = await dateisystem().getFolder();
        if (!ord) return;
        const zaehler = { n: 0, voll: false };
        const kinder = await platteScannen(ord, 1, zaehler);
        if (!kinder.length) { status("Im Ordner „" + ord.name + "“ keine neuen Skripte gefunden."); return; }
        baum.push(ordner(ord.name, kinder));
        await speichern(); zeichnen();
        status(zaehler.n + " Skript(e) aus „" + ord.name + "“ eingelesen" + (zaehler.voll ? " (Grenze " + MAX_EINLESEN + " erreicht)." : "."));
    } catch (e) { statusFehler("Einlesen: " + e); }
}

// ------------------------------------------------------------------ Entfernen
function entfernen(k) {
    if (k.typ === "ordner" && k.kinder.length && entfernBitte !== k) {
        entfernBitte = k; zeichnen();
        setTimeout(() => { if (entfernBitte === k) { entfernBitte = null; zeichnen(); } }, 3500);
        status("Ordner mit Inhalt: nochmal ✕ klicken zum Entfernen (die Dateien bleiben).");
        return;
    }
    const e = findeEltern(k); if (!e) return;
    e.liste.splice(e.index, 1); entfernBitte = null;
    speichern(); zeichnen();
    status("„" + k.name + "“ aus der Liste entfernt (Dateien bleiben).");
}

// -------------------------------------------------------------------- Zeichnen
function knopfBauen(text, klassen, titel, aktion) {
    const el = document.createElement("div");
    el.setAttribute("role", "button"); el.setAttribute("tabindex", "0");
    el.className = "knopf " + klassen; el.textContent = text;
    if (titel) el.setAttribute("title", titel);
    el.addEventListener("click", aktion);
    el.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); aktion(); } });
    return el;
}
function feldBauen(wert, platzhalter, fn) {
    const f = document.createElement("input");
    f.type = "text"; f.className = "eingabe"; f.value = wert; f.setAttribute("placeholder", platzhalter);
    f.addEventListener("change", () => fn(f.value));
    return f;
}
function treffer(k, q) {
    if (k.typ === "skript") return (k.name + " " + k.pfad).toLowerCase().indexOf(q) >= 0;
    return k.name.toLowerCase().indexOf(q) >= 0 || k.kinder.some(x => treffer(x, q));
}
function faerben(el, k) {
    if (!k.farbe) return;
    el.style.backgroundColor = k.farbe; el.style.color = tinte(k.farbe); el.style.borderColor = k.farbe;
}
function farbLeiste(k, tiefe) {
    const l = document.createElement("div"); l.className = "farben"; l.style.paddingLeft = (tiefe * 12 + 18) + "px";
    FARBEN.forEach(f => {
        const p = document.createElement("div");
        p.setAttribute("role", "button"); p.setAttribute("tabindex", "0"); p.className = "farbe" + (k.farbe === f[1] ? " gewaehlt" : "");
        p.style.backgroundColor = f[1]; p.setAttribute("title", f[0]);
        const w = () => { k.farbe = f[1]; farbWahl = null; speichern(); zeichnen(); };
        p.addEventListener("click", w); p.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); w(); } });
        l.appendChild(p);
    });
    const kein = knopfBauen("ohne", "mini", "Farbe entfernen", () => { k.farbe = ""; farbWahl = null; speichern(); zeichnen(); });
    l.appendChild(kein);
    return l;
}
function zaehleSkripte(k) { return alleSkripte(k.kinder).length; }

function knotenZeichnen(k, tiefe, liste, q) {
    if (q && !treffer(k, q)) return;
    const z = document.createElement("div");
    z.className = "zeile"; z.style.paddingLeft = (tiefe * 12) + "px";
    const offen = q ? true : k.offen;

    if (!gesperrt && !q) {
        const griff = document.createElement("div");
        griff.className = "griff"; griff.textContent = "⋮⋮";
        griff.setAttribute("title", "Ziehen zum Umsortieren");
        griff.addEventListener("mousedown", ev => ziehenStart(ev, k, z));
        z.appendChild(griff);
    }
    if (k.typ === "ordner") {
        z.appendChild(knopfBauen(offen ? "▾" : "▸", "mini", offen ? "Zuklappen" : "Aufklappen", () => { k.offen = !k.offen; speichern(); zeichnen(); }));
        if (gesperrt) {
            const ob = knopfBauen(k.name + "  (" + zaehleSkripte(k) + ")", "ordner", null, () => { k.offen = !k.offen; speichern(); zeichnen(); });
            faerben(ob, k); z.appendChild(ob);
        } else {
            z.appendChild(feldBauen(k.name, "Ordnername", w => { k.name = w.replace(/^\s+|\s+$/g, "") || "Ordner"; speichern(); }));
        }
    } else if (gesperrt) {
        const sb = knopfBauen(k.name, "skript", k.pfad, () => ausfuehren(k));
        faerben(sb, k); z.appendChild(sb);
    } else {
        z.appendChild(feldBauen(k.name, "Name", w => { k.name = w.replace(/^\s+|\s+$/g, "") || nameAusPfad(k.pfad); speichern(); }));
    }
    if (!gesperrt && !q) {
        const fp = knopfBauen("●", "mini punkt", "Farbe wählen", () => { farbWahl = (farbWahl === k) ? null : k; zeichnen(); });
        if (k.farbe) { fp.style.color = k.farbe; }
        z.appendChild(fp);
        z.appendChild(knopfBauen("↑", "mini", "Eine Stelle nach oben", () => einenSchritt(k, -1)));
        z.appendChild(knopfBauen("↓", "mini", "Eine Stelle nach unten", () => einenSchritt(k, 1)));
        z.appendChild(knopfBauen(entfernBitte === k ? "wirklich?" : "✕", "mini" + (entfernBitte === k ? " rot" : ""),
                                 "Aus der Liste entfernen (die Dateien bleiben)", () => entfernen(k)));
    }
    liste.appendChild(z);
    if (farbWahl === k && !gesperrt && !q) liste.appendChild(farbLeiste(k, tiefe));
    zeilen.push({ el: z, k: k });
    if (k.typ === "ordner" && offen) k.kinder.forEach(x => knotenZeichnen(x, tiefe + 1, liste, q));
}

function zeichnen() {
    const liste = document.getElementById("liste");
    if (!liste) return;
    while (liste.firstChild) liste.removeChild(liste.firstChild);
    zeilen = [];
    const q = filterText.toLowerCase();
    if (!baum.length) {
        const h = document.createElement("div"); h.className = "leer";
        h.textContent = "Noch nichts hinterlegt. Oben „Gesperrt“ anklicken zum Entsperren, dann „+ Skript“, „+ Ordner“ oder „Einlesen“.";
        liste.appendChild(h); return;
    }
    baum.forEach(k => knotenZeichnen(k, 0, liste, q));
    if (!zeilen.length) { const h = document.createElement("div"); h.className = "leer"; h.textContent = "Keine Treffer."; liste.appendChild(h); }
}

// ---------------------------------------------------------- Ziehen und Ablegen
// Gezogen wird nur am Griff und nur im entsperrten Zustand. Das Ziel ergibt sich
// aus der Mausposition: oberes Viertel einer Zeile = davor, unteres Viertel =
// dahinter, mittig auf einem Ordner = hinein. Unter der letzten Zeile landet
// der Eintrag am Ende der obersten Ebene. Esc bricht ab.
function markierungLoeschen() {
    zeilen.forEach(r => r.el.classList.remove("dropVor", "dropNach", "dropIn"));
}
function zielFinden(y) {
    if (!zeilen.length) return null;
    let letzte = null;
    for (const r of zeilen) {
        if (r.k === drag.k || enthaelt(drag.k, r.k)) continue;      // sich selbst und eigene Kinder auslassen
        const b = r.el.getBoundingClientRect();
        letzte = b;
        if (y >= b.top && y < b.bottom) {
            const t = (y - b.top) / Math.max(1, b.bottom - b.top);
            let pos;
            if (r.k.typ === "ordner") pos = t < 0.25 ? "vor" : (t > 0.75 ? "nach" : "in");
            else pos = t < 0.5 ? "vor" : "nach";
            return gueltigesZiel(drag.k, r.k, pos) ? { r: r, k: r.k, pos: pos } : null;
        }
    }
    if (letzte && y >= letzte.bottom) return { r: null, k: null, pos: "ende" };
    return null;
}
function ziehenStart(ev, k, zeileEl) {
    if (gesperrt || filterText || drag) return;
    ev.preventDefault();
    drag = { k: k, el: zeileEl, ziel: null };
    zeileEl.classList.add("zieht");
    document.addEventListener("mousemove", ziehenBewegt);
    document.addEventListener("mouseup", ziehenEnde);
    document.addEventListener("keydown", ziehenTaste);
}
function ziehenBewegt(ev) {
    if (!drag) return;
    if (ev.buttons === 0) { ziehenAbbruch(); return; }       // Maus wurde außerhalb losgelassen
    const rahmen = document.getElementById("wandInhalt"), rb = rahmen.getBoundingClientRect();
    if (ev.clientY < rb.top + 22) rahmen.scrollTop -= 12;
    else if (ev.clientY > rb.bottom - 22) rahmen.scrollTop += 12;
    markierungLoeschen();
    drag.ziel = zielFinden(ev.clientY);
    if (drag.ziel && drag.ziel.r) drag.ziel.r.el.classList.add(drag.ziel.pos === "vor" ? "dropVor" : drag.ziel.pos === "nach" ? "dropNach" : "dropIn");
}
function ziehenAufraeumen() {
    document.removeEventListener("mousemove", ziehenBewegt);
    document.removeEventListener("mouseup", ziehenEnde);
    document.removeEventListener("keydown", ziehenTaste);
    markierungLoeschen();
    if (drag && drag.el) drag.el.classList.remove("zieht");
}
function ziehenEnde() {
    if (!drag) return;
    const d = drag; ziehenAufraeumen(); drag = null;
    if (!d.ziel) return;
    const ok = d.ziel.pos === "ende" ? verschiebe(d.k, null, "nach") : verschiebe(d.k, d.ziel.k, d.ziel.pos);
    if (ok) { speichern(); status("„" + d.k.name + "“ verschoben."); }
    zeichnen();
}
function ziehenAbbruch() { if (!drag) return; ziehenAufraeumen(); drag = null; zeichnen(); }
function ziehenTaste(ev) { if (ev.key === "Escape") ziehenAbbruch(); }

// -------------------------------------------------------------- Sperre
function sperreAnzeigen() {
    const s = document.getElementById("sperre"), w = document.getElementById("werkzeuge");
    if (s) { s.textContent = gesperrt ? "Gesperrt" : "Entsperrt"; s.classList.toggle("aktiv", gesperrt); }
    if (w) w.style.display = gesperrt ? "none" : "flex";
}
function sperreUmschalten() {
    ziehenAbbruch(); entfernBitte = null; farbWahl = null;
    gesperrt = !gesperrt;
    sperreAnzeigen(); zeichnen(); speichern();
    status(gesperrt ? "Gesperrt: nichts lässt sich verschieben oder löschen." : "Entsperrt: umbenennen, anlegen, ziehen, entfernen.");
}

// ------------------------------------------------------------ Fenster & Takt
function helligkeitUebernehmen() {
    let hell = false;
    try { const w = indesign().app.generalPreferences.uiBrightnessPreference; hell = (typeof w === "number") ? w > 0.6 : false; } catch (e) { hell = false; }
    document.documentElement.classList.toggle("hell", hell);
}
function hoeheSetzen() {
    const wand = document.querySelector(".rollrahmen.wand"), inhalt = document.getElementById("wandInhalt");
    if (!wand || !inhalt) return;
    let h = 0;
    try { h = window.innerHeight || 0; } catch (e) { h = 0; }
    if (!h) { try { h = document.documentElement.clientHeight || 0; } catch (e) {} }
    if (h > 40 && h !== hoeheZuletzt) { hoeheZuletzt = h; wand.style.height = h + "px"; inhalt.style.height = h + "px"; }
}
function taktSchlag() {
    hoeheSetzen(); helligkeitUebernehmen();
    if (Date.now() >= statusHaltBis) statusSchreiben(alleSkripte(baum).length + " Skript(e) hinterlegt" + (gesperrt ? "" : " · entsperrt"), false);
}
function taktStarten() { if (!takt) { takt = setInterval(taktSchlag, 1500); taktSchlag(); } }
function taktStoppen() { if (takt) { clearInterval(takt); takt = null; } }

let verdrahtet = false;
function verdrahten() {
    if (verdrahtet) return;
    const ids = ["sperre", "addDatei", "addGruppe", "einlesen", "filter"].map(i => document.getElementById(i));
    if (ids.some(e => !e)) return;
    verdrahtet = true;
    const an = (el, fn) => { el.addEventListener("click", fn); el.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); fn(); } }); };
    an(ids[0], sperreUmschalten); an(ids[1], dateienHinzufuegen); an(ids[2], ordnerAnlegen); an(ids[3], ordnerEinlesen);
    ids[4].addEventListener("input", () => { filterText = String(ids[4].value || ""); zeichnen(); });
    window.addEventListener("resize", hoeheSetzen);
}

// Die Liste wird pro Sitzung nur einmal geladen (show() und DOMContentLoaded
// kommen beide); „Liste neu laden“ im Menü holt sie bewusst neu.
function start() {
    verdrahten(); helligkeitUebernehmen(); hoeheSetzen();
    if (!ladeVorgang) ladeVorgang = laden();
    return ladeVorgang.then(() => { sperreAnzeigen(); zeichnen(); taktStarten(); });
}

try {
    const { entrypoints } = require("uxp");
    entrypoints.setup({
        panels: {
            dwbSkripte: {
                show() { start(); },
                hide() { taktStoppen(); ziehenAbbruch(); },
                menuItems: [
                    { id: "sperre",   label: "Sperren / Entsperren" },
                    { id: "neuladen", label: "Liste neu laden" }
                ],
                invokeMenu(id) {
                    if (id === "sperre") sperreUmschalten();
                    if (id === "neuladen") { ladeVorgang = laden(); ladeVorgang.then(() => { sperreAnzeigen(); zeichnen(); status("Liste neu geladen."); }); }
                }
            }
        }
    });
} catch (e) { /* außerhalb von InDesign: nichts zu tun */ }

document.addEventListener("DOMContentLoaded", () => { start(); });
