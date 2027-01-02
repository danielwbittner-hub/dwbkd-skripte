// Gegenlese dwb: reine Vergleichslogik (läuft im Bedienfeld und in Node).
"use strict";
(function (aus) {
    const TOL = 0.5;   // Punkt
    const anders = (a, b) => Math.abs(a - b) > TOL;
    const mm = (pt) => (Math.round(pt * 25.4 / 72 * 10) / 10).toString().replace(".", ",");
    const NAMEN = { TextFrame: "Textrahmen", Rectangle: "Rahmen", Oval: "Ellipse", Polygon: "Polygon",
                    GraphicLine: "Linie", Group: "Gruppe" };
    const name = (o) => o.bild ? "Bild " + o.bild : (NAMEN[o.typ] || o.typ) + (o.text ? " „" + o.text.slice(0, 24).replace(/\s+/g, " ") + "“" : "");

    // Längste gemeinsame Folge: liefert Paare [i, j] gleicher Elemente.
    function gleiche(a, b) {
        let start = 0, ea = a.length, eb = b.length;
        while (start < ea && start < eb && a[start] === b[start]) start++;
        while (ea > start && eb > start && a[ea - 1] === b[eb - 1]) { ea--; eb--; }
        const paare = [];
        for (let i = 0; i < start; i++) paare.push([i, i]);
        const n = ea - start, m = eb - start;
        if (n && m) {
            if (n * m > 4e6) { /* zu groß für LCS: Mittelteil gilt als geändert */ }
            else {
                const t = [];
                for (let i = 0; i <= n; i++) t.push(new Int32Array(m + 1));
                for (let i = n - 1; i >= 0; i--)
                    for (let j = m - 1; j >= 0; j--)
                        t[i][j] = a[start + i] === b[start + j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
                let i = 0, j = 0;
                while (i < n && j < m) {
                    if (a[start + i] === b[start + j]) { paare.push([start + i, start + j]); i++; j++; }
                    else if (t[i + 1][j] >= t[i][j + 1]) i++;
                    else j++;
                }
            }
        }
        for (let i = ea, j = eb; i < a.length; i++, j++) paare.push([i, j]);
        return paare;
    }

    // Lücken zwischen den gleichen Paaren: [{a:[von,bis), b:[von,bis)}]
    function luecken(a, b) {
        const res = [];
        let i = 0, j = 0;
        for (const [pi, pj] of gleiche(a, b).concat([[a.length, b.length]])) {
            if (pi > i || pj > j) res.push({ a: [i, pi], b: [j, pj] });
            i = pi + 1;
            j = pj + 1;
        }
        return res;
    }

    function wortAenderungen(alt, neu) {
        const a = alt.split(/(\s+)/).filter((w) => w.trim()), b = neu.split(/(\s+)/).filter((w) => w.trim());
        const teile = luecken(a, b).map((l) => {
            const x = a.slice(l.a[0], l.a[1]).join(" "), y = b.slice(l.b[0], l.b[1]).join(" ");
            if (x && y) return "„" + x + "“ → „" + y + "“";
            return x ? "gestrichen „" + x + "“" : "neu „" + y + "“";
        });
        return teile.length ? teile.join("; ") : "nur Leerraum oder Umbruch geändert";
    }

    const aehnlich = (x, y) => {
        const a = new Set(x.split(/\s+/)), b = new Set(y.split(/\s+/));
        let n = 0;
        for (const w of a) if (b.has(w)) n++;
        return n / Math.max(1, Math.max(a.size, b.size));
    };

    function textVergleich(alt, neu, liste) {
        const altNach = new Map(alt.texte.map((s) => [s.id, s]));
        const offenAlt = [], offenNeu = [];
        const paare = [];
        for (const s of neu.texte) {
            if (altNach.has(s.id)) { paare.push([altNach.get(s.id), s]); altNach.delete(s.id); }
            else offenNeu.push(s);
        }
        for (const s of altNach.values()) offenAlt.push(s);
        // Neu aufgebaute Dokumente: nach Inhalt zuordnen.
        for (const s of offenNeu.splice(0)) {
            const text = s.absaetze.map((p) => p.t).join(" ");
            let best = -1, wert = 0.4;
            offenAlt.forEach((k, i) => {
                const w = aehnlich(k.absaetze.map((p) => p.t).join(" "), text);
                if (w > wert) { wert = w; best = i; }
            });
            if (best >= 0) paare.push([offenAlt.splice(best, 1)[0], s]);
            else offenNeu.push(s);
        }
        for (const [a, b] of paare) {
            for (const l of luecken(a.absaetze.map((p) => p.t), b.absaetze.map((p) => p.t))) {
                const alte = a.absaetze.slice(l.a[0], l.a[1]), neue = b.absaetze.slice(l.b[0], l.b[1]);
                const vergeben = new Set();
                for (const n of neue) {
                    let best = -1, wert = 0.3;
                    alte.forEach((p, i) => { if (!vergeben.has(i)) { const w = aehnlich(p.t, n.t); if (w > wert) { wert = w; best = i; } } });
                    // Ein einzelner Absatz gegen einen einzelnen: immer als Änderung zeigen.
                    if (best < 0 && alte.length === 1 && neue.length === 1) best = 0;
                    if (best >= 0) {
                        vergeben.add(best);
                        liste.push({ art: "text", stufe: "warn", titel: "Text geändert", detail: wortAenderungen(alte[best].t, n.t), seite: n.seite, id: n.id });
                    } else {
                        liste.push({ art: "text", stufe: "warn", titel: "Absatz neu", detail: n.t.slice(0, 120), seite: n.seite, id: n.id });
                    }
                }
                alte.forEach((p, i) => {
                    if (!vergeben.has(i)) liste.push({ art: "text", stufe: "warn", titel: "Absatz gestrichen", detail: p.t.slice(0, 120), seite: p.seite, id: 0 });
                });
            }
        }
        for (const s of offenNeu) for (const p of s.absaetze)
            liste.push({ art: "text", stufe: "warn", titel: "Absatz neu", detail: p.t.slice(0, 120), seite: p.seite, id: p.id });
        for (const s of offenAlt) for (const p of s.absaetze)
            liste.push({ art: "text", stufe: "warn", titel: "Absatz gestrichen", detail: p.t.slice(0, 120), seite: p.seite, id: 0 });
    }

    function objektPaare(alt, neu) {
        const altNach = new Map(alt.objekte.map((o) => [o.id, o]));
        const paare = [], neue = [];
        for (const o of neu.objekte) {
            const a = altNach.get(o.id);
            if (a && a.typ === o.typ) { paare.push([a, o]); altNach.delete(o.id); }
            else neue.push(o);
        }
        const alte = Array.from(altNach.values());
        const nah = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.b - b.b) + Math.abs(a.h - b.h) + Math.abs(a.nr - b.nr) * 500;
        const regeln = [
            (a, b) => a.bild && a.bild === b.bild,
            (a, b) => a.text && a.text === b.text,
            (a, b) => a.typ === b.typ && a.nr === b.nr && nah(a, b) < 12
        ];
        for (const passt of regeln) {
            for (const o of neue.slice()) {
                let best = null;
                for (const a of alte) if (a.typ === o.typ && passt(a, o) && (!best || nah(a, o) < nah(best, o))) best = a;
                if (best) {
                    paare.push([best, o]);
                    alte.splice(alte.indexOf(best), 1);
                    neue.splice(neue.indexOf(o), 1);
                }
            }
        }
        return { paare, neue, alte };
    }

    // Ziehen mindestens 3 Objekte und vier Fünftel einer Seite gemeinsam um (Seite eingefügt oder umgestellt),
    // ist das eine Meldung, nicht eine je Objekt.
    function seitenUmzug(paare) {
        const wohin = new Map();
        for (const [a, b] of paare) {
            const m = wohin.get(a.nr) || new Map();
            wohin.set(a.nr, m.set(b.nr, (m.get(b.nr) || 0) + 1));
        }
        const umzug = new Map();
        for (const [von, m] of wohin) {
            let alle = 0, nach = von, n = 0;
            for (const [ziel, z] of m) { alle += z; if (z > n) { n = z; nach = ziel; } }
            if (von >= 0 && nach !== von && n >= 3 && n >= 0.8 * alle) umzug.set(von, nach);
        }
        return umzug;
    }

    function objektVergleich(alt, neu, liste) {
        const { paare, neue, alte } = objektPaare(alt, neu);
        const umzug = seitenUmzug(paare), gemeldet = new Set();
        for (const [a, b] of paare) {
            const zu = (art, stufe, titel, detail) => liste.push({ art, stufe, titel, detail, seite: b.seite, id: b.id });
            const siegel = a.siegel || b.siegel;
            const groesse = anders(a.b, b.b) || anders(a.h, b.h);
            const skala = a.bild && a.bild === b.bild && (Math.abs(a.sx - b.sx) > 0.05 || Math.abs(a.sy - b.sy) > 0.05);
            if (a.bild !== b.bild) zu("bild", "warn", "Bild getauscht", (a.bild || "leer") + " → " + (b.bild || "leer"));
            if (groesse || skala) {
                const detail = mm(a.b) + " × " + mm(a.h) + " → " + mm(b.b) + " × " + mm(b.h) + " mm" +
                               (skala ? ", Inhalt " + String(a.sx).replace(".", ",") + " % → " + String(b.sx).replace(".", ",") + " %" : "");
                zu("mass", siegel ? "ernst" : "warn", (siegel ? "Versiegelt, Maß geändert: " : "Maß geändert: ") + name(b), detail);
            }
            const mitSeite = a.nr !== b.nr && umzug.get(a.nr) === b.nr;
            if (mitSeite && !gemeldet.has(a.nr)) {
                gemeldet.add(a.nr);
                zu("seite", "info", "Ganze Seite umgestellt", "Seite " + a.seite + " → " + b.seite);
            }
            if (a.nr !== b.nr && !mitSeite) zu("seite", "warn", "Auf andere Seite gewandert: " + name(b), "Seite " + a.seite + " → " + b.seite);
            else if (anders(a.x, b.x) || anders(a.y, b.y))
                zu("lage", "info", "Verschoben: " + name(b), "um " + mm(b.x - a.x) + " / " + mm(b.y - a.y) + " mm");
            if (a.bild && a.bild === b.bild && !groesse && !skala && (anders(a.bx, b.bx) || anders(a.by, b.by)))
                zu("ausschnitt", "info", "Ausschnitt geändert: " + name(b), "um " + mm(b.bx - a.bx) + " / " + mm(b.by - a.by) + " mm");
        }
        for (const o of neue) liste.push({ art: "neu", stufe: "warn", titel: "Neu: " + name(o), detail: "", seite: o.seite, id: o.id });
        for (const o of alte) liste.push({ art: "weg", stufe: o.siegel ? "ernst" : "warn",
            titel: (o.siegel ? "Versiegelt, entfernt: " : "Entfernt: ") + name(o), detail: "", seite: o.seite, id: 0 });
    }

    function vergleiche(alt, neu) {
        const liste = [];
        if (alt.seiten !== neu.seiten)
            liste.push({ art: "seiten", stufe: "warn", titel: "Seitenzahl geändert", detail: alt.seiten + " → " + neu.seiten, seite: "", id: 0 });
        textVergleich(alt, neu, liste);
        objektVergleich(alt, neu, liste);
        const rang = { ernst: 0, warn: 1, info: 2 };
        const seite = (e) => parseInt(e.seite, 10) || 0;
        return liste.sort((x, y) => rang[x.stufe] - rang[y.stufe] || seite(x) - seite(y));
    }

    // Siegelprüfung ohne Vergleichsstand: Soll/Ist als "b|h|sx|sy".
    function siegelBruch(e) {
        if (!e.ist) return "nicht mehr auf einer Seite";
        const s = e.soll.split("|").map(Number), i = e.ist.split("|").map(Number);
        if (anders(s[0], i[0]) || anders(s[1], i[1]))
            return mm(s[0]) + " × " + mm(s[1]) + " → " + mm(i[0]) + " × " + mm(i[1]) + " mm";
        if (Math.abs(s[2] - i[2]) > 0.05 || Math.abs(s[3] - i[3]) > 0.05) return "Inhalt " + s[2] + " % → " + i[2] + " %";
        return "";
    }

    aus.gegenLogik = { vergleiche, siegelBruch, wortAenderungen, gleiche };
})(typeof window !== "undefined" ? window : module.exports);
