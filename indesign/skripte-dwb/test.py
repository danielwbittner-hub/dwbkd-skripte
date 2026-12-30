#!/usr/bin/env python3
"""Test des Bedienfelds außerhalb von InDesign: echtes index.html/index.js in
Chrome, InDesign und das UXP-Dateisystem sind Attrappen.

    python3 test.py              prüfen
    python3 test.py bild x.png   Bildschirmfoto der Kacheln
    python3 test.py kasten x.png Bildschirmfoto mit offenem Einstellkasten
"""
import json, os, pathlib, re, subprocess, sys, tempfile

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
HIER = pathlib.Path(__file__).resolve().parent
PANEL = HIER / "Skripte dwb"
KERN = (PANEL / "tasten" / "tasten-kern.jsxinc").read_text(encoding="utf-8-sig")
KERN_JS = json.dumps(KERN).replace("</", "<\\/")      # als JS-Zeichenkette in die Testseite

ATTRAPPE = r"""
// Eine Platte für beide Seiten: Bedienfeld (UXP) und tasten-kern (ExtendScript).
const WURZEL = "/u/Adobe/UXP/PluginsStorage/IDSN/22/External/";
const EIGEN = WURZEL + "de.dwb.skripte/PluginData/";
const ANDERES = n => WURZEL + "de.dwb.skripte" + n + "/PluginData/skripte.json";
const DISK = {}, AUFRUFE = [];
const DATEN = new Proxy({}, { get: (_, n) => DISK[EIGEN + n], set: (_, n, v) => (DISK[EIGEN + n] = v, true) });
const ALT = JSON.stringify({version:3, gesperrt:false, baum:[{typ:"ordner", name:"Alt", offen:true, farbe:"",
  kinder:[{typ:"skript", name:"Prüfer", pfad:"/x/pruefer.jsx", farbe:"#2FA84F"}]}]});
DATEN["skripte.json"] = ALT;
let WAHL_OEFFNEN = null, GESPEICHERT = null;      // Antworten der Dateidialoge
const datei = n => ({ read: async () => DATEN[n], write: async t => { DATEN[n] = t; } });
const ordnerAttrappe = { getEntry: async n => { if (DATEN[n] === undefined) throw new Error("fehlt"); return datei(n); }, createFile: async n => datei(n) };
const ordnerMit = (name, inhalt) => ({ getEntry: async n => { if (n !== name) throw new Error("fehlt: " + n); return inhalt; } });
const EsDatei = p => ({ fsName: p, get exists() { return DISK[p] !== undefined; }, open(m) { return m === "w" || this.exists; },
  read: () => DISK[p], write: t => { DISK[p] = t; return true; }, close() {}, copy: z => { DISK[z] = DISK[p]; return true; } });
const EsOrdner = p => ({ fsName: p.replace(/\/$/, ""), exists: true, create: () => true });
EsOrdner.userData = "/u";
const esApp = { version: "22.0.1", documents: [], menuActions: { itemByID: () => ({ isValid: false }), everyItem: () => ({ name: [], area: [], id: [] }) } };
const FIT = "Objekt-Menü:Anpassen";
const LISTE = ["11291\t" + FIT + "\tRahmen an Inhalt anpassen", "11347\t" + FIT + "\tRahmen proportional füllen"]
  .concat(Array.from({length:100}, (_, i) => (500 + i) + "\tText\tProbe " + i));
const app = { generalPreferences:{uiBrightnessPreference:0.5}, insertLabel(){}, extractLabel(){ return ""; },
  doScript(code) {
    AUFRUFE.push(code);
    const i = code.lastIndexOf("\n;"), aufruf = i < 0 ? "" : code.slice(i + 2);
    // Tasten, Presets und Belegung laufen im echten tasten-kern.
    if (/^dwb(Lies|Schreibe|Belegt|Taste)\(/.test(aufruf))
      return new Function("File", "Folder", "app", "$", "alert", code.slice(0, i) + "\nreturn " + aufruf)(EsDatei, EsOrdner, esApp, { global: { dwbProbelauf: true } }, () => {});
    if (!aufruf && code.indexOf("menuActions.everyItem") >= 0) return LISTE.join("\n");
    const v = code.match(/;dwbVorschlaege\(\[([\d,]+)\]\);$/);
    if (v) return v[1].split(",").map(i => i + "\t" + FIT + "\tBefehl " + i).concat("skript\t/s/Tasten dwb/Hoehe-automatisch.jsx").join("\n");
    return "";
  } };
window.require = m => m === "uxp"
  ? { entrypoints:{ setup(){} }, storage:{ localFileSystem:{ getDataFolder: async () => ordnerAttrappe,
        getFileForOpening: async () => WAHL_OEFFNEN === null ? null : { read: async () => WAHL_OEFFNEN },
        getFileForSaving: async () => ({ name: "p.json", write: async t => { GESPEICHERT = t; } }),
        getPluginFolder: async () => ordnerMit("tasten", ordnerMit("tasten-kern.jsxinc", { read: async () => "\uFEFF" + KERNTEXT })) } } }
  : { app: app, ScriptLanguage:{ JAVASCRIPT:"js" } };
"""

