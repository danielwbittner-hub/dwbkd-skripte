#!/usr/bin/env python3
"""Test des Bedienfelds außerhalb von InDesign: echtes index.html/index.js in
Chrome, InDesign und das UXP-Dateisystem sind Attrappen.

    python3 test.py              prüfen
    python3 test.py bild x.png   Bildschirmfoto der Kacheln
    python3 test.py kasten x.png Bildschirmfoto mit offenem Einstellkasten
"""
import pathlib, re, subprocess, sys, tempfile

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PANEL = pathlib.Path(__file__).resolve().parent / "Skripte dwb"

ATTRAPPE = r"""
const ALT = JSON.stringify({version:3, gesperrt:false, baum:[{typ:"ordner", name:"Alt", offen:true, farbe:"",
  kinder:[{typ:"skript", name:"Prüfer", pfad:"/x/pruefer.jsx", farbe:"#2FA84F"}]}]});
const DATEN = {"skripte.json": ALT}, AUFRUFE = [];
const datei = n => ({ read: async () => DATEN[n], write: async t => { DATEN[n] = t; } });
const ordnerAttrappe = { getEntry: async n => { if (!(n in DATEN)) throw new Error("fehlt"); return datei(n); }, createFile: async n => datei(n) };
const ordnerMit = (name, inhalt) => ({ getEntry: async n => { if (n !== name) throw new Error("fehlt: " + n); return inhalt; } });
const FIT = "Objekt-Menü:Anpassen";
const LISTE = ["11291\t" + FIT + "\tRahmen an Inhalt anpassen", "11347\t" + FIT + "\tRahmen proportional füllen"]
  .concat(Array.from({length:100}, (_, i) => (500 + i) + "\tText\tProbe " + i));
const app = { generalPreferences:{uiBrightnessPreference:0.5}, insertLabel(){}, extractLabel(){ return ""; },
  doScript(code) {
    AUFRUFE.push(code);
    if (code.indexOf("menuActions.everyItem") >= 0) return LISTE.join("\n");
    if (code.endsWith(";dwbVorschlaege();")) return [11291, 11347, 11293, 11294].map(i => i + "\t" + FIT + "\tBefehl " + i).concat("skript\t/s/Tasten dwb/Hoehe-automatisch.jsx").join("\n");
    return "";
  } };
window.require = m => m === "uxp"
  ? { entrypoints:{ setup(){} }, storage:{ localFileSystem:{ getDataFolder: async () => ordnerAttrappe,
        getPluginFolder: async () => ordnerMit("tasten", ordnerMit("tasten-kern.jsxinc", { read: async () => "\uFEFF//KERN" })) } } }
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

    klick(document.getElementById("vorschlag")); await warte(50);
    const rahmen = baum.find(k => k.name === "Rahmen");
    pruefe(rahmen && rahmen.kinder.map(k => k.name).join() === "Rahmen an Text,Höhe wächst mit,Bild füllt,Bild passt,Zentrieren", "Vorschläge");
    klick(document.getElementById("vorschlag")); await warte(50);
    pruefe(baum.filter(k => k.name === "Rahmen").length === 1, "Vorschläge nur einmal");

    klick(document.getElementById("addBefehl")); await warte(50);
    const neu = bearbeitet, such = document.querySelector(".suchbefehl");
    pruefe(neu && neu.typ === "befehl" && such, "neuer Befehl öffnet Suche");
    such.value = "probe"; such.dispatchEvent(new Event("input")); await warte(400);
    pruefe(document.querySelectorAll(".treffer").length === 40, "Treffer gedeckelt");
    const nochmal = document.querySelector(".suchbefehl");
    nochmal.value = "inhalt rahmen"; nochmal.dispatchEvent(new Event("input")); await warte(400);
    pruefe(document.querySelectorAll(".treffer").length === 1, "Suche über mehrere Wörter");
    klick(document.querySelector(".treffer"));
    pruefe(neu.befehl === 11291 && neu.bereich === FIT && neu.name === "Rahmen an Inhalt anpassen", "Befehl zugewiesen");

    klick(document.querySelector('.kasten .wahl[title="stern"]'));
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
    pruefe(AUFRUFE.length === 1 && AUFRUFE[0] === '//KERN\n;dwbBefehl(11291, "Objekt-Menü:Anpassen", "Befehl 11291");', "Kachel löst Befehl aus: " + AUFRUFE[0]);

    const j = JSON.parse(DATEN["skripte.json"]);
    j.baum.forEach(k => { if (k.typ === "befehl") k.taste = 2; });
    j.baum.push({typ:"befehl", name:"doppelt", befehl:11291, bereich:FIT, taste:2, symbol:"gibtsnicht"});
    DATEN["skripte.json"] = JSON.stringify(j); await laden();
    pruefe(alleEintraege(baum).filter(k => k.taste === 2).length === 1 && finde("doppelt").symbol === "", "kaputte Werte bereinigt");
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
    else { bearbeitet = alleEintraege(baum).find(k => k.name === "Bild füllt"); zeichnen(); }
  }
})();
"""


def seite(pruefcode):
    html = (PANEL / "index.html").read_text(encoding="utf-8")
    html = html.replace("<head>", f'<head>\n<base href="{PANEL.as_uri()}/">\n<style>body{{background:#535353}} .wand{{right:auto;width:260px}}</style>', 1)
    return html.replace('<script src="index.js"></script>',
                        f'<pre id="ergebnis"></pre><script>{ATTRAPPE}</script><script src="index.js"></script><script>{pruefcode}</script>', 1)


def chrome(pfad, *args):
    return subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--allow-file-access-from-files",
                           "--virtual-time-budget=5000", *args, pfad.as_uri()],
                          capture_output=True, text=True, timeout=90).stdout


with tempfile.TemporaryDirectory() as tmp:
    datei = pathlib.Path(tmp) / "test.html"
    if len(sys.argv) > 2:
        datei.write_text(seite(f'const MODUS="{sys.argv[1]}";' + BILD), encoding="utf-8")
        chrome(datei, "--hide-scrollbars", "--window-size=500,760", f"--screenshot={pathlib.Path(sys.argv[2]).resolve()}")
    else:
        datei.write_text(seite(PRUEFUNG), encoding="utf-8")
        m = re.search(r'<pre id="ergebnis">(.*?)</pre>', chrome(datei, "--dump-dom"), re.S)
        ergebnis = m.group(1) if m and m.group(1) else "FEHLER: keine Ausgabe"
        print(ergebnis)
        sys.exit(0 if ergebnis == "ALLES OK" else 1)
