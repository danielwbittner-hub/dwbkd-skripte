#!/bin/bash
# Installiert das InDesign-Bedienfeld „Skripte dwb“ (macOS).
# InDesign muss beendet sein (mit Option --trotzdem wird nur gewarnt).
cd "$(dirname "$0")"
ID="de.dwb.skripte"; VER="1.4.0"; PANELS=5
BASIS="$HOME/Library/Application Support/Adobe/UXP/Plugins/External"
INFO="$HOME/Library/Application Support/Adobe/UXP/PluginsInfo/v1/ID.json"

# Nur das Programm selbst: Adobes Absturzmelder läuft nach dem Beenden oft weiter.
if pgrep -f "Contents/MacOS/Adobe InDesign" >/dev/null && [ "$1" != "--trotzdem" ]; then
  echo "InDesign läuft noch. Bitte InDesign beenden und diese Datei erneut starten."; read -n1 -p "Taste drücken …"; exit 1
fi
[ -f "Skripte dwb/manifest.json" ] || { echo "Ordner „Skripte dwb“ fehlt neben dieser Datei."; read -n1 -p "Taste drücken …"; exit 1; }

mkdir -p "$BASIS" "$(dirname "$INFO")"

# Je Panel ein eigenes Plugin aus demselben Ordner (InDesign kommt mit mehreren Panels in einem Plugin schlecht zurecht).
python3 - "$BASIS" "$INFO" "$ID" "$VER" "$PANELS" <<'PY' || { echo "Installation fehlgeschlagen."; exit 1; }
import glob, json, os, re, shutil, sys
basis, info, pid, ver, panels = sys.argv[1:6]
d = {"plugins": []}
if os.path.exists(info):
    if not os.path.exists(info + ".bak-skripte"): shutil.copy2(info, info + ".bak-skripte")
    try: d = json.load(open(info, encoding="utf-8"))
    except Exception: print("ID.json unlesbar – Sicherung liegt neben der Datei."); sys.exit(1)
d["plugins"] = [p for p in d.get("plugins", []) if not re.fullmatch(re.escape(pid) + r"\d*", p.get("pluginId", ""))]
for n in range(1, int(panels) + 1):
    nr = "" if n == 1 else str(n)
    kennung, name = pid + nr, "Skripte dwb" + (" " + nr if nr else "")
    for alt in glob.glob(os.path.join(glob.escape(basis), kennung + "_*")): shutil.rmtree(alt)
    ziel = os.path.join(basis, "%s_%s" % (kennung, ver))
    shutil.copytree("Skripte dwb", ziel, ignore=shutil.ignore_patterns(".DS_Store"))
    datei = os.path.join(ziel, "manifest.json")
    m = json.load(open(datei, encoding="utf-8"))
    m["id"], m["name"] = kennung, name
    m["entrypoints"][0]["id"] = "dwbSkripte" + nr
    m["entrypoints"][0]["label"] = {"default": name}
    with open(datei, "w", encoding="utf-8") as f: json.dump(m, f, ensure_ascii=False, indent=2)
    with open(os.path.join(ziel, "panel.js"), "w", encoding="utf-8") as f: f.write("window.PANEL_NR = %d;\n" % n)
    d["plugins"].append({"hostMinVersion": "18.5.0", "name": name, "path": "$localPlugins/External/%s_%s" % (kennung, ver),
                         "pluginId": kennung, "status": "enabled", "type": "uxp", "versionString": ver})
with open(info, "w", encoding="utf-8") as f: json.dump(d, f)
print("%s Panels eingetragen." % panels)
PY
# Tasten-Skripte ins Skriptbedienfeld jeder vorhandenen InDesign-Version
n=0
for d in "$HOME/Library/Preferences/Adobe InDesign"/Version*/*/Scripts/"Scripts Panel"; do
  [ -d "$d" ] || continue
  mkdir -p "$d/Tasten dwb" && cp "Skripte dwb/tasten/"* "$d/Tasten dwb/" && n=$((n+1))
done
if [ "$n" -gt 0 ]; then echo "Tasten-Skripte kopiert (Skriptbedienfeld > Benutzer > Tasten dwb)."
else echo "Kein Skriptbedienfeld-Ordner gefunden: InDesign einmal starten, beenden und erneut installieren."; fi

echo "Fertig. InDesign starten: Menü Plug-ins > Skripte dwb (weitere Panels: Skripte dwb 2 bis $PANELS)."
[ "$1" = "--trotzdem" ] || read -n1 -p "Taste drücken …"
