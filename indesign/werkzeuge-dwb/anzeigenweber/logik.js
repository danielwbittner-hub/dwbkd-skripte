// Anzeigenweber dwb: Anzeigen fester Größe verteilen. Reine Logik ohne InDesign, deterministisch, Maße in mm.
// Anzeigen werden nur verschoben: die Logik kennt b und h und gibt ausschließlich Positionen zurück.
//
// Gepackt wird in „Außen-Koordinaten“: u = Abstand vom äußeren Satzspiegelrand, v = Abstand von unten.
// Dadurch spiegeln sich linke und rechte Seite von selbst. Aufbau je Seite: Bänder von unten nach oben,
// außen angeschlagen, nach oben nur schmaler (Fußband oder Winkel); darüber bleiben ganze Textspalten.
(function (aus) {
    "use strict";
    const EPS = 0.05;          // Rechenungenauigkeit
    const TOL = 0.5;           // Spaltenbreiten sind krumm (66,25 mm)
    const MIN_TEXT = 50;       // niedrigere Textreste über Anzeigen sehen nach Lücke aus

    function zufall(saat) {    // mulberry32
        let a = saat >>> 0;
        return () => {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function hash(s) {
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
        return h >>> 0;
    }
    const nachId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const summe = (liste, fn) => liste.reduce((s, x) => s + fn(x), 0);

    // Wo ist außen, und was gilt als Doppelseite?
    // p: { nr (0 = erste Seite), bogen, platz (im Druckbogen), anzahl (Seiten im Bogen), seite: "links"|"rechts"|"" }
    function seitenLage(p, facing) {
        const parit = p.nr % 2 ? "links" : "rechts";
        if (p.anzahl > 1)
            return { aussen: p.platz === 0 ? "links" : p.platz === p.anzahl - 1 ? "rechts" : parit, paar: "b" + p.bogen };
        if (facing && p.seite) return { aussen: p.seite, paar: "b" + p.bogen };
        return { aussen: parit, paar: "d" + Math.ceil(p.nr / 2) };   // Einzelseiten: 1 | 2+3 | 4+5 …
    }

    // Spalten als Abstände vom Außenrand, von außen nach innen.
    function spaltenKanten(s) {
        const rechts = s.aussen === "rechts", x1 = s.satz.x + s.satz.b;
        return s.spalten
            .map(([a, b]) => (rechts ? { von: x1 - b, bis: x1 - a } : { von: a - s.satz.x, bis: b - s.satz.x }))
            .sort((p, q) => p.bis - q.bis);
    }
    const nachAussen = (s, r) => ({
        u: s.aussen === "rechts" ? s.satz.x + s.satz.b - r.x - r.b : r.x - s.satz.x,
        v: s.satz.y + s.satz.h - r.y - r.h, w: r.b, h: r.h
    });
    const vonAussen = (s, p) => ({
        x: s.aussen === "rechts" ? s.satz.x + s.satz.b - p.u - p.w : s.satz.x + p.u,
        y: s.satz.y + s.satz.h - p.v - p.h
    });

    // Waagerecht freie Strecken für ein Band [boden, boden+h], Festplätze ausgespart.
    function freieStrecken(hindernisse, boden, h, maxB, g) {
        let strecken = [[0, maxB]];
        for (const o of hindernisse) {
            if (o.v >= boden + h + g - EPS || o.v + o.h + g - EPS <= boden) continue;
            const a = o.u - g, b = o.u + o.w + g, neu = [];
            for (const [s, e] of strecken) {
                if (b <= s || a >= e) { neu.push([s, e]); continue; }
                if (a - s > EPS) neu.push([s, a]);
                if (e - b > EPS) neu.push([b, e]);
            }
            strecken = neu;
        }
        return strecken;
    }

    // Füllt Bänder in der gegebenen Reihenfolge. Jedes Band besteht aus Stapeln nebeneinander.
    // Rückgabe: Positionen, oder null, wenn nicht alles passt.
    function baender(s, folge, hindernisse, o) {
        const W = s.satz.b, H = s.satz.h, g = o.g;
        const kanten = spaltenKanten(s), breiten = kanten.map((k) => k.bis);
        const inSpalten = (b) => { const x = breiten.find((k) => k + TOL >= b); return x === undefined ? W : Math.min(x, W); };
        const rest = folge.slice(), pos = [];
        let boden = 0, maxB = Math.min(o.maxErstes, W);
        while (rest.length) {
            let start = -1, strecken = null;
            for (let i = 0; i < rest.length && start < 0; i++) {
                const a = rest[i];
                if (boden + a.h > H + EPS) continue;
                const f = freieStrecken(hindernisse, boden, a.h, maxB, g);
                if (f.some(([x, y]) => a.w <= y - x + EPS)) { start = i; strecken = f; }
            }
            if (start < 0) {                      // über den nächsten Festplatz steigen
                const hoeher = hindernisse.map((q) => q.v + q.h + g).filter((t) => t > boden + EPS);
                if (!hoeher.length) break;
                boden = Math.min(...hoeher);
                continue;
            }
            const h = rest[start].h;
            const felder = strecken.map(([a, e]) => ({ a, e, stapel: [], belegt: 0 }));
            const einfuegen = (t) => {
                let ziel = null, feld = null;     // erst auf den höchsten Stapel, der noch Luft hat
                for (const f of felder) for (const st of f.stapel) {
                    const breit = Math.max(st.w, t.w);
                    if (st.h + g + t.h > h + EPS || breit - st.w > 15 || f.belegt - st.w + breit > f.e - f.a + EPS) continue;
                    if (!ziel || st.h > ziel.h) { ziel = st; feld = f; }
                }
                if (ziel) {
                    const breit = Math.max(ziel.w, t.w);
                    feld.belegt += breit - ziel.w;
                    ziel.w = breit;
                    ziel.h += g + t.h;
                    ziel.teile.push(t);
                    return true;
                }
                for (const f of felder) {
                    const neu = f.belegt + (f.stapel.length ? g : 0) + t.w;
                    if (neu <= f.e - f.a + EPS) { f.stapel.push({ w: t.w, h: t.h, teile: [t] }); f.belegt = neu; return true; }
                }
                return false;
            };
            einfuegen(rest.splice(start, 1)[0]);
            for (let i = 0; i < rest.length;) {
                if (rest[i].h <= h + EPS && einfuegen(rest[i])) rest.splice(i, 1); else i++;
            }

            const genutzt = Math.max(0, ...felder.filter((f) => f.stapel.length).map((f) => f.a + f.belegt));
            const bandBreite = Math.min(maxB, inSpalten(genutzt));
            for (const f of felder) {
                if (!f.stapel.length) continue;
                const wunsch = (st) => (st.teile.some((t) => t.lage === "aussen") ? 1 : 0);
                f.stapel.sort((x, y) => wunsch(y) - wunsch(x) || y.h - x.h);   // außen hoch, nach innen fallend
                const n = f.stapel.length;
                const ende = Math.min(f.e, Math.max(bandBreite, f.a + f.belegt));
                const luecke = n > 1 ? (ende - f.a - summe(f.stapel, (st) => st.w)) / (n - 1) : 0;
                const aufSpalten = felder.length === 1 && f.a === 0 ? spaltenPlaetze(kanten, f.stapel, ende, g) : null;
                let u = f.a;
                f.stapel.forEach((st, i) => {
                    if (aufSpalten) u = aufSpalten[i];
                    const teile = st.teile.slice().sort((x, y) =>
                        (y.lage === "unten") - (x.lage === "unten") || y.w * y.h - x.w * x.h || nachId(x, y));
                    const luft = h - summe(teile, (t) => t.h);
                    // Stapel bündig auf Bandhöhe ziehen, solange die Lücken ruhig bleiben.
                    const vl = teile.length > 1 && luft / (teile.length - 1) <= 3 * g ? luft / (teile.length - 1) : g;
                    const innen = n > 1 && i === n - 1;
                    let v = boden;
                    for (const t of teile) {
                        pos.push({ id: t.id, u: innen ? u + st.w - t.w : u, v, w: t.w, h: t.h, lage: t.lage });
                        v += t.h + vl;
                    }
                    u += st.w + luecke;
                });
            }
            boden += h + g;
            maxB = Math.min(bandBreite, o.maxOben);
        }
        return rest.length ? null : pos;
    }

    // Passt jeder Stapel in eigene Spalten, steht er auf der Spaltenkante (der letzte bündig innen).
    function spaltenPlaetze(kanten, stapel, ende, g) {
        const plaetze = [];
        let i = 0;
        for (const st of stapel) {
            let j = i;
            while (j < kanten.length && kanten[j].bis - kanten[i].von + TOL < st.w) j++;
            if (j >= kanten.length || kanten[j].bis > ende + TOL) return null;
            plaetze.push(kanten[i].von);
            i = j + 1;
        }
        const n = stapel.length;
        if (n > 1) {
            plaetze[n - 1] = ende - stapel[n - 1].w;
            if (plaetze[n - 1] < plaetze[n - 2] + stapel[n - 2].w + g - TOL) return null;
        }
        return plaetze;
    }

    // Zweiter Weg für volle Seiten: jede Anzeige so tief wie möglich, dann so weit außen wie möglich.
    // Erlaubte Lagen: außen, auf Spaltenkanten oder direkt neben einer Nachbarin.
    function gelegt(s, folge, hindernisse, g) {
        const W = s.satz.b, H = s.satz.h, kanten = spaltenKanten(s), pos = [];
        for (const a of folge) {
            const belegt = pos.concat(hindernisse);
            const stellen = [0].concat(kanten.map((k) => k.von), kanten.map((k) => Math.min(k.bis, W) - a.w),
                belegt.map((q) => q.u + q.w + g));
            let best = null;
            for (const u of stellen) {
                if (u < -EPS || u + a.w > W + EPS) continue;
                let v = 0;
                for (const q of belegt) if (u < q.u + q.w + g - EPS && u + a.w + g - EPS > q.u) v = Math.max(v, q.v + q.h + g);
                if (v + a.h > H + EPS) continue;
                if (!best || v < best.v - EPS || (v < best.v + EPS && u < best.u - EPS)) best = { u, v };
            }
            if (!best) return null;
            pos.push({ id: a.id, u: best.u, v: best.v, w: a.w, h: a.h, lage: a.lage });
        }
        return pos;
    }

    const wunschVerletzt = (p) => (p.lage === "unten" && p.v > TOL) || (p.lage === "aussen" && p.u > TOL);

    // Höhe des Anzeigenblocks je Spalte.
    function spaltenHoehen(s, rechtecke) {
        return spaltenKanten(s).map((k) => {
            let t = 0;
            for (const r of rechtecke) if (r.u < k.bis - TOL && r.u + r.w > k.von + TOL) t = Math.max(t, r.v + r.h);
            return { von: k.von, bis: k.bis, t };
        });
    }

    // Kleiner = ruhiger: wenig Weiß im Block, keine Textschnipsel, wenige Stufen.
    function kosten(s, pos, hindernisse, form, g) {
        const alle = pos.concat(hindernisse), H = s.satz.h, A = s.satz.b * H;
        const sp = spaltenHoehen(s, alle), max = Math.max(0, ...sp.map((k) => k.t));
        let block = 0, stufe = 0, vor = 0, schnipsel = 0;
        for (const k of sp) {
            block += (k.bis - vor) * k.t;
            if (k.t > EPS) stufe += (k.bis - vor) * (max - k.t);
            vor = k.bis;
            const frei = H - k.t - g;
            if (k.t > EPS && frei > EPS && frei < MIN_TEXT) schnipsel++;
        }
        let wert = Math.max(0, block - summe(alle, (r) => r.w * r.h)) / A;
        // Nach innen soll der Block nicht wieder ansteigen (Textfeld bleibt eine Treppe).
        for (let i = 1; i < sp.length; i++) if (sp[i].t > sp[i - 1].t + 1) wert += 0.03;
        wert += 0.15 * schnipsel + 0.01 * (new Set(sp.map((k) => Math.round(k.t))).size - 1) + 0.02 * max / H;
        // Fußband = oben gerade und möglichst alles auf der Grundlinie. Nur belegte Spalten zählen,
        // damit eine einzelne Anzeige auf einer leeren Seite erlaubt bleibt (gleichmäßige Verteilung).
        if (form === "band") wert += stufe / A + 0.08 * pos.filter((p) => p.v > TOL).length;
        return wert + 2 * pos.filter(wunschVerletzt).length;
    }

    function mischen(liste, r) {
        const a = liste.slice();
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
    }

    // Beste Anordnung genau dieser Anzeigen auf einer Seite, oder null.
    function packSeite(s, teile, hindernisse, o) {
        const breiten = spaltenKanten(s).map((k) => k.bis);
        const nachHoehe = (a, b) => b.h - a.h || b.w - a.w || nachId(a, b);
        const r = zufall(hash(o.saat + "|" + s.nr + "|" + teile.map((t) => t.id).sort().join(",")));
        const folgen = [
            teile.slice().sort(nachHoehe),
            teile.slice().sort((a, b) => b.w - a.w || nachHoehe(a, b)),
            teile.slice().sort((a, b) => b.w * b.h - a.w * a.h || nachHoehe(a, b))
        ];
        for (let i = 0; i < 3; i++) folgen.push(mischen(folgen[0], r));
        const rang = (t) => (t.lage === "unten" ? 0 : t.lage === "aussen" ? 1 : 2);
        if (teile.some((t) => rang(t) < 2)) for (const f of folgen.slice()) folgen.push(f.slice().sort((a, b) => rang(a) - rang(b)));
        // Winkel: über dem Fußband nur noch die äußere(n) Spalte(n).
        const maxOben = o.form === "winkel" ? breiten[Math.max(0, Math.floor(breiten.length / 2) - 1)] : s.satz.b;
        let best = null;
        const pruefe = (pos, aufschlag = 0) => {
            if (!pos) return;
            const k = kosten(s, pos, hindernisse, o.form, o.g) + aufschlag + r() * 1e-4;
            if (!best || k < best.kosten) best = { pos, kosten: k };
        };
        for (const folge of folgen) {
            for (const maxErstes of breiten) pruefe(baender(s, folge, hindernisse, { g: o.g, maxErstes, maxOben }));
            // Aufschlag: Bänder sind bündiger gesetzt und gewinnen bei Gleichstand.
            if (o.form !== "winkel") pruefe(gelegt(s, folge, hindernisse, o.g), 0.02);
        }
        return best;
    }

    const woerter = (s) => String(s || "").toLowerCase().split(/[,;]/).map((t) => t.trim()).filter(Boolean);
    const stoert = (a, b) =>
        woerter(a.verbot).some((w) => woerter(b.kennwort).includes(w)) ||
        woerter(b.verbot).some((w) => woerter(a.kennwort).includes(w));

    // eingabe: { seiten: [{nr, name, aussen, paar, im, satz:{x,y,b,h}, spalten:[[x0,x1],…]}],
    //            anzeigen: [{id, name, b, h, x, y, nr (-1 = Montagefläche), fest, kennwort, verbot, lage}],
    //            anteil (0..1), abstand, form: "auto"|"band"|"winkel", start }
    // Anzeigen auf Seiten außerhalb des Bereichs und Festplätze bleiben, wo sie sind.
    function verteile(eingabe) {
        const g = eingabe.abstand, grenze = eingabe.anteil, form = eingabe.form || "auto", start = eingabe.start || 1;
        const nachNr = new Map(eingabe.seiten.map((s) => [s.nr, s]));
        const bereich = eingabe.seiten.filter((s) => s.im);
        if (!bereich.length) throw new Error("Im Seitenbereich liegt keine Seite.");
        const fest = [], frei = [];
        for (const a of eingabe.anzeigen) {
            const s = nachNr.get(a.nr);
            if (a.fest || (s && !s.im)) { if (s) fest.push(a); }
            else frei.push(a);
        }
        frei.sort(nachId);

        const flaecheVon = (s) => s.satz.b * s.satz.h;
        const passt = (a, s) => a.b <= s.satz.b + EPS && a.h <= s.satz.h + EPS;
        const hindernisse = new Map(bereich.map((s) => [s.nr, fest.filter((a) => a.nr === s.nr).map((a) => nachAussen(s, a))]));
        const festAufBogen = new Map();
        for (const a of fest) {
            const paar = nachNr.get(a.nr).paar;
            festAufBogen.set(paar, (festAufBogen.get(paar) || []).concat(a));
        }
        const gemerkt = new Map();
        const pack = (s, teile) => {
            const schluessel = s.nr + "|" + teile.map((t) => t.id).sort().join(",");
            if (!gemerkt.has(schluessel))
                gemerkt.set(schluessel, packSeite(s, teile.map((a) => ({ id: a.id, w: a.b, h: a.h, lage: a.lage || "egal" })),
                    hindernisse.get(s.nr), { g, form, saat: start }));
            return gemerkt.get(schluessel);
        };

        // Nachbarn auf der Doppelseite: Festplätze (auch außerhalb des Bereichs) und schon verteilte.
        const nachbarn = (s, belegung) => (festAufBogen.get(s.paar) || [])
            .concat(...bereich.filter((q) => q.paar === s.paar).map((q) => belegung.get(q.nr).teile));

        const festFlaeche = (s) => summe(fest.filter((a) => a.nr === s.nr), (a) => a.b * a.h);
        const anzeigenDer = new Map(bereich.map((s) => [s.nr, festFlaeche(s)]));
        // Eine Seite mit genau diesen Anzeigen, oder null, wenn Anteil oder Platz nicht reichen.
        const blatt = (s, teile) => {
            const A = flaecheVon(s), flaeche = anzeigenDer.get(s.nr) + summe(teile, (a) => a.b * a.h);
            if (teile.length && (flaeche / A > grenze + 1e-9 || !teile.every((a) => passt(a, s)))) return null;
            const p = pack(s, teile);
            if (!p && teile.length) return null;
            return { teile, pos: p ? p.pos : [], kosten: p ? p.kosten : 0, flaeche };
        };
        // Steht auf der Seite etwas neben einer Anzeige, neben die es nicht darf? (Festplätze untereinander: Sache des Nutzers.)
        const vertraeglich = (s, belegung) => {
            const da = nachbarn(s, belegung);
            return belegung.get(s.nr).teile.every((a) => da.every((b) => b.id === a.id || !stoert(a, b)));
        };
        // Gesamtwertung: nichts übrig lassen, ruhige Seiten, gleichmäßig, Doppelseiten im Gleichgewicht.
        const wertung = (belegung, uebrig) => {
            let wert = summe(uebrig, (a) => 10 + 10 * a.b * a.h / flaecheVon(bereich[0]));
            const hoehe = new Map();
            for (const s of bereich) {
                const z = belegung.get(s.nr), anteil = z.flaeche / flaecheVon(s);
                wert += z.kosten + 1.2 * anteil * anteil;
                const h = Math.max(0, ...z.pos.map((p) => p.v + p.h), ...hindernisse.get(s.nr).map((p) => p.v + p.h)) / s.satz.h;
                if (hoehe.has(s.paar)) wert += 0.2 * Math.abs(hoehe.get(s.paar) - h); else hoehe.set(s.paar, h);
            }
            return wert;
        };

        const bedingt = (a) => (woerter(a.verbot).length ? 1 : 0) + (a.lage && a.lage !== "egal" ? 1 : 0);
        const versuche = [];
        for (let versuch = 0; versuch < 24; versuch++) {
            const r = zufall(hash(start + ":" + versuch));
            const gewicht = new Map(frei.map((a) => [a.id, a.b * a.h * (0.6 + 0.8 * r())]));
            const folge = frei.slice().sort((a, b) => bedingt(b) - bedingt(a) || gewicht.get(b.id) - gewicht.get(a.id) || nachId(a, b));
            const belegung = new Map(bereich.map((s) => [s.nr, blatt(s, [])]));
            const uebrig = [];
            for (const a of folge) {
                let wahl = null;
                for (const s of bereich) {
                    if (nachbarn(s, belegung).some((b) => stoert(a, b))) continue;
                    const z = belegung.get(s.nr), neu = blatt(s, z.teile.concat(a));
                    if (!neu) continue;
                    const A = flaecheVon(s);
                    const k = 1.2 * (neu.flaeche * neu.flaeche - z.flaeche * z.flaeche) / (A * A) + neu.kosten - z.kosten + r() * 0.01;
                    if (!wahl || k < wahl.k) wahl = { s, neu, k };
                }
                if (wahl) belegung.set(wahl.s.nr, wahl.neu); else uebrig.push(a);
            }
            versuche.push({ wert: wertung(belegung, uebrig), belegung, uebrig });
        }
        versuche.sort((a, b) => a.wert - b.wert);

        // Nachbessern: verschieben und tauschen, solange das Gesamtbild ruhiger wird.
        const ohne = (teile, a) => teile.filter((t) => t.id !== a.id);
        function nachbessern(v) {
            const probiere = (aenderungen, uebrig) => {
                if (aenderungen.some(([, z]) => !z)) return false;
                const belegung = new Map(v.belegung);
                for (const [s, z] of aenderungen) belegung.set(s.nr, z);
                const wert = wertung(belegung, uebrig);
                if (wert >= v.wert - 1e-4 || !aenderungen.every(([s]) => vertraeglich(s, belegung))) return false;
                Object.assign(v, { belegung, uebrig, wert });
                return true;
            };
            const holen = (s) => v.belegung.get(s.nr).teile;
            const hat = (s, a) => holen(s).some((t) => t.id === a.id);
            for (let runde = 0, besser = true; besser && runde < 5; runde++) {
                besser = false;
                for (const a of v.uebrig.slice())
                    for (const s of bereich)
                        if (probiere([[s, blatt(s, holen(s).concat(a))]], ohne(v.uebrig, a))) { besser = true; break; }
                for (const s of bereich) for (const a of holen(s).slice()) {
                    for (const t of bereich) {
                        if (t === s || !hat(s, a)) continue;
                        if (probiere([[s, blatt(s, ohne(holen(s), a))], [t, blatt(t, holen(t).concat(a))]], v.uebrig)) { besser = true; continue; }
                        for (const b of holen(t).slice())
                            if (probiere([[s, blatt(s, ohne(holen(s), a).concat(b))], [t, blatt(t, ohne(holen(t), b).concat(a))]], v.uebrig)) { besser = true; break; }
                    }
                }
            }
            return v;
        }
        const best = versuche.slice(0, 3).map(nachbessern).sort((a, b) => a.wert - b.wert)[0];

        const grund = (a) => {
            const moeglich = bereich.filter((s) => passt(a, s));
            if (!moeglich.length)
                return bereich.every((s) => a.b > s.satz.b + EPS) ? "breiter als der Satzspiegel" : "höher als der Satzspiegel";
            const prozent = Math.round(grenze * 100) + " %";
            if (moeglich.every((s) => a.b * a.h / flaecheVon(s) > grenze + 1e-9))
                return "allein schon größer als der Anzeigenanteil von " + prozent;
            const offen = moeglich.filter((s) => (best.belegung.get(s.nr).flaeche + a.b * a.h) / flaecheVon(s) <= grenze + 1e-9);
            if (!offen.length) return "der Anzeigenanteil von " + prozent + " ist auf allen Seiten ausgeschöpft";
            if (offen.every((s) => nachbarn(s, best.belegung).some((b) => stoert(a, b))))
                return "Platz ist nur neben Anzeigen frei, neben die sie nicht darf";
            return "auf keiner Seite genug Platz am Stück";
        };

        const platz = [], wunschFehlt = [], seiten = [];
        for (const s of bereich) {
            const z = best.belegung.get(s.nr);
            for (const p of z.pos) {
                platz.push(Object.assign({ id: p.id, nr: s.nr }, vonAussen(s, p)));
                if (wunschVerletzt(p)) wunschFehlt.push(p.id);
            }
            seiten.push({ nr: s.nr, name: s.name, anteil: z.flaeche / flaecheVon(s),
                          n: z.teile.length + fest.filter((a) => a.nr === s.nr).length });
        }
        return { platz, rest: best.uebrig.map((a) => ({ id: a.id, grund: grund(a) })), seiten, wunschFehlt, start };
    }

    // Zum Erkennen gleicher Varianten beim Durchblättern.
    const signatur = (erg) => erg.platz.map((p) => p.id + "@" + p.nr + ":" + Math.round(p.x) + "," + Math.round(p.y)).sort().join(";");

    // Nächste Variante, die sich wirklich unterscheidet.
    function variante(eingabe, start, richtung, bisher) {
        let s = start, erg = verteile(Object.assign({}, eingabe, { start: s }));
        for (let i = 0; i < 8 && signatur(erg) === bisher && s + richtung >= 1; i++) {
            s += richtung;
            erg = verteile(Object.assign({}, eingabe, { start: s }));
        }
        return erg;
    }

    // Überlappungen: Anzeigen untereinander und mit allem anderen. Alle in Bogen-Koordinaten.
    // anzeigen/andere: [{id, bogen, x, y, b, h, …}]
    function ueberlappungen(anzeigen, andere) {
        const schneidet = (a, b) => a.bogen === b.bogen &&
            Math.min(a.x + a.b, b.x + b.b) - Math.max(a.x, b.x) > TOL && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > TOL;
        const funde = [];
        anzeigen.forEach((a, i) => {
            for (const b of anzeigen.slice(i + 1)) if (schneidet(a, b)) funde.push({ a, b, anzeige: true });
            for (const b of andere) if (schneidet(a, b)) funde.push({ a, b, anzeige: false });
        });
        return funde;
    }

    // "1-3, 5, 8-" → Menge von Seitennummern (0 = erste Seite). Zahlen gelten zuerst als Seitenname.
    function seitenBereich(text, namen) {
        const t = String(text || "").trim(), menge = new Set();
        if (!t) { namen.forEach((_, i) => menge.add(i)); return menge; }
        const index = (w) => {
            let i = namen.indexOf(w);
            if (i < 0 && /^\+?\d+$/.test(w)) i = parseInt(w.replace("+", ""), 10) - 1;
            if (i < 0 || i >= namen.length) throw new Error("Die Seite „" + w + "“ gibt es nicht.");
            return i;
        };
        for (const teil of t.split(/[,;]/).map((x) => x.trim()).filter(Boolean)) {
            const m = teil.match(/^([^-–]*)\s*[-–]\s*([^-–]*)$/);
            const a = m ? (m[1].trim() ? index(m[1].trim()) : 0) : index(teil);
            const b = m ? (m[2].trim() ? index(m[2].trim()) : namen.length - 1) : a;
            for (let i = Math.min(a, b); i <= Math.max(a, b); i++) menge.add(i);
        }
        return menge;
    }

    // zeilen: Liste von Listen → CSV mit Semikolon. Das BOM setzt der Aufrufer davor.
    function csv(zeilen) {
        const feld = (v) => {
            const s = String(v === undefined || v === null ? "" : v);
            return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        };
        return zeilen.map((z) => z.map(feld).join(";")).join("\r\n") + "\r\n";
    }

    // Stand aus InDesign (anzStand) + Feldwerte → Eingabe für verteile().
    // o: { bereich: "3-18", anteil: Prozent, abstand: mm oder "" (= Spaltenabstand), form, start }
    function vorbereiten(stand, o) {
        const menge = seitenBereich(o.bereich, stand.seiten.map((s) => s.name));
        const seiten = stand.seiten.map((s) => Object.assign({}, s, seitenLage(s, stand.facing), { im: menge.has(s.nr) }));
        const erste = seiten.find((s) => s.im);
        if (!erste) throw new Error("Im Seitenbereich liegt keine Seite.");
        const zahl = (t) => parseFloat(String(t).replace(",", "."));
        const steg = erste.spalten.length > 1 ? erste.spalten[1][0] - erste.spalten[0][1] : 5;
        const abstand = String(o.abstand === undefined ? "" : o.abstand).trim() === "" ? steg : zahl(o.abstand);
        if (!(abstand >= 0)) throw new Error("Der Abstand muss eine Zahl in mm sein.");
        const anteil = zahl(o.anteil);
        if (!(anteil > 0 && anteil <= 100)) throw new Error("Der Anzeigenanteil muss zwischen 1 und 100 % liegen.");
        return {
            seiten, abstand, anteil: anteil / 100, form: o.form || "auto", start: Math.max(1, parseInt(o.start, 10) || 1),
            anzeigen: stand.anzeigen.map((a) => Object.assign({}, a, { fest: a.fest || !!a.problem }))
        };
    }

    const mass = (n) => String(Math.round(n * 10) / 10).replace(".", ",");

    // Belegliste: welche Anzeige steht auf welcher Seite.
    function belegliste(stand) {
        const rang = (a) => (a.nr < 0 ? 1e9 : a.nr);
        const liste = stand.anzeigen.slice().sort((a, b) => rang(a) - rang(b) || String(a.name).localeCompare(String(b.name), "de"));
        return csv([["Anzeige", "Seite", "Breite mm", "Höhe mm", "Kennwort", "Festplatz"]].concat(liste.map((a) =>
            [a.name, a.nr < 0 ? "nicht platziert" : a.seite, mass(a.b), mass(a.h), a.kennwort, a.fest ? "ja" : ""])));
    }

    aus.anzeigenLogik = { seitenLage, verteile, variante, signatur, ueberlappungen, seitenBereich, csv, vorbereiten, belegliste };
})(typeof window !== "undefined" ? window : module.exports);
