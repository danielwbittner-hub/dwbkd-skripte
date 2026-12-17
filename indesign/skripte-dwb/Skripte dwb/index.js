// ============================================================================
// Skripte dwb — UXP-Bedienfeld für Adobe InDesign                Version 1.0
// ----------------------------------------------------------------------------
// Eigene Skript-Ablage zum Anklicken: beliebige Skriptdateien (.jsx, .js,
// .jsxbin, .idjs) von Hand hinterlegen — einzeln oder ein ganzer Ordner —,
// in Gruppen ordnen, umbenennen, sortieren und per Klick starten.
// Die Liste liegt im Datenordner des Plugins (skripte.json). Es werden nur
// PFADE gemerkt: Die Skripte bleiben, wo sie sind, und laufen genau wie aus
// dem Skriptbedienfeld (app.doScript).
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

const DATEI = "skripte.json";
const ENDUNG = /\.(jsx|jsxbin|js|idjs)$/i;

let eintraege = [];          // { name, pfad, gruppe }
let bearbeiten = false;
let statusHaltBis = 0;
let hoeheZuletzt = 0;
let takt = null;
let schreibKette = Promise.resolve();

function indesign() { return require("indesign"); }
function dateisystem() { return require("uxp").storage.localFileSystem; }

// ------------------------------------------------------------------ Status
function statusSchreiben(text, fehler) {
    const s = document.getElementById("status");
    if (!s) return;
    s.textContent = String(text); s.setAttribute("title", String(text));
    s.classList.toggle("fehler", !!fehler);
}
function status(text)       { statusHaltBis = Date.now() + 4000; statusSchreiben(text, false); }
function statusFehler(text) { statusHaltBis = Date.now() + 8000; statusSchreiben(text, true); }

// ------------------------------------------------------------ Speichern/Laden
async function datenOrdner() { return await dateisystem().getDataFolder(); }

function gueltig(e) {
    return e && typeof e.pfad === "string" && e.pfad.length > 0;
}
async function laden() {
    try {
        const ordner = await datenOrdner();
        let datei = null;
        try { datei = await ordner.getEntry(DATEI); } catch (e) { datei = null; }
        if (datei) {
            const j = JSON.parse(await datei.read());
            const roh = Array.isArray(j) ? j : (j && j.eintraege);
            eintraege = (Array.isArray(roh) ? roh : []).filter(gueltig).map(e => ({
                name: String(e.name || nameAusPfad(e.pfad)), pfad: String(e.pfad), gruppe: String(e.gruppe || "")
            }));
        }
    } catch (e) { statusFehler("Liste konnte nicht gelesen werden: " + e); }
}
// Schreibvorgänge laufen hintereinander, nie gleichzeitig.
function speichern() {
    const inhalt = JSON.stringify({ version: 1, eintraege: eintraege }, null, 1);
    schreibKette = schreibKette.then(async () => {
        try {
            const ordner = await datenOrdner();
            const datei = await ordner.createFile(DATEI, { overwrite: true });
            await datei.write(inhalt);
        } catch (e) { statusFehler("Speichern fehlgeschlagen: " + e); }
    });
    return schreibKette;
}

function nameAusPfad(pfad) {
    const teil = String(pfad).split(/[\\/]/).pop() || String(pfad);
    return teil.replace(/\.[^.]+$/, "").replace(/_/g, " ");
}

// ------------------------------------------------------------------ Starten
function ausfuehren(e) {
    try {
        const { app, ScriptLanguage } = indesign();
        const code = "var f = File(" + JSON.stringify(e.pfad) + ");" +
                     "if (!f.exists) { throw new Error('Datei nicht gefunden'); }" +
                     "app.doScript(f, ScriptLanguage.JAVASCRIPT);";
        app.doScript(code, ScriptLanguage.JAVASCRIPT);
        status(e.name + " ausgeführt.");
    } catch (err) {
        const m = String((err && err.message) || err);
        statusFehler(/nicht gefunden/i.test(m) ? "Datei nicht gefunden: " + e.pfad : e.name + ": " + m);
    }
}

