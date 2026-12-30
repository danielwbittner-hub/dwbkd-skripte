// ============================================================================
// Skripte dwb — UXP-Bedienfeld für Adobe InDesign                Version 1.4
// ----------------------------------------------------------------------------
// Eigene Ablage zum Anklicken: Skriptdateien und InDesign-Menübefehle als
// Knöpfe, mit Symbol und Farbe, in verschachtelten Ordnern, als Kacheln oder
// Liste. Bis zu zwölf Knöpfe lassen sich auf Tasten legen: dafür gibt es die
// Skripte „Taste 1“ bis „Taste 12“ (Ordner tasten/), die der Installer ins
// Skriptbedienfeld kopiert. Sie lesen dieselbe skripte.json.
//
//  • GESPERRT (Standard, wird gemerkt): nur starten und Ordner auf-/zuklappen.
//    Nichts lässt sich verschieben, umbenennen oder löschen.
//  • ENTSPERRT: Skripte und Ordner anlegen, umbenennen, entfernen und per
//    Ziehen am Griff (⋮⋮) umsortieren — vor/hinter einen Eintrag oder in einen
//    Ordner hinein; Ordner lassen sich in Ordner ziehen. Die Pfeile ↑ ↓ tun
//    dasselbe in kleinen Schritten.
//
// Das Bedienfeld gibt es PANELS-mal: installieren.command legt je Panel ein eigenes
// Plugin aus diesem Ordner an (panel.js sagt, welches). Jedes hat seine eigene
// Liste; Tasten gelten über alle hinweg. Ein Preset sichert alle Panels in einer Datei.
//
// Die Liste liegt im Datenordner des Plugins (skripte.json). Von Skripten werden
// nur die PFADE gemerkt: Die Skripte bleiben, wo sie sind, und laufen wie aus dem
// Skriptbedienfeld (app.doScript).
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

const DATEI = "skripte.json";
const SICHERUNG = "skripte.bak.json";
const SICHERUNG_V3 = "skripte.v3.json";             // einmalig: Stand vor Version 1.3
const SICHERUNG_LADEN = "skripte.vor-laden.json";    // Stand vor dem letzten „Preset laden“
const PANELS = 5;                                    // so viele Bedienfelder legt installieren.command an
const PANEL = window.PANEL_NR || 1;                  // aus panel.js
// Selbst gezeichnete Symbole, je eines hell und dunkel in symbole/
// Symbole je Thema: [Dateiname in symbole/, Bezeichnung]. Gezeichnet werden sie von ../symbole.py.
const SYMBOL_GRUPPEN = [
    ["Ausrichten", [["links", "Links ausrichten"], ["hmitte", "Waagerecht zentrieren"], ["rechts", "Rechts ausrichten"],
        ["oben", "Oben ausrichten"], ["vmitte", "Senkrecht zentrieren"], ["unten", "Unten ausrichten"]]],
    ["Abstand", [["abstand_h", "Abstand waagerecht"], ["abstand_v", "Abstand senkrecht"], ["verteilen_h", "Verteilen waagerecht"],
        ["verteilen_v", "Verteilen senkrecht"], ["breite", "Breite"], ["hoehe", "Höhe"], ["lineal", "Lineal"]]],
    ["Rahmen", [["rahmen", "Textrahmen"], ["waechst", "Höhe wächst"], ["fuellen", "Bild füllt"], ["einpassen", "Einpassen"],
        ["mitte", "Inhalt zentrieren"], ["platzieren", "Platzieren"], ["verknuepfung", "Verknüpfung"], ["zuschneiden", "Zuschneiden"]]],
    ["Objekt", [["gruppieren", "Gruppieren"], ["gruppe_auf", "Gruppierung aufheben"], ["vorne", "Nach vorn"], ["hinten", "Nach hinten"],
        ["sperren", "Sperren"], ["entsperren", "Entsperren"], ["drehen_r", "Rechtsherum drehen"], ["drehen_l", "Linksherum drehen"],
        ["spiegeln_h", "Waagerecht spiegeln"], ["spiegeln_v", "Senkrecht spiegeln"], ["duplizieren", "Duplizieren"], ["ecken", "Ecken"],
        ["umfluss", "Textumfluss"], ["ebenen", "Ebenen"], ["farbe", "Farbe"]]],
    ["Text", [["text_links", "Text linksbündig"], ["text_mitte", "Text zentriert"], ["text_rechts", "Text rechtsbündig"],
        ["text_block", "Blocksatz"], ["grundlinien", "Grundlinienraster"], ["typo", "Schrift"], ["zeilenabstand", "Zeilenabstand"],
        ["laufweite", "Laufweite"], ["spalten", "Spalten"], ["tabelle", "Tabelle"], ["format", "Format"], ["optionen", "Optionen"],
        ["uebersatz", "Übersatz"], ["pfade", "In Pfade umwandeln"], ["steuerzeichen", "Verborgene Zeichen"], ["suchen", "Suchen"],
        ["rechtschreibung", "Rechtschreibung"]]],
    ["Ansicht", [["seite_neu", "Neue Seite"], ["anschnitt", "Anschnitt"], ["hilfslinien", "Hilfslinien"], ["raster", "Raster"],
        ["vorschau", "Vorschau"], ["ueberdrucken", "Überdrucken"], ["zoom", "Zoom"]]],
    ["Datei", [["pdf", "PDF"], ["export", "Exportieren"], ["paket", "Verpacken"], ["drucken", "Drucken"], ["sichern", "Sichern"],
        ["ordner", "Ordner"]]],
    ["Sonstiges", [["haken", "Haken"], ["stern", "Stern"], ["blitz", "Blitz"], ["besen", "Aufräumen"], ["aktualisieren", "Aktualisieren"]]]
];
const SYMBOLE = [].concat(...SYMBOL_GRUPPEN.map(g => g[1].map(s => s[0])));
// Fertige Ordner für „Vorschläge“: [Befehlsnummer, Name, Symbol, Farbe]
const VORSCHLAEGE = [
    ["Rahmen", [[11291, "Rahmen an Text", "rahmen", "#2F6FED"], [11347, "Bild füllt", "fuellen"],
        [11293, "Bild passt", "einpassen"], [11294, "Zentrieren", "mitte"]]],
    ["Ausrichten", [[11333, "Links", "links"], [11334, "Mitte ↔", "hmitte"], [11335, "Rechts", "rechts"],
        [11336, "Oben", "oben"], [11337, "Mitte ↕", "vmitte"], [11338, "Unten", "unten"],
        [11346, "Abstand ↔", "abstand_h"], [11345, "Abstand ↕", "abstand_v"]]],
    ["Objekt", [[118844, "Gruppieren", "gruppieren"], [118845, "Gruppe lösen", "gruppe_auf"], [11283, "Nach vorn", "vorne"],
        [11286, "Nach hinten", "hinten"], [11304, "Sperren", "sperren"], [11395, "Alles entsperren", "entsperren"],
        [118812, "90° rechts", "drehen_r"]]]
];
const ANSICHTEN = { kachel: "Kacheln", symbol: "Nur Symbole", liste: "Liste" };
const GROESSEN = { klein: "Klein", mittel: "Mittel", gross: "Groß" };
const TASTEN = 12;
const MAX_TREFFER = 40;                              // Befehlssuche
const ENDUNG_SCAN = /\.(jsx|jsxbin|idjs)$/i;       // Ordner einlesen: ohne .js (zu viel Beifang)
const ENDUNG_WAHL = ["jsx", "jsxbin", "js", "idjs"]; // einzeln hinzufügen: alles erlaubt
const MAX_EINLESEN = 200;
// Farben für Schaltflächen (frei wählbar im entsperrten Zustand)
const FARBEN = [["Rot", "#E5322D"], ["Orange", "#F28C28"], ["Gelb", "#FFD400"], ["Grün", "#2FA84F"], ["Türkis", "#14B8A6"],
                ["Blau", "#2F6FED"], ["Violett", "#7C4DFF"], ["Pink", "#EC4899"], ["Schwarz", "#1A1A1A"], ["Sand", "#E8D9B5"]];
