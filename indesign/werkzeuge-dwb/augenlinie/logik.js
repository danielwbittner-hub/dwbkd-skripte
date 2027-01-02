// Augenlinie dwb: reine Rechenlogik (läuft im Bedienfeld und in Node).
// Kästen sind [links, oben, rechts, unten] in Punkt, bezogen auf den Druckbogen.
"use strict";
(function (aus) {
    const DREHUNG = { 1: 0, 3: 180, 6: -90, 8: 90 };   // EXIF-Lage → so dreht InDesign das Bild selbst
    const GRAD = 180 / Math.PI;
    const PPI_MIN = 250;
    const abstand = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);   // zwischen zwei Winkeln
    const proz = (x) => Math.round(x * 100) + " %";
    const klemmen = (x, a, b) => Math.min(Math.max(x, Math.min(a, b)), Math.max(a, b));

    // "40", "40,5 %" → 0.4 / 0.405
    function eingabe(text, min, max, name) {
        const t = String(text).replace("%", "").replace(",", ".").trim();
        const n = Number(t);
        if (!t || !isFinite(n) || n < min || n > max)
            throw new Error(name + ": bitte eine Zahl von " + min + " bis " + max + " eingeben.");
        return n / 100;
    }

    // Warum ein Rahmen nicht angefasst wird ("" = alles gut).
    function hindernis(r, g) {
        if (r.grund) return r.grund;
        if (!g || g.fehler) return "Bild nicht lesbar";
        if (!(g.orientierung in DREHUNG)) return "gespiegelte Kameraaufnahme (EXIF): bitte gerade speichern";
        if (abstand(r.rahmenRot, 0) > 0.01) return "Rahmen gedreht";
        if (r.gespiegelt) return "gespiegelt platziert";   // vor der Drehung: InDesign meldet dabei oft 180°
        if (abstand(r.rot, DREHUNG[g.orientierung]) > 0.01) return "Bild gedreht platziert";
        if (r.geschert) return "geschert platziert";
        if (!g.gesichter.length) return "kein Gesicht erkannt";
        // Passt die Datei auf der Platte zum Bild im Rahmen? Sonst träfen die Koordinaten daneben.
        const quer = Math.abs(abstand(r.rot, 0) - 90) < 1;
        const soll = (g.b / g.h) * (quer ? r.sy / r.sx : r.sx / r.sy);
        const ist = (r.bild[2] - r.bild[0]) / (r.bild[3] - r.bild[1]);
        if (Math.abs(ist / soll - 1) > 0.02) return "Datei passt nicht zum Bild im Rahmen: Verknüpfung aktualisieren";
        return "";
    }

    // rahmen: aus augenLesen; gesichter: Helferausgabe, je Rahmen mit „datei“ ein Eintrag.
    // o: { augenhoehe, kopfArt: "median"|"fest"|"gleich", kopf, absolut, blickraum, luecken }  (Anteile 0..1)
    // → { saetze: [{id, bild}], liste: [{id, seite, name, stufe, text}], ausgerichtet, hinweise, ausgelassen, vorschlag }
    function plane(rahmen, gesichter, o) {
        let n = 0;
        const alle = rahmen.map((r) => ({ r, g: r.datei ? gesichter[n++] : null }))
            .sort((a, b) => a.r.seitenNr - b.r.seitenNr || a.r.rahmen[1] - b.r.rahmen[1] || a.r.rahmen[0] - b.r.rahmen[0]);
        if (!alle.length) return { saetze: [], liste: [], ausgerichtet: 0, hinweise: 0, ausgelassen: 0, vorschlag: 0 };

        for (const k of alle) {
            k.grund = hindernis(k.r, k.g);
            if (k.grund) continue;
            const [x1, y1, x2, y2] = k.r.rahmen, [bx1, by1, bx2, by2] = k.r.bild;
            Object.assign(k, { fb: x2 - x1, fh: y2 - y1, gb: bx2 - bx1, gh: by2 - by1, gesicht: k.g.gesichter[0] });
            k.kopfRel = k.gesicht.kopf[3] * k.gh / k.fh;
        }
        const gut = alle.filter((k) => !k.grund);
        const koepfe = gut.map((k) => k.kopfRel).sort((a, b) => a - b);
        // Unterer Median: Klemmen macht Köpfe nur größer, so ändert ein zweiter Lauf nichts mehr.
        const zielKopf = o.kopfArt === "fest" ? o.kopf : koepfe[Math.floor((koepfe.length - 1) / 2)];
        // „Wie im ersten Rahmen“: der oberste, bei gleicher Höhe der linkeste.
        const oben = alle.filter((k) => k.r.seitenNr === alle[0].r.seitenNr && k.r.rahmen[1] - alle[0].r.rahmen[1] < 6);
        const erster = oben.sort((a, b) => a.r.rahmen[0] - b.r.rahmen[0])[0].r.rahmen;
        const linieAbsolut = erster[1] + o.augenhoehe * (erster[3] - erster[1]);

        const saetze = [], liste = [];
        let linieVerfehlt = false, von = 0, bis = 1;
        for (const k of alle) {
            const eintrag = { id: k.r.id, seite: k.r.seite, name: k.r.name, stufe: "gut", text: "" };
            liste.push(eintrag);
            const auslassen = (grund) => { eintrag.stufe = "ernst"; eintrag.text = "Nicht angefasst: " + grund; };
            if (k.grund) { auslassen(k.grund); continue; }
            const [x1, y1, x2, y2] = k.r.rahmen;
            const yLinie = o.absolut ? linieAbsolut : y1 + o.augenhoehe * k.fh;
            if (yLinie <= y1 || yLinie >= y2) { auslassen("die Augenlinie liegt außerhalb dieses Rahmens"); continue; }

            const warn = [], info = [];
            const [ex, ey] = k.gesicht.augen;
            const frei = o.luecken && (k.g.frei || k.r.freigestellt);
            const wunsch = o.kopfArt === "gleich" ? 1 : zielKopf / k.kopfRel;
            const decken = Math.max(k.fb / k.gb, k.fh / k.gh);
            const f = frei ? wunsch : Math.max(wunsch, decken);
            if (f > wunsch * 1.02)
                warn.push("zu knapp fotografiert: Gesicht bleibt " + proz(k.kopfRel * f) + " statt " + proz(k.kopfRel * wunsch));
            const nb = k.gb * f, nh = k.gh * f;

            let top = yLinie - ey * nh;
            if (!frei) top = klemmen(top, y2 - nh, y1);
            const daneben = (top + ey * nh - yLinie) / k.fh;
            if (Math.abs(daneben) > 0.005) {
                linieVerfehlt = true;
                warn.push("zu knapp fotografiert: Augen " + (Math.abs(daneben) * 100).toFixed(1).replace(".", ",") +
                          " % " + (daneben > 0 ? "unter" : "über") + " der Linie");
            }
            if (!frei && !o.absolut) {   // in welchem Bereich läge die Linie ohne Lücke?
                von = Math.max(von, (k.fh - (1 - ey) * nh) / k.fh);
                bis = Math.min(bis, ey * nh / k.fh);
            }

            // Blickraum: ab 10° Kopfdrehung wandern die Augen gegen die Blickrichtung, voll ab 30° (12 % der Breite).
            const grad = k.gesicht.drehung * GRAD;
            const weg = o.blickraum ? klemmen((Math.abs(grad) - 10) / 20, 0, 1) * 0.12 : 0;
            const xZiel = x1 + (0.5 - Math.sign(grad) * weg) * k.fb;
            let links = xZiel - ex * nb;
            if (!frei) links = klemmen(links, x2 - nb, x1);
            if (Math.abs(links + ex * nb - xZiel) > 0.03 * k.fb) info.push("seitlich zu knapp: Augen nicht ganz an der Zielstelle");

            // Schaut jemand nach außen? (Blick nach rechts auf der rechten Hälfte oder umgekehrt)
            const vomBund = (x1 + x2) / 2 - k.r.mitte;
            if (k.r.mitte !== null && Math.abs(grad) >= 15 && vomBund * Math.sign(grad) > 0.1 * k.fb)
                warn.push("schaut aus der " + (k.r.doppel ? "Doppelseite" : "Seite") + " hinaus");

            if (frei) {
                const unten = top + k.g.inhalt[3] * nh;
                if (k.g.inhalt[3] > 0.99 && unten < y2 - 0.5)
                    warn.push("Freisteller schwebt: unten " + proz((y2 - unten) / k.fh) + " Lücke");
            }
            if (f > 1.001 && k.r.ppi / f < PPI_MIN) warn.push("nur noch " + Math.round(k.r.ppi / f) + " ppi");
            if (k.g.gesichter.length > 1) info.push(k.g.gesichter.length + " Gesichter, größtes genommen");
            if (Math.abs(k.r.sx - k.r.sy) > 0.1) info.push("ungleich skaliert platziert");

            saetze.push({ id: k.r.id, bild: [links, top, links + nb, top + nh] });
            eintrag.stufe = warn.length ? "warn" : info.length ? "info" : "gut";
            eintrag.text = warn.concat(info).join(" · ") ||
                           "Augen " + proz((top + ey * nh - y1) / k.fh) + " · Gesicht " + proz(k.kopfRel * f);
        }

        // Gibt es eine Augenhöhe, bei der alle ohne Lücke passen?
        let vorschlag = 0;
        if (linieVerfehlt && von <= bis) {
            const v = o.augenhoehe < von ? Math.ceil(von * 100) : Math.floor(bis * 100);
            if (v >= von * 100 && v <= bis * 100) vorschlag = v;
        }
        const rang = { ernst: 0, warn: 1, info: 2, gut: 3 };
        liste.sort((a, b) => rang[a.stufe] - rang[b.stufe]);
        return {
            saetze, liste, vorschlag, ausgerichtet: saetze.length,
            hinweise: liste.filter((e) => e.stufe === "warn").length,
            ausgelassen: liste.filter((e) => e.stufe === "ernst").length
        };
    }

    aus.augenLogik = { plane, eingabe, hindernis };
})(typeof window !== "undefined" ? window : module.exports);
