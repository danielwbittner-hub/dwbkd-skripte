#!/bin/bash
# Installiert das InDesign-Bedienfeld „Skripte dwb“ (macOS).
# InDesign muss beendet sein (mit Option --trotzdem wird nur gewarnt).
cd "$(dirname "$0")"
ID="de.dwb.skripte"; VER="1.3.0"
ZIEL="$HOME/Library/Application Support/Adobe/UXP/Plugins/External/${ID}_${VER}"
INFO="$HOME/Library/Application Support/Adobe/UXP/PluginsInfo/v1/ID.json"

# Nur das Programm selbst: Adobes Absturzmelder läuft nach dem Beenden oft weiter.
if pgrep -f "Contents/MacOS/Adobe InDesign" >/dev/null && [ "$1" != "--trotzdem" ]; then
  echo "InDesign läuft noch. Bitte InDesign beenden und diese Datei erneut starten."; read -n1 -p "Taste drücken …"; exit 1
fi
[ -f "Skripte dwb/manifest.json" ] || { echo "Ordner „Skripte dwb“ fehlt neben dieser Datei."; read -n1 -p "Taste drücken …"; exit 1; }

mkdir -p "$(dirname "$ZIEL")" "$(dirname "$INFO")"
rm -rf "$(dirname "$ZIEL")/${ID}_"* && rm -rf "$ZIEL" && cp -R "Skripte dwb" "$ZIEL" || { echo "Kopieren fehlgeschlagen."; exit 1; }

python3 - "$INFO" "$ID" "$VER" <<'PY'
import json, os, shutil, sys
info, pid, ver = sys.argv[1:4]
d = {"plugins": []}
if os.path.exists(info):
    if not os.path.exists(info + ".bak-skripte"): shutil.copy2(info, info + ".bak-skripte")
    try: d = json.load(open(info, encoding="utf-8"))
    except Exception: print("ID.json unlesbar – Sicherung liegt neben der Datei."); sys.exit(1)
d.setdefault("plugins", [])
d["plugins"] = [p for p in d["plugins"] if p.get("pluginId") != pid]
d["plugins"].append({"hostMinVersion": "18.5.0", "name": "Skripte dwb", "path": "$localPlugins/External/%s_%s" % (pid, ver),
                     "pluginId": pid, "status": "enabled", "type": "uxp", "versionString": ver})
json.dump(d, open(info, "w", encoding="utf-8"))
print("Eingetragen.")
PY
# Tasten-Skripte ins Skriptbedienfeld jeder vorhandenen InDesign-Version
n=0
for d in "$HOME/Library/Preferences/Adobe InDesign"/Version*/*/Scripts/"Scripts Panel"; do
  [ -d "$d" ] || continue
  mkdir -p "$d/Tasten dwb" && cp "Skripte dwb/tasten/"* "$d/Tasten dwb/" && n=$((n+1))
done
if [ "$n" -gt 0 ]; then echo "Tasten-Skripte kopiert (Skriptbedienfeld > Benutzer > Tasten dwb)."
else echo "Kein Skriptbedienfeld-Ordner gefunden: InDesign einmal starten, beenden und erneut installieren."; fi

echo "Fertig. InDesign starten: Menü Plug-ins > Skripte dwb."
[ "$1" = "--trotzdem" ] || read -n1 -p "Taste drücken …"