const HEX = /^#[0-9a-f]{6}$/i;
const MAX_TIEFE = 3;
let symbolThema = null;                              // im Einstellkasten angeklicktes Symbol-Thema

let baum = [];               // Knoten: { typ: "skript", name, pfad } | { typ: "befehl", name, befehl, bereich }
                             //         | { typ: "ordner", name, offen, kinder: [] }
let ansicht = ansichtLesen();
let bearbeitet = null;       // Knoten, dessen Einstellungen gerade offen sind
let befehle = null;          // InDesign-Menübefehle, beim ersten Suchen geladen
let kernText = null;         // tasten/tasten-kern.jsxinc
let suchTakt = null;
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
let ladenBitte = false;      // „Preset laden“ zeigt gerade „wirklich?“
let dateiStand = null;       // zuletzt gelesener oder geschriebener Inhalt von skripte.json
let pruefeGerade = false;
let fremdTasten = {};        // Tasten, die in anderen Panels belegt sind: { nr: { panel, name } }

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
// Symbol, Tastenplatz und Kürzel haben Skripte und Befehle gemeinsam.
function zusaetze(k, x) {
    x = x || {};
    const t = Number(x.taste);
    k.symbol = SYMBOLE.indexOf(x.symbol) >= 0 ? x.symbol : "";
    k.taste = (t >= 1 && t <= TASTEN && Math.floor(t) === t) ? t : 0;
    k.kurz = String(x.kurz || "").slice(0, 12);
    return k;
}
function skript(pfad, name, farbe, x) { return zusaetze({ typ: "skript", name: name || nameAusPfad(pfad), pfad: String(pfad), farbe: HEX.test(farbe) ? farbe : "" }, x); }
function befehl(x) {
    return zusaetze({ typ: "befehl", name: String(x.name || "Neuer Befehl"), befehl: Number(x.befehl) || 0,
                      bereich: String(x.bereich || ""), orig: String(x.orig || ""), farbe: HEX.test(x.farbe) ? x.farbe : "" }, x);
}
function ansichtLesen(a) {
    a = a || {};
    const n = Number(a.spalten);
    return { art: ANSICHTEN.hasOwnProperty(a.art) ? a.art : "kachel",
             spalten: (n >= 1 && n <= 6) ? Math.floor(n) : 3,
             groesse: GROESSEN.hasOwnProperty(a.groesse) ? a.groesse : "mittel" };
}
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
function alleEintraege(liste, aus) {
    aus = aus || [];
    liste.forEach(k => { if (k.typ === "ordner") alleEintraege(k.kinder, aus); else aus.push(k); });
    return aus;
}
function pfadVorhanden(pfad) { return alleEintraege(baum).some(k => k.pfad === pfad); }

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
        } else if (x.typ === "befehl") aus.push(befehl(x));
        else if (typeof x.pfad === "string" && x.pfad) aus.push(skript(x.pfad, String(x.name || ""), x.farbe, x));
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
            let j, text;
            try { text = String(await datei.read()); dateiStand = text; j = JSON.parse(text.replace(/^\uFEFF/, "")); }
            catch (e) {
                speichernOK = false;
                statusFehler("Liste beschädigt — Änderungen werden NICHT gespeichert (skripte.json im Plugin-Datenordner).");
                geladen = true; return;
            }
            if (j && !(j.version >= 4)) await altSichern(ord, text);
            if (j && Array.isArray(j.baum)) { baum = normalisieren(j.baum); gesperrt = j.gesperrt !== false; ansicht = ansichtLesen(j.ansicht); }
            else if (j && Array.isArray(j.eintraege)) baum = ausFlacherListe(j.eintraege);
            else if (Array.isArray(j)) baum = ausFlacherListe(j);
        }
        tastenBereinigen();
        bearbeitet = null;
        speichernOK = true;
    } catch (e) { statusFehler("Liste konnte nicht gelesen werden: " + e); }
    geladen = true;
}
// Jede Taste gehört nur einem Knopf.
function tastenBereinigen() {
    const belegt = {};
    alleEintraege(baum).forEach(k => { if (belegt[k.taste]) k.taste = 0; else if (k.taste) belegt[k.taste] = true; });
}
// Die Liste aus Version 1.2 bleibt einmalig als skripte.v3.json liegen.
async function altSichern(ord, text) {
    try { await ord.getEntry(SICHERUNG_V3); return; } catch (e) { /* noch keine Sicherung */ }
    try { await (await ord.createFile(SICHERUNG_V3, { overwrite: false })).write(text); }
    catch (e) { statusFehler("Sicherung der alten Liste fehlgeschlagen: " + e); }
}
function ordnerKopie(liste) {
    return liste.map(k => {
        if (k.typ === "ordner") return { typ: "ordner", name: k.name, offen: k.offen, farbe: k.farbe || "", kinder: ordnerKopie(k.kinder) };
        const x = { typ: k.typ, name: k.name, farbe: k.farbe || "" };
        if (k.typ === "befehl") { x.befehl = k.befehl; x.bereich = k.bereich; x.orig = k.orig; }
        else x.pfad = k.pfad;
        if (k.symbol) x.symbol = k.symbol;
        if (k.taste) x.taste = k.taste;
        if (k.kurz) x.kurz = k.kurz;
        return x;
    });
}
// Schreibvorgänge laufen hintereinander. Vor dem ersten Überschreiben der
// Sitzung bleibt die alte Datei als skripte.bak.json erhalten.
function speichern() {
    if (!speichernOK) return Promise.resolve();
    const inhalt = JSON.stringify({ version: 4, gesperrt: gesperrt, ansicht: ansicht, baum: ordnerKopie(baum) }, null, 1);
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
            dateiStand = String(await datei.read());
        } catch (e) { statusFehler("Speichern fehlgeschlagen: " + e); }
    });
    return schreibKette;
}