// ----------------------------------------------------------------- Hinzufügen
function schonDa(pfad) { return eintraege.some(e => e.pfad === pfad); }

async function dateienHinzufuegen() {
    try {
        let wahl = await dateisystem().getFileForOpening({ allowMultiple: true, types: ["jsx", "jsxbin", "js", "idjs"] });
        if (!wahl) return;
        if (!Array.isArray(wahl)) wahl = [wahl];
        let neu = 0;
        wahl.forEach(f => {
            const pfad = f.nativePath;
            if (pfad && !schonDa(pfad)) { eintraege.push({ name: nameAusPfad(pfad), pfad: pfad, gruppe: "" }); neu++; }
        });
        await speichern(); zeichnen();
        status(neu + " Skript(e) hinzugefügt.");
    } catch (e) { statusFehler("Hinzufügen: " + e); }
}

async function ordnerScannen(ordner, gruppe, tiefe, ziel) {
    let eintr = [];
    try { eintr = await ordner.getEntries(); } catch (e) { return; }
    eintr.sort((a, b) => String(a.name).localeCompare(String(b.name), "de"));
    for (const x of eintr) {
        if (String(x.name).charAt(0) === ".") continue;
        if (x.isFile && ENDUNG.test(x.name)) ziel.push({ name: nameAusPfad(x.nativePath), pfad: x.nativePath, gruppe: gruppe });
        else if (x.isFolder && tiefe < 2) await ordnerScannen(x, x.name, tiefe + 1, ziel);
    }
}
async function ordnerHinzufuegen() {
    try {
        const ordner = await dateisystem().getFolder();
        if (!ordner) return;
        const gefunden = [];
        await ordnerScannen(ordner, ordner.name, 0, gefunden);
        let neu = 0;
        gefunden.forEach(e => { if (!schonDa(e.pfad)) { eintraege.push(e); neu++; } });
        await speichern(); zeichnen();
        status(neu + " Skript(e) aus „" + ordner.name + "“ hinzugefügt.");
    } catch (e) { statusFehler("Ordner: " + e); }
}

// ------------------------------------------------------------------ Bearbeiten
function verschieben(index, richtung) {
    const g = eintraege[index].gruppe;
    let ziel = index + richtung;
    while (ziel >= 0 && ziel < eintraege.length && eintraege[ziel].gruppe !== g) ziel += richtung;
    if (ziel < 0 || ziel >= eintraege.length) return;
    const t = eintraege[index]; eintraege[index] = eintraege[ziel]; eintraege[ziel] = t;
    speichern(); zeichnen();
}
function entfernen(index) {
    const n = eintraege[index].name;
    eintraege.splice(index, 1);
    speichern(); zeichnen(); status("„" + n + "“ aus der Liste entfernt (Datei bleibt).");
}

// -------------------------------------------------------------------- Zeichnen
function knopfBauen(text, klassen, titel, aktion) {
    const k = document.createElement("div");
    k.setAttribute("role", "button"); k.setAttribute("tabindex", "0");
    k.className = "knopf " + klassen; k.textContent = text;
    if (titel) k.setAttribute("title", titel);
    k.addEventListener("click", aktion);
    k.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); aktion(); } });
    return k;
}
function feldBauen(wert, platzhalter, speichernFn) {
    const f = document.createElement("input");
    f.type = "text"; f.className = "eingabe"; f.value = wert; f.setAttribute("placeholder", platzhalter);
    f.addEventListener("change", () => speichernFn(f.value));
    return f;
}