PRUEFUNG = r"""
const warte = ms => new Promise(r => setTimeout(r, ms));
const klick = e => e.dispatchEvent(new Event("click"));
const fehler = [];
const pruefe = (bedingung, was) => { if (!bedingung) fehler.push(was); };
const finde = name => alleEintraege(baum).find(k => k.name === name);

(async () => {
  try {
    await start();
    pruefe(alleEintraege(baum).length === 1 && finde("Prüfer").farbe === "#2FA84F", "alte Liste lädt");
    pruefe(DATEN["skripte.v3.json"] === ALT, "Sicherung der alten Liste");

    const anlegen = async name => { klick([...document.querySelectorAll("#vorschlagLeiste .knopf")].find(b => b.textContent === name)); await warte(50); };
    klick(document.getElementById("vorschlag"));
    pruefe(document.querySelectorAll("#vorschlagLeiste .knopf").length === 4 && document.getElementById("vorschlagLeiste").style.display === "flex", "Vorschläge aufgeklappt");
    await anlegen("Alle");
    const rahmen = baum.find(k => k.name === "Rahmen");
    pruefe(rahmen && rahmen.kinder.map(k => k.name).join() === "Rahmen an Text,Höhe wächst mit,Bild füllt,Bild passt,Zentrieren", "Vorschläge");
    pruefe(baum.map(k => k.name).join() === "Alt,Rahmen,Ausrichten,Objekt", "drei Vorschlag-Ordner");
    const richten = baum.find(k => k.name === "Ausrichten").kinder;
    pruefe(richten.map(k => k.befehl).join() === "11333,11334,11335,11336,11337,11338,11346,11345" && richten.every(k => k.symbol), "Ausrichten in Reihenfolge, mit Symbol");
    await anlegen("Alle");
    pruefe(baum.length === 4, "Vorschläge nur einmal");
    baum.splice(2, 1); await anlegen("Ausrichten");
    pruefe(baum.map(k => k.name).join() === "Alt,Rahmen,Objekt,Ausrichten", "nur der gewählte Ordner kommt dazu");
    const voll = baum.find(k => k.name === "Ausrichten"), eigener = voll.kinder[6];
    voll.kinder.splice(0, 8, eigener); await anlegen("Ausrichten");
    pruefe(baum.length === 4 && voll.kinder.length === 8 && voll.kinder[0] === eigener && new Set(voll.kinder.map(k => k.befehl)).size === 8, "vorhandener Ordner wird aufgefüllt, nichts doppelt");
    for (const s of SYMBOLE) for (const e of ["", "_d"]) {
        const da = await new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = "symbole/" + s + e + ".png"; });
        pruefe(da, "Symbolbild fehlt: " + s + e);
    }
    pruefe(new Set(SYMBOLE).size === SYMBOLE.length, "Symbolnamen doppelt");

    klick(document.getElementById("addBefehl")); await warte(50);
    const neu = bearbeitet, such = document.querySelector(".suchbefehl");
    pruefe(neu && neu.typ === "befehl" && such, "neuer Befehl öffnet Suche");
    await warte(100);
    pruefe(document.activeElement === document.querySelector(".suchbefehl") && document.activeElement === such, "Cursor bleibt im Suchfeld");
    such.value = "probe"; such.dispatchEvent(new Event("input")); await warte(400);
    pruefe(document.querySelectorAll(".treffer").length === 40, "Treffer gedeckelt");
    const nochmal = document.querySelector(".suchbefehl");
    nochmal.value = "inhalt rahmen"; nochmal.dispatchEvent(new Event("input")); await warte(400);
    pruefe(document.querySelectorAll(".treffer").length === 1, "Suche über mehrere Wörter");
    klick(document.querySelector(".treffer"));
    pruefe(neu.befehl === 11291 && neu.bereich === FIT && neu.name === "Rahmen an Inhalt anpassen", "Befehl zugewiesen");

    klick(document.querySelector('.kasten .wahl[title="Symbole: Sonstiges"]'));
    klick(document.querySelector('.kasten .wahl[title="Stern"]'));
    pruefe(neu.symbol === "stern", "Symbol gewählt");
    tasteSetzen(finde("Prüfer"), 1); tasteSetzen(neu, 1);
    pruefe(neu.taste === 1 && finde("Prüfer").taste === 0, "jede Taste nur einmal");
    const feld = document.querySelector('.kasten input[placeholder="z. B. ⌃⌥1"]');
    feld.value = "⌃⌥1"; feld.dispatchEvent(new Event("input"));  // UXP: kein „change“ beim Klick auf „Fertig“

    await speichern(); await laden();
    const wieder = finde("Rahmen an Inhalt anpassen");
    pruefe(wieder && wieder.befehl === 11291 && wieder.taste === 1 && wieder.symbol === "stern" && wieder.kurz === "⌃⌥1", "Speichern und Laden");
    pruefe(JSON.parse(DATEN["skripte.json"]).version === 4 && DATEN["skripte.v3.json"] === ALT, "Version 4, Sicherung bleibt");

    klick(document.getElementById("artWahl")); klick(document.getElementById("artWahl")); klick(document.getElementById("artWahl"));
    pruefe(ansicht.art === "kachel", "Ansicht im Kreis");
    zeichnen(); sperreUmschalten();
    pruefe(document.querySelectorAll(".kachel").length === alleEintraege(baum).length, "Kacheln");
    AUFRUFE.length = 0;
    klick(document.querySelector('.kachel[aria-label="Rahmen an Text"]')); await warte(50);
    pruefe(AUFRUFE.length === 1 && AUFRUFE[0].endsWith('\n;dwbBefehl(11291, "Objekt-Menü:Anpassen", "Befehl 11291");'), "Kachel löst Befehl aus");

    const j = JSON.parse(DATEN["skripte.json"]);
    j.baum.forEach(k => { if (k.typ === "befehl") k.taste = 2; });
    j.baum.push({typ:"befehl", name:"doppelt", befehl:11291, bereich:FIT, taste:2, symbol:"gibtsnicht"});
    DATEN["skripte.json"] = JSON.stringify(j); await laden();
    pruefe(alleEintraege(baum).filter(k => k.taste === 2).length === 1 && finde("doppelt").symbol === "", "kaputte Werte bereinigt");

    // Tasten gelten über alle Panels
    const stand = baumText => JSON.stringify({ version: 4, gesperrt: true, ansicht: { art: "symbol", spalten: 2, groesse: "klein" }, baum: baumText });
    DISK[ANDERES(2)] = stand([{ typ: "ordner", name: "O", kinder: [{ typ: "skript", name: "Fremd", pfad: "/x/a.jsx", taste: 3 }] }]);
    DISK["/x/a.jsx"] = "//";
    const einer = finde("doppelt");
    if (gesperrt) sperreUmschalten();
    bearbeitet = null; await kastenOeffnen(einer);
    pruefe(document.querySelector('.kasten .wahl.belegt[title="Belegt in Panel 2 von „Fremd“"]'), "Taste aus Panel 2 als belegt gezeigt");
    tasteSetzen(einer, 3);
    pruefe(einer.taste !== 3, "fremde Taste nicht vergeben");
    pruefe(await mitKern("dwbTaste(3)") === "PROBE Skript /x/a.jsx", "Taste findet Knopf in Panel 2");
    pruefe((await mitKern("dwbTaste(12)")).indexOf("noch nicht belegt") > 0, "freie Taste meldet sich");

    // Preset speichern: alle Panels mit Inhalt
    await speichern(); await presetSpeichern();
    const p = JSON.parse(GESPEICHERT);
    pruefe(p.dwbPreset === 1 && Object.keys(p.panels).join() === "1,2,3,4,5" && p.panels[2].baum[0].name === "O" && p.panels[1].baum.length === baum.length
           && p.panels[3].baum.length === 0, "Preset enthält alle Panels, auch die leeren");
    const ganzes = GESPEICHERT, knoepfe = alleEintraege(baum).length;
    speichernOK = false; GESPEICHERT = null; await presetSpeichern(); speichernOK = true;
    pruefe(GESPEICHERT === null, "beschädigte Liste wird nicht als Preset gesichert");

    // Laden: zweimal klicken; Abbruch und Unsinn ändern nichts
    const laden2 = async () => { await presetLaden(); await presetLaden(); };
    const vor = DATEN["skripte.json"], vor2 = DISK[ANDERES(2)];
    await presetLaden();
    pruefe(document.getElementById("presetLaden").textContent === "wirklich?", "erst nachfragen");
    await presetLaden();                                       // Dialog abgebrochen
    for (const unsinn of ["{kaputt", '{"version":5,"baum":[]}', '{"eintraege":[]}', '{"panels":{"1":{"baum":[]},"2":{"baum":7}}}']) {
      WAHL_OEFFNEN = unsinn; await laden2();
      pruefe(document.getElementById("status").classList.contains("fehler") && DATEN["skripte.json"] === vor && DISK[ANDERES(2)] === vor2, "abgelehnt: " + unsinn);
    }

    WAHL_OEFFNEN = JSON.stringify({ dwbPreset: 1, panels: {
      "1": { version: 4, ansicht: { art: "liste", spalten: 1, groesse: "gross" }, baum: [{ typ: "befehl", name: "Nur", befehl: 11291, taste: 3 }] },
      "2": { version: 4, baum: [{ typ: "befehl", name: "Zwei ⌃ „ä“", befehl: 11347 }] },
      "3": { version: 4, baum: [{ typ: "ordner", name: "Drei", kinder: [] }] } } });
    await laden2(); await warte(20);
    pruefe(alleEintraege(baum).length === 1 && finde("Nur").taste === 3 && ansicht.art === "liste", "eigenes Panel ersetzt");
    pruefe(DATEN["skripte.vor-laden.json"] === vor, "Sicherung vor dem Laden");
    pruefe(JSON.parse(DISK[ANDERES(2)]).baum[0].name === "Zwei ⌃ „ä“" && DISK[ANDERES(2).replace("skripte.json", "skripte.vor-laden.json")] === vor2, "Panel 2 ersetzt und gesichert");
    pruefe(JSON.parse(DISK[ANDERES(3)]).baum[0].name === "Drei", "Panel 3 angelegt");

    // Einzelne Liste: nur dieses Panel, fremde Tasten fallen weg
    DISK[ANDERES(2)] = stand([{ typ: "skript", name: "Fremd", pfad: "/x/a.jsx", taste: 5 }]);
    const zwei = DISK[ANDERES(2)];
    WAHL_OEFFNEN = JSON.stringify({ version: 4, baum: [{ typ: "befehl", name: "A", befehl: 11291, taste: 5 }, { typ: "befehl", name: "B", befehl: 11291, taste: 6 }] });
    await laden2();
    pruefe(finde("A").taste === 0 && finde("B").taste === 6 && DISK[ANDERES(2)] === zwei, "einzelne Liste geladen");

    // Rundlauf: ein gespeichertes Preset stellt alles her, auch die Leere von damals
    DISK[ANDERES(3)] = stand([{ typ: "befehl", name: "Später dazu", befehl: 11291 }]);
    const spaeter = DISK[ANDERES(3)];
    WAHL_OEFFNEN = ganzes; await laden2(); await warte(20);
    pruefe(alleEintraege(baum).length === knoepfe, "Panel 1 wieder wie gespeichert");
    pruefe(JSON.parse(DISK[ANDERES(3)]).baum.length === 0 && DISK[ANDERES(3).replace("skripte.json", "skripte.vor-laden.json")] === spaeter, "Panel 3 wieder leer, alter Stand gesichert");
    await laden2(); await warte(20);
    pruefe(DISK[ANDERES(3).replace("skripte.json", "skripte.vor-laden.json")] === spaeter, "zweites Laden überschreibt die Sicherung nicht");

    // Von einem anderen Panel geschrieben (mit BOM, wie ExtendScript)
    DATEN["skripte.json"] = "\uFEFF" + stand([{ typ: "befehl", name: "Von außen", befehl: 11291 }]);
    await aussenPruefen();
    pruefe(finde("Von außen") && gesperrt && ansicht.art === "symbol", "Änderung von außen übernommen");
  } catch (e) { fehler.push("Absturz: " + e.stack); }
  document.getElementById("ergebnis").textContent = fehler.length ? "FEHLER: " + fehler.join(" | ") : "ALLES OK";
})();
"""

