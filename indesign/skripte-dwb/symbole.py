#!/usr/bin/env python3
"""Zeichnet die Symbole des Bedienfelds (40 x 40, weiß und dunkel) nach „Skripte dwb/symbole“.

Ein Eintrag je Symbol: SVG-Pfad im Raster 24 x 24. Nach „|“ folgt ein Teil, der ausgefüllt wird.
Neues Symbol: hier eintragen, in index.js bei SYMBOL_GRUPPEN nennen, dann  python3 symbole.py
"""
import base64, html, json, pathlib, re, subprocess, sys, tempfile

SYM = {
    # Ausrichten
    "links": "M4 3v18M7 6h13v4H7zM7 14h8v4H7z",
    "hmitte": "M12 3v3M12 10v4M12 18v3M5 6h14v4H5zM8 14h8v4H8z",
    "rechts": "M20 3v18M4 6h13v4H4zM9 14h8v4H9z",
    "oben": "M3 4h18M6 7h4v13H6zM14 7h4v8h-4z",
    "vmitte": "M3 12h3M10 12h4M18 12h3M6 5h4v14H6zM14 8h4v8h-4z",
    "unten": "M3 20h18M6 4h4v13H6zM14 9h4v8h-4z",
    # Abstand und Größe
    "verteilen_h": "M3 6h3v12H3zM10.5 6h3v12h-3zM18 6h3v12h-3z",
    "verteilen_v": "M6 3h12v3H6zM6 10.5h12v3H6zM6 18h12v3H6z",
    "abstand_h": "M9 9v6M15 9v6M9 12h6|M2 4h4v16H2zM18 4h4v16h-4z",
    "abstand_v": "M9 9h6M9 15h6M12 9v6|M4 2h16v4H4zM4 18h16v4H4z",
    "breite": "M3 5v14M21 5v14M6 12h12M9 9l-3 3 3 3M15 9l3 3-3 3",
    "hoehe": "M5 3h14M5 21h14M12 6v12M9 9l3-3 3 3M9 15l3 3 3-3",
    "lineal": "M3 8h18v8H3zM7 8v4M11 8v3M15 8v4",
    # Rahmen und Bild
    "rahmen": "M4 4h16v16H4zM8 9h8M8 12h8M8 15h5",
    "waechst": "M5 3h14M5 9h14M12 11v9M8 16l4 4 4-4",
    "fuellen": "M4 4h16v16H4zM4 17l5-6 4 4 3-3 4 5",
    "einpassen": "M3 3h18v18H3zM7 8h10v8H7z",
    "mitte": "M12 3v5M12 16v5M3 12h5M16 12h5M9 9h6v6H9z",
    "platzieren": "M4 9V4h16v16H4v-5M2 12h11M10 8.5l3.5 3.5-3.5 3.5",
    "verknuepfung": "M10 14a4 4 0 005.7 0l3-3A4 4 0 0013 5.3l-1.2 1.2M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1.2-1.2",
    "zuschneiden": "M6 2v16h16M2 6h16v16",
    # Objekt: ausgefüllt ist, was sich bewegt
    "gruppieren": "M3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4M7 7h7v7H7zM14 10h3v7h-7v-3",
    "gruppe_auf": "M3 3h8v8H3zM13 13h8v8h-8zM15 9l4-4M5 19l4-4",
    "vorne": "M9 15H4V4h11v5|M9 9h11v11H9z",
    "hinten": "M4 4h11v11H4z|M15 9h5v11H9v-5h6z",
    "sperren": "M6 11h12v10H6zM8 11V7a4 4 0 018 0v4M12 15v2",
    "entsperren": "M6 11h12v10H6zM8 11V7a4 4 0 017.6-1.7M12 15v2",
    "drehen_r": "M20 12a8 8 0 11-2.34-5.66M18 2.500v4.200h-4.200",
    "drehen_l": "M4 12a8 8 0 102.34-5.66M6 2.500v4.200h4.200",
    "spiegeln_h": "M12 2v20M9 7v11H3zM15 7v11h6z",
    "spiegeln_v": "M2 12h20M7 9h11V3zM7 15h11v6z",
    "duplizieren": "M8 8h12v12H8zM4 16V4h12M14 11v6M11 14h6",
    "ecken": "M5 20v-7a8 8 0 018-8h7",
    "umfluss": "M3 4h18M3 8h3M18 8h3M3 12h3M18 12h3M3 16h3M18 16h3M3 20h18M9 8h6v8H9z",
    "ebenen": "M12 4l9 5-9 5-9-5zM3 14l9 5 9-5",
    # Text
    "text_links": "M4 6h16M4 10h10M4 14h16M4 18h10",
    "text_mitte": "M4 6h16M7 10h10M4 14h16M7 18h10",
    "text_rechts": "M4 6h16M10 10h10M4 14h16M10 18h10",
    "text_block": "M4 6h16M4 10h16M4 14h16M4 18h16",
    "grundlinien": "M3 17h18M3 21h18M8 13l4-10 4 10M9.5 9.5h5",
    "typo": "M3 19L8 5l5 14M5 14h6M15 11h5v8M20 15h-3a2 2 0 000 4h3",
    "optionen": "M4 7h9M19 7h1M13 4.500h6v5h-6zM4 17h1M11 17h9M5 14.500h6v5H5z",
    "zeilenabstand": "M5 5v14M2.500 7.500L5 5l2.500 2.500M2.500 16.500L5 19l2.500-2.500M11 6h11M11 12h11M11 18h11",
    "laufweite": "M3 13L7 3l4 10M4.500 9.500h5M13 3l4 10 4-10M4 19h16M7 16l-3 3 3 3M17 16l3 3-3 3",
    "spalten": "M3 4h7M3 8h7M3 12h7M3 16h7M3 20h7M14 4h7M14 8h7M14 12h7M14 16h7M14 20h7",
    "tabelle": "M3 4h18v16H3zM3 9.500h18M3 15h18M10.500 9.500V20",
    "format": "M3 4h8l10 10-7 7L3 11zM7.500 8.500h.010",
    "farbe": "M12 3c3.500 4.500 6 7.800 6 11a6 6 0 01-12 0c0-3.200 2.500-6.500 6-11z",
    "uebersatz": "M4 4h16v16H4zM8 9h8M8 13h4M15 15h5v5h-5z",
    "pfade": "M7 17.500L10.800 6.500M13.200 6.500L17 17.500M9 13.500h6M4 17.500h4v4H4zM10 2.500h4v4h-4zM16 17.500h4v4h-4z",
    "steuerzeichen": "M13 4v16M17 4v16M19 4h-9a4.500 4.500 0 000 9h3",
    "suchen": "M10.500 4a6.500 6.500 0 110 13 6.500 6.500 0 010-13zM15.500 15.500L21 21",
    "rechtschreibung": "M4 13L8 3l4 10M5.500 9.500h5M11 17l3 3 7-8",
    # Seite und Ansicht
    "seite_neu": "M6 3h9l4 4v14H6zM15 3v4h4M12.500 10.500v7M9 14h7",
    "anschnitt": "M7 2v20M17 2v20M2 7h20M2 17h20",
    "hilfslinien": "M12 2v4M12 10v4M12 18v4M2 12h4M10 12h4M18 12h4",
    "raster": "M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18",
    "vorschau": "M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 9a3 3 0 110 6 3 3 0 010-6z",
    "ueberdrucken": "M9 6a6 6 0 110 12A6 6 0 019 6zM15 6a6 6 0 110 12 6 6 0 010-12z",
    "zoom": "M10.500 4a6.500 6.500 0 110 13 6.500 6.500 0 010-13zM15.500 15.500L21 21M10.500 7.500v6M7.500 10.500h6",
    # Datei
    "pdf": "M6 3h9l4 4v14H6zM15 3v4h4M9 14h6M9 17h4",
    "export": "M12 15V3M8 7l4-4 4 4M5 12v8h14v-8",
    "paket": "M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9",
    "drucken": "M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z",
    "sichern": "M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6",
    "ordner": "M3 6h6l2 2h10v11H3z",
    # Allgemein
    "aktualisieren": "M19 9a7.500 7.500 0 00-13-2.500M5 3v4h4M5 15a7.500 7.500 0 0013 2.500M19 21v-4h-4",
    "haken": "M4 12l5 5L20 6",
    "stern": "M12 3l3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z",
    "blitz": "M13 2L5 14h6l-1 8 9-12h-6z",
    "besen": "M15 3l-4 9M7 12h9l2 8H5zM9 15v5M13 15v5",
}

