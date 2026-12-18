/**
 * host.jsx – ExtendScript-Seite des Illustrator-Panels Skripte dwb.
 * Alle Dateizugriffe passieren hier. Rueckgabe immer "STATUS|Nutzlast"; Pfade und Texte sind
 * URI-kodiert, damit Leerzeichen und Umlaute den Weg durch evalScript() ueberleben.
 */
var dwbSkripte = (function () {
    function speicher() {
        var ordner = new Folder(Folder.userData + "/dwb");
        if (!ordner.exists) ordner.create();
        return new File(ordner.fsName + "/skripte-dwb-illustrator.json");
    }
    function istSkript(name) { return /\.(jsx|jsxbin|js)$/i.test(name); }

    function scanne(ordner, rel, tiefe, out) {
        if (tiefe > 3 || out.length >= 400) return;
        var eintraege = ordner.getFiles();
        eintraege.sort(function (a, b) { var x = decodeURI(a.name).toLowerCase(), y = decodeURI(b.name).toLowerCase(); return x < y ? -1 : (x > y ? 1 : 0); });
        for (var i = 0; i < eintraege.length && out.length < 400; i++) {
            var e = eintraege[i], n = decodeURI(e.name);
            if (n.charAt(0) === ".") continue;
            if (e instanceof Folder) scanne(e, rel ? rel + "/" + n : n, tiefe + 1, out);
            else if (/\.(jsx|jsxbin)$/i.test(n)) out.push(encodeURIComponent(rel) + "\t" + encodeURIComponent(e.fsName));
        }
    }

    return {
        load: function () {
            var f = speicher();
            if (!f.exists) return "OK|";
            f.encoding = "UTF-8"; f.open("r"); var t = f.read(); f.close();
            return "OK|" + encodeURIComponent(t);
        },
        save: function (enc) {
            try {
                var f = speicher(); f.encoding = "UTF-8"; f.lineFeed = "Unix";
                if (!f.open("w")) return "ERR|Datei nicht beschreibbar: " + f.fsName;
                f.write(decodeURIComponent(enc)); f.close(); return "OK|";
            } catch (e) { return "ERR|" + e.message; }
        },
        backup: function () {
            try { var f = speicher(); if (f.exists) f.copy(f.fsName + ".bak"); } catch (e) {}
            return "OK|";
        },
        run: function (enc) {
            var f = new File(decodeURIComponent(enc));
            if (!f.exists) return "MISSING|" + f.fsName;
            try { $.evalFile(f); return "OK|"; }
            catch (e) { return "ERR|" + e.message + (e.line ? "  (Zeile " + e.line + ")" : ""); }
        },
        chooseFiles: function () {
            var w = File.openDialog("Skriptdateien waehlen", function (f) { return (f instanceof Folder) || istSkript(decodeURI(f.name)); }, true);
            if (!w) return "CANCEL|";
            if (!(w instanceof Array)) w = [w];
            var out = []; for (var i = 0; i < w.length; i++) out.push(encodeURIComponent(w[i].fsName));
            return "OK|" + out.join("\n");
        },
        chooseFolder: function () {
            var o = Folder.selectDialog("Ordner mit Illustrator-Skripten waehlen");
            return o ? "OK|" + encodeURIComponent(o.fsName) : "CANCEL|";
        },
        scan: function (enc) {
            var o = new Folder(decodeURIComponent(enc));
            if (!o.exists) return "ERR|Ordner nicht gefunden:\n" + o.fsName;
            var out = []; scanne(o, "", 0, out);
            return "OK|" + out.join("\n");
        }
    };
})();