BILD = r"""
(async () => {
  await start();
  klick: {
    await vorschlaege();
    const a = alleEintraege(baum).find(k => k.name === "Rahmen an Text"); tasteSetzen(a, 1); a.kurz = "⌃⌥1";
    if (MODUS === "bild") sperreUmschalten();
    else { document.getElementById("vorschlag").dispatchEvent(new Event("click")); bearbeitet = alleEintraege(baum).find(k => k.name === "Bild füllt"); zeichnen(); }
  }
})();
"""


def seite(pruefcode):
    html = (PANEL / "index.html").read_text(encoding="utf-8")
    html = html.replace("<head>", f'<head>\n<base href="{PANEL.as_uri()}/">\n<style>body{{background:#535353}} .wand{{right:auto;width:260px}}</style>', 1)
    return html.replace('<script src="index.js"></script>',
                        f'<pre id="ergebnis"></pre><script>const KERNTEXT={KERN_JS};{ATTRAPPE}</script><script src="index.js"></script><script>{pruefcode}</script>', 1)


def chrome(pfad, *args):
    return subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--allow-file-access-from-files",
                           "--virtual-time-budget=5000", *args, pfad.as_uri()],
                          capture_output=True, text=True, timeout=90).stdout


def installer_pruefen():
    """Installer in einem Wegwerf-Benutzerordner: je Panel ein Plugin mit eigener Kennung."""
    anzahl = {int(re.search(muster, (HIER / name).read_text(encoding="utf-8-sig")).group(1)) for name, muster in
              [("installieren.command", r"PANELS=(\d+)"), ("Skripte dwb/index.js", r"const PANELS = (\d+)"),
               ("Skripte dwb/tasten/tasten-kern.jsxinc", r"var DWB_PANELS = (\d+)")]}
    assert len(anzahl) == 1, f"Panel-Anzahl uneinig: {anzahl}"
    anzahl = anzahl.pop()
    with tempfile.TemporaryDirectory() as heim:
        for _ in range(2):                                     # zweiter Lauf: nichts doppelt
            subprocess.run(["bash", str(HIER / "installieren.command"), "--trotzdem"], check=True, timeout=120,
                           env={**os.environ, "HOME": heim}, capture_output=True)
        uxp = pathlib.Path(heim) / "Library/Application Support/Adobe/UXP"
        plugins = json.loads((uxp / "PluginsInfo/v1/ID.json").read_text(encoding="utf-8"))["plugins"]
        ordner = sorted(p.name for p in (uxp / "Plugins/External").iterdir())
        assert len(plugins) == len(ordner) == anzahl, (plugins, ordner)
        for n in range(1, anzahl + 1):
            nr = "" if n == 1 else str(n)
            eintrag = plugins[n - 1]
            ziel = uxp / "Plugins/External" / eintrag["path"].split("/")[-1]
            m = json.loads((ziel / "manifest.json").read_text(encoding="utf-8"))
            assert m["id"] == eintrag["pluginId"] == "de.dwb.skripte" + nr, m["id"]
            assert m["entrypoints"][0]["id"] == "dwbSkripte" + nr, m["entrypoints"]
            assert m["entrypoints"][0]["label"]["default"] == ("Skripte dwb " + nr).strip()
            assert (ziel / "panel.js").read_text(encoding="utf-8") == f"window.PANEL_NR = {n};\n"


with tempfile.TemporaryDirectory() as tmp:
    datei = pathlib.Path(tmp) / "test.html"
    if len(sys.argv) > 2:
        datei.write_text(seite(f'const MODUS="{sys.argv[1]}";' + BILD), encoding="utf-8")
        chrome(datei, "--hide-scrollbars", "--window-size=500,760", f"--screenshot={pathlib.Path(sys.argv[2]).resolve()}")
    else:
        installer_pruefen()
        datei.write_text(seite(PRUEFUNG), encoding="utf-8")
        m = re.search(r'<pre id="ergebnis">(.*?)</pre>', chrome(datei, "--dump-dom"), re.S)
        ergebnis = m.group(1) if m and m.group(1) else "FEHLER: keine Ausgabe"
        print(ergebnis)
        sys.exit(0 if ergebnis == "ALLES OK" else 1)