function zeichnen() {
    const liste = document.getElementById("liste");
    if (!liste) return;
    while (liste.firstChild) liste.removeChild(liste.firstChild);
    const q = String(document.getElementById("filter").value || "").toLowerCase();

    if (!eintraege.length) {
        const h = document.createElement("div"); h.className = "leer";
        h.textContent = "Noch nichts hinterlegt. „+ Skript“ fügt einzelne Dateien hinzu, „+ Ordner“ alle Skripte eines Ordners (Unterordner werden Gruppen).";
        liste.appendChild(h); return;
    }
    // Gruppen in der Reihenfolge ihres ersten Auftretens; ohne Gruppe zuerst
    const reihenfolge = [""];
    eintraege.forEach(e => { if (reihenfolge.indexOf(e.gruppe) < 0) reihenfolge.push(e.gruppe); });
    let gezeigt = 0;
    reihenfolge.forEach(g => {
        const mit = [];
        eintraege.forEach((e, i) => {
            if (e.gruppe !== g) return;
            if (q && (e.name + " " + e.gruppe).toLowerCase().indexOf(q) < 0) return;
            mit.push(i);
        });
        if (!mit.length) return;
        if (g !== "") { const kopf = document.createElement("div"); kopf.className = "gruppe"; kopf.textContent = g; liste.appendChild(kopf); }
        mit.forEach(i => {
            const e = eintraege[i], z = document.createElement("div"); z.className = "zeile";
            if (bearbeiten) {
                z.appendChild(feldBauen(e.name, "Name", w => { e.name = w || nameAusPfad(e.pfad); speichern(); }));
                z.appendChild(feldBauen(e.gruppe, "Gruppe", w => { e.gruppe = w.replace(/^\s+|\s+$/g, ""); speichern(); zeichnen(); }));
                z.appendChild(knopfBauen("↑", "mini", "Nach oben", () => verschieben(i, -1)));
                z.appendChild(knopfBauen("↓", "mini", "Nach unten", () => verschieben(i, 1)));
                z.appendChild(knopfBauen("✕", "mini", "Aus der Liste entfernen (die Datei bleibt)", () => entfernen(i)));
            } else {
                z.appendChild(knopfBauen(e.name, "skript", e.pfad, () => ausfuehren(e)));
            }
            liste.appendChild(z); gezeigt++;
        });
    });
    if (!gezeigt) { const h = document.createElement("div"); h.className = "leer"; h.textContent = "Keine Treffer."; liste.appendChild(h); }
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
    if (Date.now() >= statusHaltBis) statusSchreiben(eintraege.length + " Skript(e) hinterlegt", false);
}
function taktStarten() { if (!takt) { takt = setInterval(taktSchlag, 1500); taktSchlag(); } }
function taktStoppen() { if (takt) { clearInterval(takt); takt = null; } }

let verdrahtet = false;
function verdrahten() {
    if (verdrahtet) return;
    const b = document.getElementById("bearb"), d = document.getElementById("addDatei"), o = document.getElementById("addOrdner"), f = document.getElementById("filter");
    if (!b || !d || !o || !f) return;
    verdrahtet = true;
    const an = (el, fn) => { el.addEventListener("click", fn); el.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); fn(); } }); };
    an(b, bearbeitenUmschalten); an(d, dateienHinzufuegen); an(o, ordnerHinzufuegen);
    f.addEventListener("input", zeichnen);
    window.addEventListener("resize", hoeheSetzen);
}
function bearbeitenUmschalten() {
    bearbeiten = !bearbeiten;
    document.getElementById("bearb").classList.toggle("aktiv", bearbeiten);
    zeichnen();
    status(bearbeiten ? "Bearbeiten: Namen und Gruppen ändern, sortieren, entfernen." : "Bearbeiten beendet.");
}

async function start() {
    verdrahten(); helligkeitUebernehmen(); hoeheSetzen();
    await laden(); zeichnen(); taktStarten();
}

try {
    const { entrypoints } = require("uxp");
    entrypoints.setup({
        panels: {
            dwbSkripte: {
                show() { start(); },
                hide() { taktStoppen(); },
                menuItems: [
                    { id: "bearbeiten", label: "Bearbeiten ein/aus" },
                    { id: "neuladen",   label: "Liste neu laden" }
                ],
                invokeMenu(id) {
                    if (id === "bearbeiten") bearbeitenUmschalten();
                    if (id === "neuladen") laden().then(zeichnen);
                }
            }
        }
    });
} catch (e) { /* außerhalb von InDesign: nichts zu tun */ }

document.addEventListener("DOMContentLoaded", () => { start(); });
