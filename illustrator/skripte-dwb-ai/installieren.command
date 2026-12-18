#!/bin/bash
# Installiert das Illustrator-Bedienfeld "Skripte dwb" (macOS). Illustrator vorher beenden.
cd "$(dirname "$0")"
ID="de.dwb.skripte.ai"
ZIEL="$HOME/Library/Application Support/Adobe/CEP/extensions/$ID"
if pgrep -f "Adobe Illustrator" >/dev/null && [ "$1" != "--trotzdem" ]; then
  echo "Illustrator laeuft noch. Bitte beenden und diese Datei erneut starten."; read -n1 -p "Taste druecken ..."; exit 1
fi
[ -f "Skripte dwb AI/$ID/CSXS/manifest.xml" ] || { echo "Ordner 'Skripte dwb AI' fehlt neben dieser Datei."; read -n1 -p "Taste druecken ..."; exit 1; }
mkdir -p "$(dirname "$ZIEL")" && rm -rf "$ZIEL" && cp -R "Skripte dwb AI/$ID" "$ZIEL" || { echo "Kopieren fehlgeschlagen."; exit 1; }
# Nicht signierte Bedienfelder laden nur, wenn der CEP-Debugmodus an ist (Standard bei Eigenbau-Panels).
for v in 9 10 11 12 13; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done
echo "Fertig. Illustrator starten: Menue Fenster > Erweiterungen > Skripte dwb."
[ "$1" = "--trotzdem" ] || read -n1 -p "Taste druecken ..."
