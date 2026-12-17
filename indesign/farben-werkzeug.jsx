// ============================================================================
// Farben-Werkzeug.jsx  —  Adobe InDesign                          Version 1.0
// ----------------------------------------------------------------------------
// Bringt die Farbfelder eines Dokuments in druckfertige Ordnung:
//   • RGB- und Lab-Farbfelder in CMYK umwandeln
//   • Sonderfarben in Prozessfarben (CMYK) umwandeln
//   • Doppelte Farbfelder (gleiche CMYK-Werte) zu einem zusammenführen
//   • Farbfelder nach ihren Werten benennen („C=100 M=50 Y=0 K=0“)
// Jede Funktion einzeln abwählbar, ein Rückgängig-Schritt, Protokoll am Ende.
// Die eingebauten Felder ([Ohne], [Papier], [Schwarz], [Passermarken]) und
// Verläufe/Farbtöne bleiben unangetastet.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {

    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;

    var w = new Window("dialog", "Farben-Werkzeug");
    w.alignChildren = "left";
    var cRGB  = w.add("checkbox", undefined, "RGB- und Lab-Farbfelder in CMYK umwandeln"); cRGB.value = true;
    var cSpot = w.add("checkbox", undefined, "Sonderfarben in Prozessfarben umwandeln");   cSpot.value = false;
    var cDup  = w.add("checkbox", undefined, "Doppelte Farbfelder zusammenführen");        cDup.value = true;
    var cName = w.add("checkbox", undefined, "Farbfelder nach Werten benennen (C=… M=… Y=… K=…)"); cName.value = false;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Los", { name: "ok" });
    if (w.show() !== 1) return;

    var log = { rgb: 0, spot: 0, dup: 0, name: 0, fehler: [] };

    function eigeneFelder() {
        var out = [], cs = doc.colors, i, n;
        for (i = 0; i < cs.length; i++) {
            n = ""; try { n = cs[i].name; } catch (e) {}
            if (n === "" || n.charAt(0) === "[") continue;
            if (n === "Black" || n === "Paper" || n === "Registration" || n === "None") continue;
            out.push(cs[i]);
        }
        return out;
    }
    function rund(x) { return Math.round(x); }

    function arbeiten() {
        var farben = eigeneFelder(), i, c;

        // 1) RGB/Lab -> CMYK, 2) Sonderfarbe -> Prozess
        for (i = 0; i < farben.length; i++) {
            c = farben[i];
            try {
                if (cRGB.value && c.model !== ColorModel.SPOT &&
                    (c.space === ColorSpace.RGB || c.space === ColorSpace.LAB)) {
                    c.space = ColorSpace.CMYK; log.rgb++;
                } else if (cSpot.value && c.model === ColorModel.SPOT) {
                    c.model = ColorModel.PROCESS;
                    if (c.space !== ColorSpace.CMYK) c.space = ColorSpace.CMYK;
                    log.spot++;
                }
            } catch (e) { log.fehler.push(c.name + ": " + e.message); }
        }

        // 3) Dubletten: gleiche CMYK-Werte, beide Prozess. Das erste Feld bleibt.
        if (cDup.value) {
            farben = eigeneFelder();
            var gesehen = {}, k, key;
            for (i = 0; i < farben.length; i++) {
                c = farben[i];
                try {
                    if (c.model !== ColorModel.PROCESS || c.space !== ColorSpace.CMYK) continue;
                    var v = c.colorValue;
                    key = rund(v[0]) + "/" + rund(v[1]) + "/" + rund(v[2]) + "/" + rund(v[3]);
                    if (gesehen[key]) { c.remove(gesehen[key]); log.dup++; }
                    else gesehen[key] = c;
                } catch (e) { log.fehler.push("Dublette " + i + ": " + e.message); }
            }
        }

        // 4) Benennen. Erst alle Wunschnamen sammeln, damit Namenskonflikte nicht stören.
        if (cName.value) {
            farben = eigeneFelder();
            var belegt = {};
            for (i = 0; i < farben.length; i++) belegt[farben[i].name] = true;
            for (i = 0; i < farben.length; i++) {
                c = farben[i];
                try {
                    if (c.model !== ColorModel.PROCESS || c.space !== ColorSpace.CMYK) continue;
                    var cv = c.colorValue;
                    var nm = "C=" + rund(cv[0]) + " M=" + rund(cv[1]) + " Y=" + rund(cv[2]) + " K=" + rund(cv[3]);
                    if (nm === c.name) continue;
                    if (belegt[nm]) continue;                       // Name schon vergeben: lassen
                    delete belegt[c.name]; c.name = nm; belegt[nm] = true; log.name++;
                } catch (e) { log.fehler.push("Benennen: " + e.message); }
            }
        }
    }

    app.doScript(arbeiten, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Farben-Werkzeug");

    var t = "Fertig.\n\n" +
        "In CMYK umgewandelt: " + log.rgb + "\n" +
        "Sonderfarben → Prozess: " + log.spot + "\n" +
        "Dubletten zusammengeführt: " + log.dup + "\n" +
        "Umbenannt: " + log.name;
    if (log.fehler.length) t += "\n\nNicht möglich (" + log.fehler.length + "):\n" + log.fehler.slice(0, 8).join("\n");
    alert(t);
})();
