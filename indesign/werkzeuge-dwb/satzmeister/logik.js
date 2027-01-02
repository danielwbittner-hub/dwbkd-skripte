// Satzmeister dwb: reine Satzlogik (läuft im Bedienfeld und in Node).
"use strict";
(function (aus) {
    const BU = "A-Za-zÀ-ÖØ-öø-ÿĀ-ſ";
    const ENDET_BUCHSTABE = new RegExp("[" + BU + "]$");
    const BEGINNT_BUCHSTABE = new RegExp("^[" + BU + "]");
    const WORTENDE = new RegExp("[" + BU + "\\u00AD]*$");
    const WORTANFANG = new RegExp("^[" + BU + "\\u00AD]*");
    const LEER_AM_ENDE = /[ \u2000-\u200A\u3000]$/;
    const ABSATZENDE = /\r$/;

    const VORGABE = { treppe: 3, ausgang: 12, locker: 50, gasse: 4, eigene: "" };

    // Beispiele für Trennungen, die den Sinn verdrehen. Der Strich markiert die Stelle, an der NICHT
    // getrennt werden soll. Keine Vollständigkeit: gefunden wird nur, was hier (oder in der eigenen Liste) steht.
    const TRENNLISTE = [
        "Drucker-zeugnis", "Urin-stinkt", "Urins-tinkt", "Urin-sekt", "Blumento-pferde", "Blumentopfer-de", "Anal-phabet", "Staub-ecken",
        "Messer-gebnis", "Textil-lustration", "Musiker-ziehung", "Bein-halt", "Talent-wässerung",
        "Konsum-enten", "Autor-ennen", "Er-blasser", "Gehörn-erv", "Fluch-torte", "Frust-ration", "Spargel-der",
        "Versen-dung", "Nacht-eil", "Bluter-guss", "Tee-nager", "Spieler-öffnung", "Spieler-fahrung",
        "Schlager-folg", "Kult-urzeit", "Naher-holung", "Lammkot-elett", "Mast-erplan", "Teiler-folg",
        "Kaufer-lebnis", "Wohner-lebnis"
    ];

    // ------------------------------------------------------------ Bausteine
    function listeLesen(text) {
        return String(text || "").split(/[\n\r,;]+/).map((w) => w.trim().toLowerCase().split("-"))
            .filter((p) => p.length === 2 && p[0] && p[1]);
    }

    // Art der Trennung zwischen zwei Zeilen: "auto" (InDesign), "bedingt", "strich" oder "".
    function trennart(a, b) {
        if (/\s$/.test(a)) return "";
        if (/\u00AD$/.test(a)) return "bedingt";
        if (/[-\u2010]$/.test(a)) return "strich";
        return ENDET_BUCHSTABE.test(a) && BEGINNT_BUCHSTABE.test(b) ? "auto" : "";
    }

    // Die beiden Wortteile an der Trennstelle; lang = Zeichen in der Zeile (mit Strichen).
    function bruchWort(a, b) {
        const ohne = a.replace(/[-\u2010\u00AD]$/, "");
        const li = ohne.match(WORTENDE)[0], re = b.match(WORTANFANG)[0];
        return { li: li.replace(/\u00AD/g, ""), re: re.replace(/\u00AD/g, ""), liLang: li.length + a.length - ohne.length, reLang: re.length };
    }

    function sinnentstellend(li, re, liste) {
        const l = li.toLowerCase(), r = re.toLowerCase();
        return liste.find((p) => l.endsWith(p[0]) && r.startsWith(p[1])) || null;
    }

    const MONAT = "(?:Januar|Jänner|Februar|Feber|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)";
    const NACH = "(?![" + BU + "])";
    const DATUM_TAG = /(^|[\s(„])(0?[1-9]|[12]\d|3[01])\.$/;
    const DATUM_MONAT = new RegExp("^" + MONAT + NACH);
    const DATUM_JAHR_A = new RegExp("\\d{1,2}\\.\\s?" + MONAT + "$");
    const EINHEIT = new RegExp("^(?:%|‰|°|€|\\$|£|×|(?:CHF|EUR|Euro|Cent|Prozent|Uhr|km/h|km|m²|m³|cm|mm|µm|qm|ha|kg|mg|ml|cl|kWh|kW|MWh|kB|MB|GB|TB|dpi|pt|px|min|Mio\\.|Mrd\\.|Tsd\\.|Mill\\.|Stk\\.|Stück|Kilometer|Meter|Gramm|Kilogramm|Liter|Stunden|Minuten|Sekunden)" + NACH +
        "|(?:m|g|t|l|h|s|V|W)(?![" + BU + "]|\\.\\s?[a-zäöü]))");
    const ZEICHEN_VOR = /(^|[\s(„])(§§?|Nr\.|S\.|Seite|Abs\.|Art\.|Bd\.|Kap\.|Abb\.|Tab\.|Ziff\.|Tel\.|ca\.|rd\.|max\.|min\.|€|EUR|CHF)$/;
    const SATZANFANG = /^(Der|Die|Das|Den|Dem|Des|Ein|Eine|Er|Es|Sie|Wir|Ihr|Ich|Du|In|Im|Am|An|Auf|Aus|Bei|Mit|Nach|Von|Vor|Zu|Zum|Zur|Für|Und|Aber|Auch|Doch|Denn|Dann|Da|So|Wenn|Weil|Als|Wie|Ob|Nun|Noch|Nur|Alle|Dies|Diese|Dieser|Dieses|Wer|Was|Wo|Hier|Dort|Heute|Seit|Über|Unter|Um)(?![a-zäöüß])/;

    // Darf zwischen a (Zeilenende) und b (nächste Zeile) umbrochen werden? Liefert den Grund oder "".
    function trenntSchlecht(a, b) {
        a = a.replace(/\s+$/, "");
        b = b.replace(/^\s+/, "");
        if (DATUM_TAG.test(a) && DATUM_MONAT.test(b)) return "Datum getrennt";
        if (DATUM_JAHR_A.test(a) && /^(19|20)\d\d(?!\d)/.test(b)) return "Datum getrennt";
        if (/\d$/.test(a) && EINHEIT.test(b)) return "Zahl und Einheit getrennt";
        if (ZEICHEN_VOR.test(a) && /^\d/.test(b)) return "Zeichen und Zahl getrennt";
        if (/(^|[\s(„])[azduiosvenm]\.$/.test(a) && /^[A-Za-zÄÖÜ]{1,2}\./.test(b)) return "Abkürzung getrennt";
        if (/(^|[\s(„])[vn]\.$/.test(a) && /^Chr\./.test(b)) return "Abkürzung getrennt";
        if (/(^|[\s(„])(Dr|Prof|Mag|Hr|Fr|St|Dipl\.-[A-Za-z]+)\.$/.test(a) && /^[A-ZÄÖÜ]/.test(b)) return "Titel und Name getrennt";
        if (/(^|[\s(„])[A-ZÄÖÜ]\.$/.test(a) && !/[a-z]\.\s?[A-ZÄÖÜ]\.$/.test(a) &&
            (/^[A-ZÄÖÜ]\./.test(b) || (/^[A-ZÄÖÜ][a-zäöüß]/.test(b) && !SATZANFANG.test(b)))) return "Initiale und Name getrennt";
        return "";
    }

    const ohneZeichen = (w) => w.replace(/^[„“”"‚‘'(\[»«›‹]+|[.,:;!?…“”"‘’'»«›‹)\]]+$/g, "").toLowerCase();
    const ersteWorte = (t) => t.trim().split(/\s+/).slice(0, 4).join(" ");

    // ------------------------------------------------------------ Satzbild
    // Ketten aus kern.satzLesen → Felder; Zeilen den Rahmen zuordnen, unsichtbare Rahmen fallen weg.
    function entpacken(g) {
        const zahlen = (s) => s.split(",").map(Number);
        const t = g.z.t.split("\u0002"), i = zahlen(g.z.i), x = zahlen(g.z.x), e = zahlen(g.z.e), b = zahlen(g.z.b),
              j = g.z.j.split(","), gr = zahlen(g.z.g);
        const z = { t: [], i: [], x: [], e: [], b: [], j: [], g: [], f: [] };
        const ende = g.r.length ? Infinity : -1;
        let k = 0;
        for (let n = 0; n < t.length && i[n] < ende; n++) {
            while (k + 1 < g.r.length && g.r[k + 1].von <= i[n]) k++;
            if (g.r[k].p === null) continue;
            z.t.push(t[n]); z.i.push(i[n]); z.x.push(x[n]); z.e.push(e[n]); z.b.push(b[n]);
            z.j.push(j[n]); z.g.push(gr[n]); z.f.push(k);
        }
        // Ein Wort über zwei Rahmen kommt zweimal.
        const w = { i: [], a: [], e: [] };
        for (const teil of g.w) {
            const wi = zahlen(teil.i), wa = zahlen(teil.a), we = zahlen(teil.e);
            for (let n = 0; n < wi.length; n++)
                if (!w.i.length || wi[n] > w.i[w.i.length - 1]) { w.i.push(wi[n]); w.a.push(wa[n]); w.e.push(we[n]); }
        }
        return { s: g.s, n: g.n, a: g.a, r: g.r, z, w };
    }

    function zeilenBauen(g) {
        const z = g.z, L = [];
        let spalte = 0;
        for (let k = 0; k < z.t.length; k++) {
            const zl = { t: z.t[k], i: z.i[k], x: z.x[k], e: z.e[k], b: z.b[k], j: z.j[k], g: +z.g[k] || 10, f: z.f[k], luecken: [] };
            const v = L[k - 1];
            zl.folgt = !!v && v.i + v.t.length === zl.i;                       // schließt im Text an die vorige an
            if (!zl.folgt || v.f !== zl.f || zl.b <= v.b - 0.5) spalte++;
            zl.spalte = spalte;
            zl.ende = ABSATZENDE.test(zl.t) || zl.i + zl.t.length === g.n;     // Absatz- oder Textende
            L.push(zl);
        }
        return L;
    }

    // Wortzwischenräume je Zeile aus den Wortpositionen.
    function lueckenEintragen(L, w) {
        let k = 0;
        for (let m = 1; m < w.i.length; m++) {
            const start = w.i[m];
            while (k < L.length && L[k].i + L[k].t.length <= start) k++;
            if (k >= L.length) break;
            const zl = L[k];
            if (start <= zl.i) continue;                                       // erstes Wort der Zeile
            const stueck = zl.t.substring(Math.max(0, w.i[m - 1] - zl.i), start - zl.i);
            // Genau ein Wort und ein Leerzeichen; sonst steckt ein Gedankenstrich o. Ä. dazwischen.
            if (!/^[^ \t\u00A0]*[ \u00A0]$/.test(stueck)) continue;
            const a = w.e[m - 1], b = w.a[m];
            if (b > a) zl.luecken.push({ a, b });
        }
    }

    function pruefeGeschichte(g, opt, liste, funde) {
        const L = zeilenBauen(g);
        if (g.w.i.length) lueckenEintragen(L, g.w);
        const N = L.length, eigene = [];
        const text = (ka, kb) => L.slice(ka, kb + 1).map((z) => z.t).join("");
        // Fundstelle von Zeichen "von" in Zeile ka bis Zeichen "bis" (ausschließlich) in Zeile kb.
        function fund(art, stufe, titel, detail, ka, von, kb, bis) {
            const a = L[ka].i + von, b = L[kb].i + bis - 1, r = g.r[L[ka].f];
            eigene.push({ art, stufe, titel, detail, s: g.s, a, b, soll: text(ka, kb).substring(von, a - L[ka].i + b - a + 1),
                          seite: r.p, nr: r.nr });
        }
        const ganz = (art, stufe, titel, detail, ka, kb) =>
            fund(art, stufe, titel, detail, ka, 0, kb, Math.max(1, L[kb].t.replace(/\s+$/, "").length));
        const weiter = (k) => k + 1 < N && L[k + 1].folgt;

        // Trennungen und getrennte Wortpaare
        for (let k = 0; k < N; k++) {
            L[k].tr = "";
            if (!weiter(k)) continue;
            const a = L[k].t, b = L[k + 1].t;
            const art = L[k].tr = trennart(a, b);
            if (art === "auto" || art === "bedingt") {
                const w = bruchWort(a, b), eintrag = sinnentstellend(w.li, w.re, liste);
                if (eintrag) fund("sinn", "ernst", "Sinnentstellende Trennung", "„" + w.li + "-" + w.re + "“",
                                  k, a.length - w.liLang, k + 1, w.reLang);
            } else if (!art && LEER_AM_ENDE.test(a)) {
                const grund = trenntSchlecht(a, b);
                if (grund) {
                    const li = a.replace(/\s+$/, "").split(/\s+/).pop(), re = b.split(/\s+/)[0];
                    fund("paar", "warn", grund, "„" + li + " | " + re + "“", k, Math.max(0, a.replace(/\s+$/, "").length - li.length), k + 1, re.length || 1);
                }
            }
        }

        // Trenntreppen
        for (let k = 0; k < N; k++) {
            if (!L[k].tr) continue;
            let m = k;
            while (weiter(m) && L[m + 1].tr && L[m + 1].spalte === L[k].spalte) m++;
            const n = m - k + 1;
            if (n >= opt.treppe) {
                const teile = L.slice(k, m + 1).map((z) => "…" + z.t.replace(/[-\u2010\u00AD]$/, "").split(/\s+/).pop() + "-");
                ganz("treppe", "warn", "Trenntreppe: " + n + " Trennungen in Folge", teile.join("  "), k, m);
            }
            k = m;
        }

        // Verhungerte Ausgangszeilen
        for (let k = 1; k < N; k++) {
            const z = L[k], v = L[k - 1];
            if (!z.ende || !z.folgt || /[\r\n]$/.test(v.t)) continue;          // einzeilig oder von Hand umbrochen
            const sichtbar = z.t.trim();
            if (!sichtbar) continue;
            const breite = g.r[z.f].w;
            if ((v.tr === "auto" || v.tr === "bedingt") && !/\s/.test(sichtbar))
                ganz("ausgang", "warn", "Ausgangszeile ist nur ein Trennungsrest", "„" + sichtbar + "“", k, k);
            else if (breite > 0 && (z.e - z.x) / breite * 100 < opt.ausgang)
                ganz("ausgang", "warn", "Verhungerte Ausgangszeile", "„" + sichtbar + "“ füllt " + Math.max(1, Math.round((z.e - z.x) / breite * 100)) + " % der Spalte", k, k);
        }

        // Lockere Zeilen
        const blocksatz = (z) => z.j.indexOf("JUSTIFIED") >= 0 && z.t.indexOf("\t") < 0 && g.r[z.f].w > 0;
        for (let k = 0; k < N; k++) {
            const z = L[k];
            if (!blocksatz(z) || (z.ende && z.j !== "FULLY_JUSTIFIED")) continue;
            // Ein einzelnes kurzes Wort, das InDesign auf Spaltenbreite sperrt (grob: 0,55 em je Zeichen).
            const wort = z.t.trim();
            if (wort && !/\s/.test(wort) && z.e - z.x > 0.9 * g.r[z.f].w && wort.length * 0.55 * z.g < 0.6 * (z.e - z.x)) {
                ganz("locker", "warn", "Einzelnes Wort auf Spaltenbreite gesperrt", "„" + wort + "“", k, k);
                continue;
            }
            if (!z.luecken.length) continue;
            const mittel = z.luecken.reduce((s, l) => s + l.b - l.a, 0) / z.luecken.length / z.g * 100;
            if (mittel > opt.locker)
                ganz("locker", "warn", "Lockere Zeile", "Wortabstand " + Math.round(mittel) + " % der Schriftgröße · „" + ersteWorte(z.t) + " …“", k, k);
        }

        // Gassen: deutlich geweitete Zwischenräume, die sich über mehrere Zeilen berühren.
        const weit = (z) => z.luecken.filter((l) => l.b - l.a >= z.g * 0.33);
        let bisher = -1;
        for (let k = 0; k < N; k++) {
            if (k <= bisher || !blocksatz(L[k])) continue;
            for (const start of weit(L[k])) {
                let m = k, jetzt = start;
                while (weiter(m) && L[m + 1].spalte === L[k].spalte && blocksatz(L[m + 1])) {
                    const decke = (l) => Math.min(l.b, jetzt.b) - Math.max(l.a, jetzt.a);
                    const nah = weit(L[m + 1]).filter((l) => decke(l) > L[m + 1].g * 0.1).sort((x, y) => decke(y) - decke(x))[0];
                    if (!nah) break;
                    jetzt = nah;
                    m++;
                }
                if (m - k + 1 >= opt.gasse) {
                    ganz("gasse", "info", "Gasse über " + (m - k + 1) + " Zeilen", "ab „" + ersteWorte(L[k].t) + " …“", k, m);
                    bisher = m;
                    break;
                }
            }
        }

        // Gleicher Wortanfang an drei Zeilenanfängen
        const anfang = (z) => ohneZeichen(z.t.trim().split(/\s+/)[0] || "");
        const gleich = (x, y) => x.length >= 2 && (x === y || (x.length >= 4 && y.length >= 4 && x.slice(0, 4) === y.slice(0, 4)));
        const imAbsatz = (k) => weiter(k) && !/[\r\n]$/.test(L[k].t) && L[k + 1].spalte === L[k].spalte;
        for (let k = 0; k < N; k++) {
            const w = anfang(L[k]);
            let m = k;
            while (imAbsatz(m) && gleich(w, anfang(L[m + 1]))) m++;
            if (m - k >= 2) {
                ganz("anfang", "info", (m - k + 1) + " Zeilen beginnen gleich", "„" + L.slice(k, m + 1).map((z) => z.t.trim().split(/\s+/)[0]).join("“, „") + "“", k, m);
                k = m;
            }
        }

        for (const f of eigene)
            if (!g.a || g.a.some((r) => f.a <= r[1] && f.b >= r[0])) funde.push(f);
    }

    function pruefe(daten, vorgaben) {
        const opt = Object.assign({}, VORGABE, vorgaben);
        const liste = listeLesen(TRENNLISTE.concat(listeLesen(opt.eigene).map((p) => p.join("-"))).join(","));
        const funde = [];
        let zeilen = 0;
        for (const roh of daten.geschichten) {
            const g = entpacken(roh);
            zeilen += g.z.t.length;
            pruefeGeschichte(g, opt, liste, funde);
        }
        // Schweres zuerst, damit die Obergrenze der Anzeige nie das Wichtigste abschneidet.
        const rang = { ernst: 0, warn: 1, info: 2 };
        funde.sort((x, y) => rang[x.stufe] - rang[y.stufe] || x.nr - y.nr || (x.s === y.s ? x.a - y.a : x.s - y.s));
        return { funde, zeilen };
    }

    // ------------------------------------------------------------ Sinnzeile
    const KLEBT = new Set(("der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner mein meine meinen " +
        "dein deine sein seine seinen ihr ihre ihren ihrem ihrer unser unsere unseren euer eure dieser diese dieses diesen diesem jeder jede jedes " +
        "welche welcher am an ans auf aus bei beim bis durch für gegen hinter in im ins mit nach neben ohne seit über um unter von vom vor " +
        "während wegen zu zum zur zwischen ab je pro trotz samt und oder aber sondern denn als wie ob dass weil wenn sowie & + the an of to on for and or with").split(" "));
    const KLEBT_LEICHT = new Set("sehr so auch nur noch ganz mehr nicht doch alle".split(" "));
    const GRUPPEN = ["nach hause", "zu hause", "von hier", "vor allem", "vor ort", "zum beispiel", "ein bisschen", "ein paar", "mehr als",
        "so wie", "als ob", "auf einmal", "in der regel", "ab sofort", "tag für tag", "schritt für schritt", "hand in hand",
        "von a bis z", "rund um", "bis zu", "nicht nur", "noch nie", "immer noch", "zum ersten mal"].map((g) => g.split(" "));

    // Wie kern.satzUmbruch: alte Umbrüche zurücknehmen. karte[i] = Stelle im Original.
    function glatt(text) {
        let neu = "";
        const karte = [];
        for (let i = 0; i < text.length; i++) {
            const c = text[i];
            if (c === "\n") {
                const davor = neu.slice(-1), danach = text[i + 1];
                if (davor === " " || davor === "-" || davor === "\u00AD" || danach === " " || danach === "\n") continue;
                neu += " ";
                karte.push(-1);
            } else { neu += c; karte.push(i); }
        }
        return { text: neu, karte };
    }

    // Wörter und Zwischenräume mit den Breiten aus dem Layout.
    function messen(d) {
        const g = glatt(d.text), t = g.text;
        const frei = (i) => t[i] === " " && !(g.karte[i] >= 0 && d.kein[g.karte[i]]);
        function breite(von, bis) {                           // über Zeilen hinweg: Stücke addieren
            let summe = 0, x = null, e = null, b = null;
            for (let i = von; i < bis; i++) {
                const o = g.karte[i];
                if (o < 0) continue;
                if (b === null || Math.abs(d.b[o] - b) > 0.5) { if (b !== null) summe += e - x; b = d.b[o]; x = d.x[o]; e = d.e[o]; }
                else { x = Math.min(x, d.x[o]); e = Math.max(e, d.e[o]); }
            }
            return b === null ? 0 : summe + e - x;
        }
        const einzeln = [];
        for (let i = 0; i < t.length; i++) {
            const o = g.karte[i];
            if (t[i] === " " && o >= 0 && d.e[o] > d.x[o] && d.e[o] - d.x[o] < d.groesse * 1.5) einzeln.push(d.e[o] - d.x[o]);
        }
        einzeln.sort((a, b) => a - b);
        const blocksatz = d.ausrichtung.indexOf("JUSTIFIED") >= 0;
        const leer = einzeln.length ? einzeln[blocksatz ? 0 : Math.floor(einzeln.length / 2)] : d.groesse * 0.25;
        const worte = [];
        let i = 0;
        while (i < t.length && t[i] === " ") i++;
        while (i < t.length) {
            let j = i;
            while (j < t.length && !frei(j)) j++;
            const w = { t: t.slice(i, j), w: breite(i, j), bruch: -1, leer: 0 };
            let k = j;
            while (k < t.length && frei(k)) k++;
            if (k > j && k < t.length) {
                w.bruch = k - 1;                              // letztes Leerzeichen der Folge wird zum Umbruch
                for (let m = j; m < k; m++) {
                    const o = g.karte[m];
                    w.leer += !blocksatz && o >= 0 && d.e[o] > d.x[o] ? d.e[o] - d.x[o] : leer;
                }
            }
            worte.push(w);
            i = k;
        }
        return { worte, glatt: t };
    }

    // Strafpunkte für einen Umbruch nach Wort i.
    function bruchStrafe(worte, i) {
        const wort = worte[i].t, danach = worte[i + 1].t;
        const nackt = ohneZeichen(wort), satzzeichen = /([.,:;!?…]|[–—])[“”"«»)]*$/.test(wort);
        const a = worte.slice(0, i + 1).map((w) => w.t).join(" "), b = worte.slice(i + 1).map((w) => w.t).join(" ");
        let p = 0;
        if (trenntSchlecht(a, b)) p += 60;
        if (satzzeichen) p -= satzEnde(wort) ? 16 : 10;
        else if (KLEBT.has(nackt)) p += 50;
        else if (KLEBT_LEICHT.has(nackt)) p += 20;
        // Vermutlich Beugung vor Hauptwort: „neue | Räume“.
        else if (nackt.length >= 4 && /(e|en|er|es|em)$/.test(nackt) && (i === 0 || /^[a-zäöü]/.test(wort)) && /^[A-ZÄÖÜ]/.test(danach)) p += 18;
        if (/^[–—]/.test(danach)) p += 30;
        if (KLEBT.has(ohneZeichen(danach))) p -= 6;
        const klein = worte.map((w) => ohneZeichen(w.t));
        for (const gr of GRUPPEN)
            for (let s = Math.max(0, i - gr.length + 2); s <= i; s++)
                if (gr.every((w, n) => klein[s + n] === w)) { p += 40; s = i; }
        return p;
    }

    const satzEnde = (w) => /[.:!?][“”"«»)]*$/.test(w) && !/^([A-Za-zÄÖÜ]{1,3}|\d+)\.$/.test(w);

    function sinnVarianten(d) {
        const { worte, glatt: t } = messen(d);
        const n = worte.length;
        if (n < 2) return { glatt: t, varianten: [], grund: "Ein einzelnes Wort lässt sich nicht umbrechen." };
        if (n > 24) return { glatt: t, varianten: [], grund: "Über 24 Wörter: das ist eher Fließtext als eine Überschrift." };
        const strafe = [];
        for (let i = 0; i < n - 1; i++) strafe.push(worte[i].bruch >= 0 ? bruchStrafe(worte, i) : Infinity);
        const platz = (zeile) => d.breite - d.links - d.rechts - (zeile === 0 ? d.erste : 0);
        const passtHoehe = (z) => d.frei === null || (z - d.zeilenJetzt) * d.zab <= d.frei + 0.5;
        const alle = [];
        let zuHoch = false;

        function probiere(enden) {
            const zeilen = [], breiten = [];
            let von = 0, punkte = 10 * (enden.length - 1);
            for (let z = 0; z <= enden.length; z++) {
                const bis = z < enden.length ? enden[z] : n - 1;
                let w = 0;
                for (let i = von; i <= bis; i++) w += worte[i].w + (i < bis ? worte[i].leer : 0);
                if (w > platz(z) - 0.3) return;
                zeilen.push(worte.slice(von, bis + 1).map((x) => x.t).join(" "));
                breiten.push(w);
                const buchstaben = ohneZeichen(worte[von].t).length;
                if (von === bis) punkte += buchstaben <= 4 ? 30 : buchstaben <= 7 ? 10 : 0;
                von = bis + 1;
            }
            const max = Math.max.apply(null, breiten), letzte = breiten.length - 1;
            for (let z = 0; z <= letzte; z++) {
                punkte += 40 * Math.pow(1 - breiten[z] / max, 2);
                if (z > 0 && z < letzte && breiten[z] < 0.75 * Math.min(breiten[z - 1], breiten[z + 1])) punkte += 15;   // Taille
            }
            if (breiten[letzte] < 0.45 * max) punkte += 12;
            for (let i = 0; i < n - 1; i++)
                if (enden.indexOf(i) >= 0) punkte += strafe[i];
                else if (satzEnde(worte[i].t)) punkte += 14;
            alle.push({
                zeilen, punkte, brueche: enden.map((i) => worte[i].bruch),
                breiten: breiten.map((w, z) => Math.min(100, Math.round(w / platz(z) * 100)))
            });
        }
        function teile(enden, ab, rest) {
            if (!rest) { probiere(enden); return; }
            for (let i = ab; i <= n - 1 - rest; i++) if (strafe[i] < Infinity) teile(enden.concat(i), i + 1, rest - 1);
        }
        for (let z = 2; z <= Math.min(4, n); z++) {
            if (!passtHoehe(z)) { zuHoch = true; break; }
            teile([], 0, z - 1);
        }
        alle.sort((a, b) => a.punkte - b.punkte);
        return {
            glatt: t, varianten: alle.slice(0, 5),
            grund: alle.length ? "" : zuHoch ? "Der Rahmen ist zu niedrig für zwei Zeilen. Zieh ihn höher." : "Keine Variante mit 2–4 Zeilen passt in die Breite."
        };
    }

    aus.satzLogik = { VORGABE, TRENNLISTE, listeLesen, trennart, trenntSchlecht, sinnentstellend, bruchWort, glatt, messen, sinnVarianten, pruefe };
})(typeof window !== "undefined" ? window : module.exports);
