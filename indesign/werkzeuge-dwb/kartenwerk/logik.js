// Kartenwerk dwb: reine Logik ohne InDesign (läuft im Bedienfeld und in Node).
"use strict";
(function (aus) {
    const PT = 72 / 25.4;

    // [Schlüssel, Anzeige, exakte Überschriften, Wortteile als zweite Wahl] – Vergleich ohne Umlaute und Satzzeichen.
    const FELDER = [
        ["vorname", "Vorname", ["vorname", "firstname", "givenname"], ["vorname"]],
        ["name", "Nachname", ["name", "nachname", "familienname", "lastname", "surname"], ["nachname", "familienname"]],
        ["titel", "Titel", ["titel", "akademischertitel", "akadtitel", "namenszusatz"], []],
        ["funktion", "Funktion", ["funktion", "position", "jobtitel", "jobtitle", "berufsbezeichnung", "taetigkeit"], ["funktion"]],
        ["abteilung", "Abteilung", ["abteilung", "bereich", "department", "fachbereich"], ["abteilung"]],
        ["firma", "Firma", ["gesellschaft", "firma", "unternehmen", "organisation", "organization", "company"], ["gesellschaft", "firma"]],
        ["mobil", "Mobil", ["mobil", "mobile", "handy", "mobiltelefon", "mobilnummer", "mobilfunk", "cell"], ["mobil", "handy"]],
        ["fax", "Fax", ["fax", "telefax"], ["fax"]],
        ["telefon", "Telefon", ["telefon", "tel", "festnetz", "phone", "telefonnummer", "durchwahl"], ["telefon"]],
        ["email", "E-Mail", ["email", "emailadresse", "mail", "mailadresse"], ["mail"]],
        ["website", "Website", ["website", "web", "internet", "homepage", "url", "webseite"], ["website", "homepage"]],
        ["strasse", "Straße", ["strasse", "strassehausadresse", "street", "strassenr", "strasseundhausnummer"], ["strasse"]],
        ["plz", "PLZ", ["plz", "plzhausadresse", "postleitzahl", "zip"], ["plz"]],
        ["ort", "Ort", ["ort", "orthausadresse", "stadt", "city"], []],
        ["adresse", "Adresse", ["hausadresse", "adresse", "anschrift", "address"], ["hausadresse", "adresse", "anschrift"]],
        ["land", "Land", ["land", "country"], []]
    ];
    const NICHT_TRENNEN = ["telefon", "mobil", "fax", "email", "website"];

    const norm = (s) => String(s).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
        .replace(/ß/g, "ss").replace(/[^a-z0-9]/g, "");

    // Steuerzeichen für Schreibrichtung und Nullbreite stehen in echten Listen um Telefonnummern.
    const sauber = (s) => String(s === undefined || s === null ? "" : s)
        .replace(/[\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF\u00AD]/g, "")
        .replace(/[\u0000-\u0008\u000E-\u001F]/g, "")
        .split(/\r\n|\r|\n|\u2028/).map((z) => z.replace(/[ \t]+/g, " ").trim()).filter((z) => z).join("\n");

    function zuordnen(kopf) {
        const n = kopf.map(norm), z = {}, vergeben = {};
        for (const [feld, , exakt] of FELDER) {
            for (const wort of exakt) {
                const i = n.findIndex((h, j) => h === wort && !vergeben[j]);
                if (i >= 0) { z[feld] = i; vergeben[i] = true; break; }
            }
        }
        for (const [feld, , , teile] of FELDER) {
            if (z[feld] !== undefined) continue;
            let best = -1;
            n.forEach((h, j) => {
                // Hilfsspalten („Excel lesbar …“, „#…“) und die Postanschrift nie als zweite Wahl.
                if (vergeben[j] || /^excel|post(?!leit)/.test(h) || /^\s*#/.test(kopf[j])) return;
                if (teile.some((t) => h.indexOf(t) >= 0) && (best < 0 || h.length < n[best].length)) best = j;
            });
            if (best >= 0) { z[feld] = best; vergeben[best] = true; }
        }
        return z;
    }

    const bewertung = (z) => Object.keys(z).length + (z.name !== undefined ? 4 : 0) + (z.vorname !== undefined ? 4 : 0);

    // Wählt Blatt und Kopfzeile: die Zeile, in der die meisten bekannten Überschriften stehen.
    function finden(blaetter, nur) {
        let best = null;
        blaetter.forEach((b, bi) => {
            if (nur !== undefined && bi !== nur) return;
            b.zeilen.slice(0, 40).forEach((zeile, zi) => {
                const kopf = zeile.map(sauber);
                if (!kopf.some((k) => k)) return;
                let wert = bewertung(zuordnen(kopf)) - (b.versteckt ? 0.5 : 0);
                // Unbekannte Listen: die erste Zeile mit den meisten Zellen.
                wert += Math.min(kopf.filter((k) => k).length, 100) / 1000;
                if (!best || wert > best.wert) best = { blatt: bi, kopf: zi, wert };
            });
        });
        return best;
    }

    function adresse(s) {
        const t = String(s).replace(/\n/g, " / ").replace(/^[^:\/]*:\s*/, "").trim();
        const m = t.match(/^(.*?)\s*[\/,|·]\s*(?:D[- ])?(\d{5})\s+(.+)$/);
        return m ? { strasse: m[1], plz: m[2], ort: m[3] } : { strasse: t, plz: "", ort: "" };
    }

    function tabelle(blaetter, nur) {
        const f = finden(blaetter, nur);
        if (!f) throw new Error("In der Liste steht nichts.");
        const b = blaetter[f.blatt];
        const spalten = b.zeilen[f.kopf].map(sauber);
        const zuordnung = zuordnen(spalten);
        const fehler = {};
        for (const [z, s, art] of b.fehler || []) (fehler[z] = fehler[z] || []).push({ spalte: s, art });
        const personen = [], uebersprungen = [];
        const hatNamen = zuordnung.name !== undefined || zuordnung.vorname !== undefined;
        for (let i = f.kopf + 1; i < b.zeilen.length; i++) {
            const werte = spalten.map((_, s) => sauber(b.zeilen[i][s]));
            // Leere Hilfsspalten „Strasse/PLZ/Ort …adresse“ (Formel ohne Ergebnis) aus der Sammelspalte ableiten.
            spalten.forEach((s, nr) => {
                const m = norm(s).match(/^(strasse|plz|ort)(.*adresse)$/);
                const aus = m ? spalten.findIndex((x) => norm(x) === m[2]) : -1;
                if (aus >= 0 && !werte[nr] && werte[aus]) werte[nr] = adresse(werte[aus])[m[1]];
            });
            const felder = {};
            for (const [feld] of FELDER) felder[feld] = zuordnung[feld] === undefined ? "" : werte[zuordnung[feld]];
            const ist = hatNamen ? felder.name || felder.vorname : Object.keys(zuordnung).some((k) => felder[k]);
            if (!ist) {
                // Nur melden, wenn neben den Formelresten echte Angaben stehen.
                if (felder.email || felder.mobil || felder.funktion || felder.abteilung) uebersprungen.push(i + 1);
                continue;
            }
            if (felder.adresse && !(felder.strasse && felder.plz && felder.ort)) {
                const a = adresse(felder.adresse);
                for (const k of ["strasse", "plz", "ort"]) if (!felder[k]) felder[k] = a[k];
            }
            personen.push({ zeile: i + 1, werte, felder, fehler: (fehler[i] || []).filter((x) => x.spalte < spalten.length) });
        }
        return { blatt: f.blatt, kopf: f.kopf, spalten, zuordnung, personen, uebersprungen };
    }

    // <<Name>> → Spalte dieses Namens, sonst gleichbedeutendes Feld (<<Nachname>>), sonst die einzige Überschrift,
    // die so anfängt (<<Strasse Post>> → „Strasse Postadresse“). null = unbekannt.
    function nachschlagen(tab, person, name) {
        const n = norm(name);
        if (!n) return null;
        const i = tab.spalten.findIndex((s) => norm(s) === n);
        if (i >= 0) {
            const feld = Object.keys(tab.zuordnung).find((k) => tab.zuordnung[k] === i) || "";
            return { wert: person ? person.werte[i] : "", feld, spalte: i };
        }
        const f = FELDER.find((x) => x[2].indexOf(n) >= 0);
        if (f && (tab.zuordnung[f[0]] !== undefined || (tab.zuordnung.adresse !== undefined && ["strasse", "plz", "ort"].indexOf(f[0]) >= 0)))
            return { wert: person ? person.felder[f[0]] : "", feld: f[0], spalte: tab.zuordnung[f[0]] };
        // Postspalten nur, wenn ausdrücklich danach gefragt ist.
        const k = n.length < 3 ? [] : tab.spalten.map((s, j) => j).filter((j) => {
            const h = norm(tab.spalten[j]);
            return h.startsWith(n) && (n.indexOf("post") >= 0 || !/post(?!leit)/.test(h));
        });
        if (k.length === 1) return { wert: person ? person.werte[k[0]] : "", feld: "", spalte: k[0] };
        return null;
    }

    const PLATZHALTER = () => /<<[ \t]*([^<>«»\r\n]+?)[ \t]*>>|«[ \t]*([^<>«»\r\n]+?)[ \t]*»/g;

    function platzhalter(texte) {
        const namen = [];
        for (const t of texte) {
            const re = PLATZHALTER();
            let m;
            while ((m = re.exec(t))) { const n = m[1] || m[2]; if (namen.indexOf(n) < 0) namen.push(n); }
        }
        return namen;
    }

    // Mögliche Trennstellen einer gefüllten Zeile, beste zuerst. von/bis relativ zum Zeilenanfang.
    function brueche(zeile, werte) {
        const k = [], mitte = zeile.length / 2;
        const inWert = (i) => werte.find((w) => i >= w.von && i < w.bis);
        const fest = (i) => { const w = inWert(i); return !!w && NICHT_TRENNEN.indexOf(w.feld) >= 0; };
        const trenner = /[ \u00a0]*[|·•][ \u00a0]*|[ \u00a0]+[\/–—-][ \u00a0]+/g;
        const belegt = [];
        let m;
        while ((m = trenner.exec(zeile))) {
            belegt.push([m.index, trenner.lastIndex]);
            if (m.index > 0 && trenner.lastIndex < zeile.length) k.push({ von: m.index, bis: trenner.lastIndex, rang: 1 });
        }
        for (let i = 1; i < zeile.length - 1; i++) {
            if (fest(i)) continue;
            if (zeile[i] === " " && !belegt.some((b) => i >= b[0] && i < b[1])) {
                const vor = zeile.slice(0, i).split(/\s+/).pop(), nach = zeile.slice(i + 1).split(/\s+/)[0];
                // Nicht vor Hausnummern und Telefonnummern, nicht nach PLZ, „Dr.“ oder einer Beschriftung.
                if (!vor || !nach || /^[+\d(]/.test(nach) || /^\d{5}$/.test(vor) || /[.:]$/.test(vor)) continue;
                const dahinter = werte.find((w) => w.von === i + 1), drin = inWert(i);
                const rang = dahinter && dahinter.feld === "name" ? 0 : /[,;]$/.test(vor) ? 1 : !drin ? 2
                    : drin.feld === "name" || drin.feld === "vorname" ? 4 : 3;
                k.push({ von: i, bis: i + 1, rang });
            } else if ((zeile[i] === "/" || zeile[i] === "-") && /[a-zA-ZÀ-ÿ]{2}$/.test(zeile.slice(0, i)) &&
                       /^[a-zA-ZÀ-ÿ]{2}/.test(zeile.slice(i + 1))) {
                k.push({ von: i + 1, bis: i + 1, rang: 3 });
            }
        }
        k.sort((a, b) => a.rang - b.rang || Math.abs(a.von - mitte) - Math.abs(b.von - mitte));
        return k.map(({ von, bis }) => ({ von, bis }));
    }

    // Ein Textabschnitt der Vorlage + eine Person → Änderungen (Vorlagenpositionen), Solltext, Zeileninfos.
    // suche(name) → { wert, feld } oder null (dann bleibt der Platzhalter stehen; vorher prüfen!).
    function fuellen(text, suche) {
        const weg = new Array(text.length).fill(false);
        const ersetzen = [];
        const tilge = (von, bis) => { for (let i = von; i < bis; i++) weg[i] = true; };
        const LEER = "(?:[ \\u00a0]*[,;][ \\u00a0]*|[ \\u00a0]+[\\/–—-][ \\u00a0]+|[ \\u00a0]+)";
        const danach = new RegExp("^" + LEER), davor = new RegExp(LEER + "$");

        const zeilen = /([^\r\n]*)([\r\n]|$)/g;
        let z;
        while ((z = zeilen.exec(text))) {
            const start = z.index, rumpf = z[1], ende = start + rumpf.length;
            const re = PLATZHALTER(), ph = [];
            let m;
            while ((m = re.exec(rumpf))) {
                const t = suche(m[1] || m[2]);
                if (t) ph.push({ von: start + m.index, bis: start + re.lastIndex, wert: t.wert, feld: t.feld });
            }
            if (ph.length && ph.every((p) => !p.wert)) {
                // Zeile entfällt samt genau einem Umbruch.
                if (z[2] === "\n") tilge(start, ende + 1);
                else {
                    tilge(start, ende);
                    let v = start - 1;
                    while (v >= 0 && weg[v]) v--;
                    if (v >= 0 && text[v] === "\n") weg[v] = true;
                    else if (z[2] === "\r") weg[ende] = true;
                    else if (v >= 0) weg[v] = true;
                }
            } else if (ph.length) {
                // Abschnitte zwischen | · • : einer ohne jeden Wert fällt samt Trennzeichen weg.
                const sep = /[ \u00a0]*[|·•][ \u00a0]*/g;
                const teile = [], trenner = [];
                let s, a = start;
                while ((s = sep.exec(rumpf))) {
                    teile.push([a, start + s.index]);
                    trenner.push([start + s.index, start + sep.lastIndex]);
                    a = start + sep.lastIndex;
                }
                teile.push([a, ende]);
                const leer = teile.map(([x, y]) => {
                    const drin = ph.filter((p) => p.von >= x && p.bis <= y);
                    return drin.length > 0 && drin.every((p) => !p.wert);
                });
                teile.forEach(([x, y], i) => {
                    if (!leer[i]) return;
                    tilge(x, y);
                    const vorher = leer.slice(0, i).some((l) => !l);
                    const t = trenner[vorher ? i - 1 : i];
                    if (t) tilge(t[0], t[1]);
                });
                for (const p of ph) {
                    if (p.wert) { ersetzen.push({ von: p.von, bis: p.bis, text: p.wert, feld: p.feld }); continue; }
                    if (weg[p.von]) continue;
                    tilge(p.von, p.bis);
                    const [x, y] = teile.find(([x, y]) => p.von >= x && p.bis <= y) || [start, ende];
                    const rest = (von, bis) => { const o = []; for (let i = von; i < bis; i++) if (!weg[i]) o.push(i); return o; };
                    const hinten = rest(p.bis, y), tHinten = hinten.map((i) => text[i]).join("");
                    const h = tHinten.match(danach);
                    if (h && h[0].length < tHinten.length) { for (let i = 0; i < h[0].length; i++) weg[hinten[i]] = true; continue; }
                    const vorn = rest(x, p.von), v = vorn.map((i) => text[i]).join("").match(davor);
                    if (v) for (let i = vorn.length - v[0].length; i < vorn.length; i++) weg[vorn[i]] = true;
                }
            }
            if (z[2] === "") break;
        }

        // Solltext bauen und merken, wo die Werte stehen.
        let soll = "", i = 0;
        const bereiche = [];
        const nachPos = new Map(ersetzen.map((e) => [e.von, e]));
        while (i < text.length) {
            const e = nachPos.get(i);
            if (e) {
                bereiche.push({ von: soll.length, bis: soll.length + e.text.length, feld: e.feld });
                soll += e.text;
                i = e.bis;
            } else {
                if (!weg[i]) soll += text[i];
                i++;
            }
        }
        const edits = ersetzen.map((e) => ({ von: e.von, bis: e.bis, text: e.text }));
        for (let a = 0; a < text.length; a++) {
            if (!weg[a]) continue;
            let b = a;
            while (b < text.length && weg[b]) b++;
            edits.push({ von: a, bis: b, text: "" });
            a = b - 1;
        }
        edits.sort((a, b) => b.von - a.von);

        let pos = 0;
        const info = soll.split(/[\r\n]/).map((zeile) => {
            const a = pos, b = a + zeile.length;
            pos = b + 1;
            const werte = bereiche.filter((w) => w.von < b && w.bis > a)
                .map((w) => ({ von: Math.max(0, w.von - a), bis: Math.min(zeile.length, w.bis - a), feld: w.feld }));
            return { wert: werte.length > 0, brueche: werte.length ? brueche(zeile, werte) : [] };
        });
        return { edits, soll, zeilen: info };
    }

    // vCard 3.0 als Text für den QR-Code. InDesigns eigene vCard-Funktion kennt weder Titel noch Abteilung noch Fax.
    function vcard(person) {
        const f = person.felder;
        const t = (s) => String(s || "").replace(/\n/g, " ");
        const m = (s) => t(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,");
        const z = ["BEGIN:VCARD", "VERSION:3.0",
            "N:" + m(f.name) + ";" + m(f.vorname) + ";;" + m(f.titel) + ";",
            "FN:" + m([f.titel, f.vorname, f.name].filter((x) => x).join(" "))];
        const dazu = (wert, zeile) => { if (wert) z.push(zeile); };
        dazu(f.firma || f.abteilung, "ORG:" + m(f.firma) + (f.abteilung ? ";" + m(f.abteilung) : ""));
        dazu(f.funktion, "TITLE:" + m(f.funktion));
        dazu(f.mobil, "TEL;TYPE=CELL:" + t(f.mobil));
        dazu(f.telefon, "TEL;TYPE=WORK,VOICE:" + t(f.telefon));
        dazu(f.fax, "TEL;TYPE=WORK,FAX:" + t(f.fax));
        dazu(f.email, "EMAIL;TYPE=INTERNET:" + t(f.email));
        dazu(f.strasse || f.ort || f.plz, "ADR;TYPE=WORK:;;" + m(f.strasse) + ";" + m(f.ort) + ";;" + m(f.plz) + ";" + m(f.land));
        dazu(f.website, "URL:" + t(f.website));
        return z.concat("END:VCARD").join("\r\n");
    }

    function dateiname(person) {
        const f = person.felder;
        const n = [f.name, f.vorname].filter((x) => x).join("_") || "Karte_Zeile_" + person.zeile;
        return n.replace(/[\/\\:*?"<>|\u0000-\u001f]+/g, "-").replace(/^[ .]+|[ .]+$/g, "").slice(0, 120) || "Karte";
    }

    // Alle Aufträge für den Kern: je Person die gefüllten Textabschnitte, die QR-Daten und Hinweise zur Liste.
    function auftraege(tab, texte) {
        const namen = platzhalter(texte);
        const unbekannt = namen.filter((n) => !nachschlagen(tab, null, n));
        const genutzt = new Set(namen.map((n) => nachschlagen(tab, null, n)).filter((t) => t).map((t) => t.spalte));
        const hinweise = [];
        const personen = tab.personen.map((person) => {
            const suche = (n) => nachschlagen(tab, person, n);
            const datei = dateiname(person).replace(/%/g, "-");
            for (const f of person.fehler) {
                if (person.werte[f.spalte]) continue;   // abgeleitet, fehlt also nicht
                const feld = Object.keys(tab.zuordnung).find((k) => tab.zuordnung[k] === f.spalte);
                if (genutzt.has(f.spalte) || (feld && !person.felder[feld]))
                    hinweise.push({ datei, text: "„" + tab.spalten[f.spalte] + "“ ist leer: Formel " + f.art });
            }
            return { datei, stories: texte.map((t) => fuellen(t, suche)), qr: vcard(person) };
        });
        // Wo der Platzhalter anders heißt als die Spalte: zum Gegenlesen im Bedienfeld.
        const zuordnung = [];
        for (const n of namen) {
            const t = nachschlagen(tab, null, n);
            const spalte = t && (tab.spalten[t.spalte] || tab.spalten[tab.zuordnung.adresse]);
            if (spalte && norm(spalte) !== norm(n)) zuordnung.push("<<" + n + ">> ← " + spalte);
        }
        return { unbekannt, personen, hinweise, zuordnung };
    }

    // Bogenvorgaben in mm. „drehbar“: quer nehmen, wenn es hoch nicht passt.
    const VORGABEN = {
        a3_2x5: { titel: "A3 · 2 × 5", b: 297, h: 420, spalten: 2, zeilen: 5 },
        a3_3x7: { titel: "A3 · 3 × 7", b: 297, h: 420, spalten: 3, zeilen: 7 },
        a4_2x5: { titel: "A4 · 2 × 5", b: 210, h: 297, spalten: 2, zeilen: 5 },
        sra_3x7: { titel: "32 × 45 cm · 3 × 7", b: 320, h: 450, spalten: 3, zeilen: 7 },
        frei: { titel: "frei" }
    };

    const zahl = (s, ersatz) => {
        const t = String(s === undefined ? "" : s).trim().replace(",", ".");
        return t !== "" && isFinite(Number(t)) ? Number(t) : ersatz;
    };

    /* Ausschießplan, alle Maße in Punkt.
       o = { personen, rueck, breite, hoehe, bogenB, bogenH, spalten, zeilen, abstand, anschnitt, modus, kopien, drehbar }
       Druck-PDF: je Person erst Vorder-, dann (wenn rueck) Rückseite; „quelle“ ist deren Seitenzahl ab 1. */
    function nutzen(o) {
        const { personen, rueck, breite, hoehe, spalten, zeilen } = o;
        const abstand = o.abstand || 0, anschnitt = o.anschnitt || 0;
        if (!(spalten >= 1 && zeilen >= 1 && spalten % 1 === 0 && zeilen % 1 === 0))
            throw new Error("Spalten und Zeilen müssen ganze Zahlen ab 1 sein.");
        if (abstand < 0 || anschnitt < 0) throw new Error("Abstand und Anschnitt dürfen nicht negativ sein.");
        if (!(personen >= 1)) throw new Error("Keine Karte für den Nutzenbogen.");
        const feldB = spalten * breite + (spalten - 1) * abstand, feldH = zeilen * hoehe + (zeilen - 1) * abstand;
        const passt = (B, H) => (B - feldB) / 2 >= anschnitt - 0.01 && (H - feldH) / 2 >= anschnitt - 0.01;
        let B = o.bogenB, H = o.bogenH;
        if (!passt(B, H) && o.drehbar && passt(H, B)) { B = o.bogenH; H = o.bogenB; }
        const mm = (pt) => String(Math.round(pt / PT * 10) / 10).replace(".", ",");
        if (!passt(B, H)) throw new Error("Passt nicht auf den Bogen: " + spalten + " × " + zeilen + " Karten brauchen " +
            mm(feldB + 2 * anschnitt) + " × " + mm(feldH + 2 * anschnitt) + " mm, der Bogen hat " + mm(B) + " × " + mm(H) +
            " mm. Weniger Nutzen, kleineren Abstand oder größeren Bogen wählen.");

        const links = (B - feldB) / 2, oben = (H - feldH) / 2;
        const innen = Math.min(anschnitt, abstand / 2);
        const platz = (r, c, quelle) => {
            const x = links + c * (breite + abstand), y = oben + r * (hoehe + abstand);
            return { quelle, x, y, rahmen: [
                y - (r === 0 ? anschnitt : innen), x - (c === 0 ? anschnitt : innen),
                y + hoehe + (r === zeilen - 1 ? anschnitt : innen), x + breite + (c === spalten - 1 ? anschnitt : innen)] };
        };
        const jePerson = rueck ? 2 : 1, je = spalten * zeilen;
        const vorn = (p) => p * jePerson + 1, hinten = (p) => p * jePerson + 2;
        const seiten = [];
        let boegen;
        if (o.modus === "gemischt") {
            const kopien = Math.max(1, Math.floor(o.kopien || 1));
            const alle = personen * kopien;
            boegen = Math.ceil(alle / je);
            if (boegen > 500) throw new Error("Das wären " + boegen + " Bögen. „Karten je Person“ verkleinern.");
            for (let b = 0; b < boegen; b++) {
                const v = [], h = [];
                for (let s = 0; s < je; s++) {
                    // Stapelschnitt: Platz s trägt über alle Bögen hinweg die nächsten Karten.
                    const k = s * boegen + b;
                    if (k >= alle) continue;
                    const p = Math.floor(k / kopien), r = Math.floor(s / spalten), c = s % spalten;
                    v.push(platz(r, c, vorn(p)));
                    if (rueck) h.push(platz(r, spalten - 1 - c, hinten(p)));
                }
                seiten.push(v);
                if (rueck) seiten.push(h);
            }
        } else {
            boegen = personen;
            for (let p = 0; p < personen; p++) {
                const voll = (quelle) => {
                    const l = [];
                    for (let r = 0; r < zeilen; r++) for (let c = 0; c < spalten; c++) l.push(platz(r, c, quelle));
                    return l;
                };
                seiten.push(voll(vorn(p)));
                if (rueck) seiten.push(voll(hinten(p)));
            }
        }

        // Schnittmarken nur außerhalb des Nutzenfelds, mindestens um den Anschnitt abgerückt.
        const marken = [], warnungen = [];
        const ab = Math.max(anschnitt, 2 * PT);
        const schnitte = (start, mass, n) => {
            const l = [];
            for (let i = 0; i < n; i++) for (const w of [start + i * (mass + abstand), start + i * (mass + abstand) + mass])
                if (!l.some((x) => Math.abs(x - w) < 0.05)) l.push(w);
            return l;
        };
        const lang = (rand) => Math.min(5 * PT, rand - ab);
        const lv = lang(oben), lh = lang(links);
        if (lv >= 1.5 * PT) for (const x of schnitte(links, breite, spalten))
            marken.push([x, oben - ab - lv, x, oben - ab], [x, H - oben + ab, x, H - oben + ab + lv]);
        if (lh >= 1.5 * PT) for (const y of schnitte(oben, hoehe, zeilen))
            marken.push([links - ab - lh, y, links - ab, y], [B - links + ab, y, B - links + ab + lh, y]);
        if (lv < 1.5 * PT || lh < 1.5 * PT) warnungen.push("Der Bogenrand reicht nicht für alle Schnittmarken.");
        return { bogenB: B, bogenH: H, seiten, marken, boegen, warnungen };
    }

    aus.kartenLogik = { PT, FELDER, VORGABEN, norm, sauber, zuordnen, tabelle, adresse, nachschlagen, platzhalter, brueche,
                        fuellen, vcard, dateiname, auftraege, nutzen, zahl };
})(typeof window !== "undefined" ? window : module.exports);