ZIEL = pathlib.Path(__file__).resolve().parent / "Skripte dwb" / "symbole"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

SEITE = """<!DOCTYPE html><meta charset="utf-8"><pre id="aus"></pre><script>
const aus=[];
for(const [n,d] of Object.entries(__SYM__)) for(const [e,f] of [['','#ffffff'],['_d','#1a1a1a']]){
  const c=document.createElement('canvas');c.width=c.height=40;const x=c.getContext('2d');
  x.scale(40/24,40/24);x.strokeStyle=x.fillStyle=f;x.lineWidth=1.7;x.lineCap='round';x.lineJoin='round';
  const [strich,flaeche]=d.split('|');
  x.stroke(new Path2D(strich));
  if(flaeche){const p=new Path2D(flaeche);x.fill(p);x.stroke(p);}
  aus.push(n+e+' '+c.toDataURL('image/png').split(',')[1]);
}
document.getElementById('aus').textContent=aus.join('\\n');
</script>"""


with tempfile.TemporaryDirectory() as tmp:
    seite = pathlib.Path(tmp) / "symbole.html"
    seite.write_text(SEITE.replace("__SYM__", json.dumps(SYM)), encoding="utf-8")
    dom = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--dump-dom", seite.as_uri()],
                         capture_output=True, text=True, timeout=90).stdout
zeilen = re.search(r'<pre id="aus">(.*?)</pre>', dom, re.S).group(1).split("\n")
if len(zeilen) != 2 * len(SYM):
    sys.exit(f"Nur {len(zeilen)} von {2 * len(SYM)} Bildern gezeichnet.")
for zeile in zeilen:
    name, daten = html.unescape(zeile).split(" ")
    (ZIEL / f"{name}.png").write_bytes(base64.b64decode(daten))
print(f"{len(SYM)} Symbole in {ZIEL}")