// -------------------------------------------------------------------- Starten
// Zeichenkette als ExtendScript-Literal
function literal(text) {
    return JSON.stringify(String(text)).replace(new RegExp("[" + String.fromCharCode(8232, 8233) + "]", "g"), m => "\\u" + m.charCodeAt(0).toString(16));
}
// Ruft eine Funktion aus tasten-kern.jsxinc auf: Knopf und Taste laufen so durch denselben Code.
async function mitKern(aufruf) {
    if (kernText === null) {
        const tasten = await (await dateisystem().getPluginFolder()).getEntry("tasten");
        const datei = await tasten.getEntry("tasten-kern.jsxinc");
        kernText = String(await datei.read()).replace(/^\uFEFF/, "");
    }
    const { app, ScriptLanguage } = indesign();
    return String(app.doScript(kernText + "\n;" + aufruf + ";", ScriptLanguage.JAVASCRIPT) || "");
}
async function befehlAusfuehren(k) {
    if (!k.befehl) { statusFehler(k.name + ": noch kein Befehl gewählt — entsperren, dann ✎."); return; }
    try {
        const meldung = await mitKern("dwbBefehl(" + Number(k.befehl) + ", " + literal(k.bereich) + ", " + literal(k.orig || "") + ")");
        if (meldung) statusFehler(meldung); else status(k.name + " ausgeführt.");
    } catch (e) { statusFehler(k.name + ": " + String((e && e.message) || e)); }
}
function ausfuehren(k) {
    if (k.typ === "befehl") return befehlAusfuehren(k);
    try {
        const { app, ScriptLanguage } = indesign();
        const pfad = literal(k.pfad);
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

// ------------------------------------------------- Befehle, Tasten, Vorschläge
// Alle Menübefehle außer den Skripten (die kommen über ihren Pfad in die Liste).
function befehleLaden() {
    if (befehle) return befehle;
    const { app, ScriptLanguage } = indesign();
    const roh = String(app.doScript(
        'var m=app.menuActions.everyItem(),n=m.name,i=m.id,a=m.area,z=[];' +
        'for(var k=0;k<n.length;k++){if(!/^(Skript|Script)/.test(a[k]))z.push(i[k]+"\\t"+a[k]+"\\t"+n[k]);}z.join("\\n")',
        ScriptLanguage.JAVASCRIPT) || "");
    befehle = roh.split("\n").map(z => z.split("\t")).filter(t => t.length === 3)
                 .map(t => ({ id: Number(t[0]), bereich: t[1], name: t[2] }));
    return befehle;
}
// Jedes Wort muss in Bereich oder Name vorkommen; Menüeinträge zuerst.
function befehleSuchen(eingabe) {
    const worte = String(eingabe).toLowerCase().split(/\s+/).filter(Boolean);
    if (!worte.length) return [];
    const rang = b => (b.name.toLowerCase().indexOf(worte[0]) === 0 ? 0 : 2) + (b.bereich.indexOf("Menü") >= 0 ? 0 : 1);
    return befehleLaden()
        .filter(b => { const t = (b.bereich + " " + b.name).toLowerCase(); return worte.every(w => t.indexOf(w) >= 0); })
        .sort((a, b) => rang(a) - rang(b));
}
function befehlWaehlen(k, b) {
    if (k.name === "Neuer Befehl" || k.name === k.orig) k.name = b.name;
    k.befehl = b.id; k.bereich = b.bereich; k.orig = b.name;
    speichern(); zeichnen();
    status("„" + b.name + "“ zugewiesen.");
}
function trefferZeigen(k, eingabe, kasten) {
    while (kasten.firstChild) kasten.removeChild(kasten.firstChild);
    let gefunden;
    try { gefunden = befehleSuchen(eingabe); }
    catch (e) { kasten.appendChild(hinweis("Befehle nicht lesbar: " + e)); return; }
    gefunden.slice(0, MAX_TREFFER).forEach(b => {
        kasten.appendChild(knopfBauen(b.name + "  ·  " + b.bereich, "treffer", b.bereich + " ▸ " + b.name, () => befehlWaehlen(k, b)));
    });
    if (String(eingabe).trim() && !gefunden.length) kasten.appendChild(hinweis("Kein Befehl gefunden."));
    if (gefunden.length > MAX_TREFFER) kasten.appendChild(hinweis((gefunden.length - MAX_TREFFER) + " weitere — genauer suchen."));
}
async function befehlAnlegen() {
    const k = befehl({});
    baum.push(k); farbWahl = null;
    speichern(); status("Befehl suchen und anklicken.");
    await fremdTastenHolen();
    bearbeitet = k; zeichnen();
    try { const f = document.querySelector(".suchbefehl"); if (f) { f.focus(); f.scrollIntoView(); } } catch (e) {}
}
async function fremdTastenLesen() {
    const f = {};
    (await mitKern("dwbBelegt(" + PANEL + ")")).split("\n").forEach(z => {
        const t = z.split("\t");
        if (t.length === 3) f[t[0]] = { panel: t[1], name: t[2] };
    });
    fremdTasten = f;
}
// Vor dem Öffnen lesen und erst dann zeichnen: ein späteres Neuzeichnen nähme dem Suchfeld den Cursor.
async function fremdTastenHolen() {
    try { await fremdTastenLesen(); } catch (e) { statusFehler("Tasten der anderen Panels: " + e); }
}
async function kastenOeffnen(k) {
    farbWahl = null;
    if (bearbeitet === k) { bearbeitet = null; zeichnen(); return; }
    await fremdTastenHolen();
    bearbeitet = k; zeichnen();
}
function tasteSetzen(k, n) {
    const fremd = fremdTasten[n];
    if (fremd) { statusFehler("Taste " + n + " ist in Panel " + fremd.panel + " belegt („" + fremd.name + "“)."); return; }
    alleEintraege(baum).forEach(x => { if (x !== k && x.taste === n) x.taste = 0; });
    k.taste = n;
    speichern(); zeichnen();
}
async function dateiWechseln(k) {
    try {
        let wahl = await dateisystem().getFileForOpening({ types: ENDUNG_WAHL });
        if (Array.isArray(wahl)) wahl = wahl[0];
        if (!wahl) return;
        k.pfad = wahl.nativePath;
        await speichern(); zeichnen();
    } catch (e) { statusFehler("Datei wählen: " + e); }
}
// Legt die fertigen Ordner an oder füllt auf, was in ihnen fehlt; nichts wird ersetzt oder entfernt.
async function vorschlaege(nur) {
    const dran = VORSCHLAEGE.filter(v => !nur || v[0] === nur).map(v => {
        const o = baum.find(k => k.typ === "ordner" && k.name === v[0]);
        const da = o ? o.kinder : [];
        return { name: v[0], ordner: o, fehlt: v[1].filter(b => !da.some(k => k.befehl === b[0])),
                 hoehe: v[0] === "Rahmen" && !da.some(k => /Hoehe-automatisch/.test(k.pfad)) };
    }).filter(x => x.fehlt.length || x.hoehe);
    if (!dran.length) { status(nur ? "„" + nur + "“ ist schon vollständig." : "Die Vorschläge sind schon angelegt."); return; }
    try {
        const ids = [].concat(...dran.map(x => x.fehlt.map(b => b[0])));
        const info = {};
        let hoehe = "";
        (await mitKern("dwbVorschlaege([" + ids.join(",") + "])")).split("\n").forEach(z => {
            const t = z.split("\t");
            if (t[0] === "skript") hoehe = t[1];
            else info[t[0]] = t;
        });
        dran.forEach(x => {
            const neu = x.fehlt.filter(b => info[b[0]]).map(b =>
                befehl({ name: b[1], befehl: b[0], bereich: info[b[0]][1], orig: info[b[0]][2], symbol: b[2], farbe: b[3] }));
            if (x.hoehe && hoehe) neu.splice(x.ordner ? neu.length : 1, 0, skript(hoehe, "Höhe wächst mit", "#2F6FED", { symbol: "waechst" }));
            if (x.ordner) { x.ordner.kinder.push(...neu); x.ordner.offen = true; }
            else baum.push(ordner(x.name, neu));
        });
        await speichern(); zeichnen();
        if (!hoehe && dran.some(x => x.hoehe)) statusFehler("„Höhe wächst mit“ fehlt im Skriptbedienfeld — installieren.command erneut ausführen.");
        else status("Angelegt: " + dran.map(x => x.name).join(", "));
    } catch (e) { statusFehler("Vorschläge: " + e); }
}

// ------------------------------------------------------------------- Presets
// Eine Datei für alle Panels: { dwbPreset: 1, panels: { "1": { ansicht, baum }, … } }.
// Eine einzelne Liste (skripte.json, Sicherung) lässt sich ebenfalls laden, dann in dieses Panel.
async function presetSpeichern() {
    if (!speichernOK) { statusFehler("Die Liste dieses Panels ist beschädigt, nichts gespeichert."); return; }
    try {
        const panels = {};
        let inhalt = false;
        for (let n = 1; n <= PANELS; n++) {
            let teil = { ansicht: ansicht, baum: ordnerKopie(baum) };
            if (n !== PANEL) {
                const text = await mitKern("dwbLies(" + n + ")");
                try { teil = text ? JSON.parse(text) : { baum: [] }; } catch (e) { teil = null; }
                if (!teil || !Array.isArray(teil.baum)) { statusFehler("Panel " + n + " ist nicht lesbar, nichts gespeichert."); return; }
            }
            inhalt = inhalt || teil.baum.length > 0;
            panels[n] = { version: 4, ansicht: ansichtLesen(teil.ansicht), baum: teil.baum };
        }
        if (!inhalt) { status("Noch nichts zu speichern."); return; }
        const datei = await dateisystem().getFileForSaving("Skripte-Preset.json", { types: ["json"] });
        if (!datei) return;
        await datei.write(JSON.stringify({ dwbPreset: 1, panels: panels }, null, 1));
        status("Preset gespeichert: " + datei.name);
    } catch (e) { statusFehler("Preset speichern: " + e); }
}
// Prüft alles, bevor etwas ersetzt wird. Ergebnis: [[Panelnummer, Teil], …]
function presetTeile(text) {
    let j = null;
    try { j = JSON.parse(String(text).replace(/^\uFEFF/, "")); } catch (e) {}
    const teile = j && j.panels ? j.panels : j && Array.isArray(j.baum) ? { [PANEL]: j } : {};
    const nummern = Object.keys(teile).map(Number).filter(n => n >= 1 && n <= PANELS);
    if (!nummern.length || !nummern.every(n => teile[n] && Array.isArray(teile[n].baum) && !(teile[n].version > 4)))
        throw new Error("Das ist kein Preset von „Skripte dwb“ (oder eines aus einer neueren Version).");
    return nummern.map(n => [n, teile[n]]);
}
function ladenKnopf() { const e = document.getElementById("presetLaden"); if (e) e.textContent = ladenBitte ? "wirklich?" : "Preset laden"; }
// Zweimal klicken: Laden ersetzt die Knöpfe. Der alte Stand bleibt als skripte.vor-laden.json.
async function presetLaden() {
    if (!ladenBitte) {
        ladenBitte = true; ladenKnopf();
        setTimeout(() => { ladenBitte = false; ladenKnopf(); }, 3500);
        status("Ein Preset ersetzt die Knöpfe aller Panels — nochmal klicken.");
        return;
    }
    ladenBitte = false; ladenKnopf();
    try {
        let datei = await dateisystem().getFileForOpening({ types: ["json"] });
        if (Array.isArray(datei)) datei = datei[0];
        if (!datei) return;
        const text = String(await datei.read());
        const teile = presetTeile(text);
        // Andere Panels: Datei schreiben, sie merken die Änderung selbst.
        for (const [n, teil] of teile) {
            if (n === PANEL) continue;
            const inhalt = JSON.stringify({ version: 4, gesperrt: true, ansicht: ansichtLesen(teil.ansicht), baum: ordnerKopie(normalisieren(teil.baum)) }, null, 1);
            const meldung = await mitKern("dwbSchreibe(" + n + ", " + literal(inhalt) + ")");
            if (meldung) throw new Error("Panel " + n + ": " + meldung);
        }
        const eigen = teile.find(t => t[0] === PANEL);
        if (eigen) {
            await schreibKette;
            const ord = await datenOrdner();
            let alt = null;
            try { alt = await (await ord.getEntry(DATEI)).read(); } catch (e) { /* noch keine Datei */ }
            if (alt !== null) await (await ord.createFile(SICHERUNG_LADEN, { overwrite: true })).write(alt);
            baum = normalisieren(eigen[1].baum); ansicht = ansichtLesen(eigen[1].ansicht);
            tastenBereinigen();
            // Eine einzelne Liste kennt die anderen Panels nicht: deren Tasten behalten Vorrang.
            if (text.indexOf('"panels"') < 0) { await fremdTastenLesen(); alleEintraege(baum).forEach(k => { if (fremdTasten[k.taste]) k.taste = 0; }); }
            bearbeitet = null; farbWahl = null; entfernBitte = null; symbolThema = null;
            speichernOK = true;
            await speichern(); ansichtAnzeigen(); zeichnen();
        }
        status("Preset geladen (Panel " + teile.map(t => t[0]).join(", ") + ").");
    } catch (e) { statusFehler("Preset laden: " + ((e && e.message) || e)); }
}
// Ein anderes Panel kann hier ein Preset abgelegt haben: dann neu laden.
async function aussenPruefen() {
    if (pruefeGerade) return;
    pruefeGerade = true;
    try {
        const kette = schreibKette;
        await kette;
        const text = String(await (await (await datenOrdner()).getEntry(DATEI)).read());
        if (kette === schreibKette && text !== dateiStand) { ziehenAbbruch(); await laden(); sperreAnzeigen(); zeichnen(); status("Preset übernommen."); }
    } catch (e) { /* noch keine Datei */ }
    pruefeGerade = false;
}

function ansichtWeiter(feld) {
    if (feld === "spalten") ansicht.spalten = ansicht.spalten % 6 + 1;
    else {
        const namen = Object.keys(feld === "art" ? ANSICHTEN : GROESSEN);
        ansicht[feld] = namen[(namen.indexOf(ansicht[feld]) + 1) % namen.length];
    }
    ansichtAnzeigen(); speichern();
    status("Ansicht gilt im gesperrten Zustand.");
}
function ansichtAnzeigen() {
    const setze = (id, text) => { const e = document.getElementById(id); if (e) e.textContent = text; };
    setze("artWahl", ANSICHTEN[ansicht.art]);
    setze("spaltenWahl", ansicht.spalten + (ansicht.spalten === 1 ? " Spalte" : " Spalten"));
    setze("groesseWahl", GROESSEN[ansicht.groesse]);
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
function hinweis(text) {
    const h = document.createElement("div"); h.className = "hinweis"; h.textContent = text; return h;
}
function textBauen(klasse, text) {
    const e = document.createElement("span"); e.className = klasse; e.textContent = text; return e;
}
// Auf farbigem Knopf passend zur Schriftfarbe; sonst beide Fassungen, das CSS zeigt je nach Oberfläche eine.
function symbolBild(symbol, farbe) {
    if (!symbol) return null;
    const huelle = document.createElement("span"); huelle.className = "bild";
    const fassungen = farbe ? [[tinte(farbe) === "#ffffff" ? "" : "_d", ""]] : [["", "weiss"], ["_d", "dunkel"]];
    fassungen.forEach(f => {
        const i = document.createElement("img");
        i.src = "symbole/" + symbol + f[0] + ".png"; i.className = f[1]; i.setAttribute("alt", "");
        huelle.appendChild(i);
    });
    return huelle;
}
function beschreibung(k) {
    const wo = k.typ === "befehl" ? (k.befehl ? k.bereich + " ▸ " + k.orig : "noch kein Befehl gewählt") : k.pfad;
    return k.name + "\n" + wo + (k.taste ? "\nTaste " + k.taste : "");
}
function kurzzeichen(k) { return k.kurz || (k.taste ? "T" + k.taste : ""); }
// Inhalt eines Knopfes im gesperrten Zustand: Symbol, Name, Tastenkürzel
function fuellen(knopf, k, mitName) {
    const bild = symbolBild(k.symbol, k.farbe);
    if (bild) knopf.appendChild(bild);
    if (mitName || !bild) knopf.appendChild(textBauen("name", k.name));
    if (kurzzeichen(k)) knopf.appendChild(textBauen("kurz", kurzzeichen(k)));
    knopf.setAttribute("aria-label", k.name);
    faerben(knopf, k);
}
function kachelBauen(k) {
    const zelle = document.createElement("div"); zelle.className = "zelle";
    zelle.style.width = zelle.style.flexBasis = (Math.floor(10000 / ansicht.spalten) / 100) + "%";
    const b = knopfBauen("", "kachel " + ansicht.groesse, beschreibung(k), () => ausfuehren(k));
    fuellen(b, k, ansicht.art === "kachel");
    zelle.appendChild(b);
    return zelle;
}
// Geschwister zeichnen: gesperrt und nicht als Liste stehen Einträge als Kacheln nebeneinander.
function kinderZeichnen(knoten, tiefe, liste, q) {
    const kacheln = gesperrt && ansicht.art !== "liste";
    let gitter = null;
    knoten.forEach(k => {
        if (!kacheln || k.typ === "ordner") { gitter = null; knotenZeichnen(k, tiefe, liste, q); return; }
        if (q && !treffer(k, q)) return;
        if (!gitter) {
            gitter = document.createElement("div"); gitter.className = "gitter";
            gitter.style.paddingLeft = (tiefe * 12) + "px"; liste.appendChild(gitter);
        }
        const zelle = kachelBauen(k);
        gitter.appendChild(zelle); zeilen.push({ el: zelle, k: k });
    });
}
// Einstellungen eines Knopfes: Funktion, Symbol, Taste, Kürzel
function einstellKasten(k, tiefe) {
    const e = document.createElement("div"); e.className = "kasten"; e.style.marginLeft = (tiefe * 12 + 18) + "px";
    const reihe = () => { const d = document.createElement("div"); d.className = "wahlreihe"; e.appendChild(d); return d; };
    const wahl = (text, titel, an, aktion) => knopfBauen(text, "wahl" + (an ? " aktiv" : ""), titel, aktion);

    if (k.typ === "befehl") {
        e.appendChild(hinweis(k.befehl ? "Befehl: " + k.bereich + " ▸ " + k.orig : "Noch kein Befehl gewählt."));
        const erg = document.createElement("div");
        const such = feldBauen("", "Befehl suchen, z. B. Rahmen Inhalt", () => {});
        such.classList.add("suchbefehl");
        such.addEventListener("input", () => { clearTimeout(suchTakt); suchTakt = setTimeout(() => trefferZeigen(k, such.value, erg), 250); });
        e.appendChild(such); e.appendChild(erg);
    } else {
        e.appendChild(hinweis(k.pfad));
        reihe().appendChild(wahl("Andere Datei wählen", "", false, () => dateiWechseln(k)));
    }

    e.appendChild(hinweis("Symbol"));
    // Immer nur ein Thema zeigen: zuerst das des gewählten Symbols
    const gruppe = SYMBOL_GRUPPEN.find(g => symbolThema && symbolThema.k === k && g[0] === symbolThema.name)
                || SYMBOL_GRUPPEN.find(g => g[1].some(s => s[0] === k.symbol)) || SYMBOL_GRUPPEN[0];
    const themen = reihe();
    SYMBOL_GRUPPEN.forEach(g => themen.appendChild(wahl(g[0], "Symbole: " + g[0], g === gruppe,
        () => { symbolThema = { k: k, name: g[0] }; zeichnen(); })));
    const symbole = reihe();
    gruppe[1].forEach(s => {
        const b = wahl("", s[1], k.symbol === s[0], () => { k.symbol = s[0]; speichern(); zeichnen(); });
        b.appendChild(symbolBild(s[0], "")); symbole.appendChild(b);
    });
    symbole.appendChild(wahl("ohne", "Kein Symbol", !k.symbol, () => { k.symbol = ""; speichern(); zeichnen(); }));

    e.appendChild(hinweis("Taste (Skript „Taste 1“ bis „Taste 12“)"));
    const tasten = reihe(), alle = alleEintraege(baum);
    for (let n = 1; n <= TASTEN; n++) {
        const inhaber = alle.find(x => x.taste === n), fremd = fremdTasten[n];
        const titel = fremd ? "Belegt in Panel " + fremd.panel + " von „" + fremd.name + "“"
                    : inhaber && inhaber !== k ? "Belegt von „" + inhaber.name + "“" : "Taste " + n;
        const b = wahl(String(n), titel, k.taste === n, () => tasteSetzen(k, n));
        if (fremd || (inhaber && inhaber !== k)) b.classList.add("belegt");
        tasten.appendChild(b);
    }
    tasten.appendChild(wahl("keine", "Keine Taste", !k.taste, () => tasteSetzen(k, 0)));

    e.appendChild(hinweis("Kürzel auf dem Knopf (nur Anzeige, legt keine Taste fest)"));
    e.appendChild(feldBauen(k.kurz, "z. B. ⌃⌥1", w => { k.kurz = w.trim().slice(0, 12); speichern(); }));
    reihe().appendChild(wahl("Fertig", "", false, () => { bearbeitet = null; zeichnen(); }));
    return e;
}
function feldBauen(wert, platzhalter, fn) {
    const f = document.createElement("input");
    f.type = "text"; f.className = "eingabe"; f.value = wert; f.setAttribute("placeholder", platzhalter);
    // Auch beim Tippen übernehmen: Ein Klick auf einen Knopf nimmt dem Feld in UXP nicht den Fokus, „change“ bleibt dann aus.
    f.addEventListener("input", () => fn(f.value));
    f.addEventListener("change", () => fn(f.value));
    return f;
}
function treffer(k, q) {
    if (k.typ !== "ordner") return (k.name + " " + (k.pfad || k.bereich + " " + k.orig)).toLowerCase().indexOf(q) >= 0;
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
function zaehleSkripte(k) { return alleEintraege(k.kinder).length; }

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
        const sb = knopfBauen("", "skript", beschreibung(k), () => ausfuehren(k));
        fuellen(sb, k, true); z.appendChild(sb);
    } else {
        z.appendChild(feldBauen(k.name, "Name", w => { k.name = w.replace(/^\s+|\s+$/g, "") || (k.typ === "befehl" ? k.orig || "Befehl" : nameAusPfad(k.pfad)); speichern(); }));
    }
    if (!gesperrt && !q) {
        if (k.typ !== "ordner") {
            z.appendChild(knopfBauen("✎", "mini" + (bearbeitet === k ? " aktiv" : ""), "Funktion, Symbol und Taste",
                                     () => kastenOeffnen(k)));
        }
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
    if (bearbeitet === k && !gesperrt && !q) liste.appendChild(einstellKasten(k, tiefe));
    zeilen.push({ el: z, k: k });
    if (k.typ === "ordner" && offen) kinderZeichnen(k.kinder, tiefe + 1, liste, q);
}

function zeichnen() {
    const liste = document.getElementById("liste");
    if (!liste) return;
    while (liste.firstChild) liste.removeChild(liste.firstChild);
    zeilen = [];
    const q = filterText.toLowerCase();
    if (!baum.length) {
        const h = document.createElement("div"); h.className = "leer";
        h.textContent = "Noch nichts hinterlegt. Oben „Gesperrt“ anklicken zum Entsperren, dann „+ Skript“, „+ Befehl“, „Vorschläge“ oder „Einlesen“.";
        liste.appendChild(h); return;
    }
    kinderZeichnen(baum, 0, liste, q);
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
    ["ansichtLeiste", "presetLeiste"].forEach(id => { const e = document.getElementById(id); if (e) e.style.display = gesperrt ? "none" : "flex"; });
    const v = document.getElementById("vorschlagLeiste");
    if (v && gesperrt) v.style.display = "none";
    ansichtAnzeigen();
}
function sperreUmschalten() {
    ziehenAbbruch(); entfernBitte = null; farbWahl = null; bearbeitet = null;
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
    hoeheSetzen(); helligkeitUebernehmen(); aussenPruefen();
    if (Date.now() >= statusHaltBis) statusSchreiben("Knöpfe: " + alleEintraege(baum).length + (gesperrt ? "" : " · entsperrt"), false);
}
function taktStarten() { if (!takt) { takt = setInterval(taktSchlag, 1500); taktSchlag(); } }
function taktStoppen() { if (takt) { clearInterval(takt); takt = null; } }

let verdrahtet = false;
function verdrahten() {
    if (verdrahtet) return;
    const ids = ["sperre", "addDatei", "addGruppe", "einlesen", "filter",
                 "addBefehl", "vorschlag", "artWahl", "spaltenWahl", "groesseWahl",
                 "presetSpeichern", "presetLaden", "vorschlagLeiste"].map(i => document.getElementById(i));
    if (ids.some(e => !e)) return;
    verdrahtet = true;
    const an = (el, fn) => { el.addEventListener("click", fn); el.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); fn(); } }); };
    an(ids[0], sperreUmschalten); an(ids[1], dateienHinzufuegen); an(ids[2], ordnerAnlegen); an(ids[3], ordnerEinlesen);
    an(ids[5], befehlAnlegen); an(ids[10], presetSpeichern); an(ids[11], presetLaden);
    an(ids[6], () => { ids[12].style.display = ids[12].style.display === "none" ? "flex" : "none"; });
    VORSCHLAEGE.map(v => v[0]).concat("Alle").forEach(n => ids[12].appendChild(knopfBauen(n, "vorschlag",
        n === "Alle" ? "Alle fehlenden Ordner anlegen" : "Ordner „" + n + "“ anlegen", () => vorschlaege(n === "Alle" ? "" : n))));
    an(ids[7], () => ansichtWeiter("art")); an(ids[8], () => ansichtWeiter("spalten")); an(ids[9], () => ansichtWeiter("groesse"));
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
            ["dwbSkripte" + (PANEL > 1 ? PANEL : "")]: {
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
