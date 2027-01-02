#!/usr/bin/env python3
"""Bestellliste (CSV/TSV oder XLSX) als eine Zeile ASCII-JSON ausgeben. Nur Standardbibliothek.

{"blaetter": [{"name", "versteckt", "zeilen": [[Text]], "fehler": [[Zeile, Spalte, Art]]}]}  oder  {"fehler": "…"}
Alle Werte bleiben Text: „+49“ und führende Nullen gehen nicht verloren.
"""
import csv, datetime, io, json, posixpath, re, sys, zipfile
from xml.etree import ElementTree as ET

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
MAX_ZEILEN, MAX_SPALTEN = 20000, 200


def kuerzen(zeilen):
    for z in zeilen:
        while z and not z[-1].strip():
            z.pop()
    while zeilen and not zeilen[-1]:
        zeilen.pop()
    return zeilen


# ------------------------------------------------------------------ CSV
def csv_lesen(roh):
    if roh[:2] in (b"\xff\xfe", b"\xfe\xff"):
        text = roh.decode("utf-16")
    else:
        try:
            text = roh.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = roh.decode("cp1252", "replace")
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    trenner = None
    kopf = re.match(r"sep=(.)\n", text)
    if kopf:
        trenner, text = kopf.group(1), text[kopf.end():]
    if not trenner:
        # Der Trenner, bei dem die meisten Zeilen gleich viele (mehr als eine) Spalten haben.
        bester = 0
        for t in ";\t,":
            breiten = []
            for z in csv.reader(io.StringIO(text), delimiter=t):
                if z:
                    breiten.append(len(z))
                if len(breiten) >= 30:
                    break
            if not breiten:
                continue
            haeufig = max(set(breiten), key=breiten.count)
            wert = breiten.count(haeufig) * (haeufig - 1)
            if wert > bester:
                trenner, bester = t, wert
    zeilen = [list(z) for z in csv.reader(io.StringIO(text), delimiter=trenner or ";")]
    return [{"name": "Liste", "versteckt": False, "zeilen": kuerzen(zeilen[:MAX_ZEILEN]), "fehler": []}]


# ------------------------------------------------------------------ XLSX
def spalte(ref):
    n = 0
    for c in ref:
        if not c.isalpha():
            break
        n = n * 26 + ord(c.upper()) - 64
    return n - 1


def texte(el):
    # <t> direkt und in <r>; Lautschrift (<rPh>) gehört nicht zum Wert.
    teile = []
    for kind in el:
        if kind.tag == NS + "t":
            teile.append(kind.text or "")
        elif kind.tag == NS + "r":
            teile.extend(t.text or "" for t in kind.findall(NS + "t"))
    return "".join(teile)


def maske(ziffern, fmt):
    """Zahlenformate wie 00000, +49 0000 000000 oder 0000/000000 anwenden."""
    teile, literal = [], False
    i = 0
    while i < len(fmt):
        c = fmt[i]
        if c == '"':
            literal = not literal
        elif literal:
            teile.append(("t", c))
        elif c in "\\_*":
            if c == "\\" and i + 1 < len(fmt):
                teile.append(("t", fmt[i + 1]))
            i += 1
        elif c in "0#?":
            teile.append(("z", c))
        elif c in " +-/().":
            teile.append(("t", c))
        else:
            return ziffern            # Komma, Prozent, E+ …: unverändert lassen
        i += 1
    stellen = [k for k, t in enumerate(teile) if t[0] == "z"]
    if not stellen:
        return ziffern
    rest, aus = ziffern, [t[1] if t[0] == "t" else "" for t in teile]
    for k in reversed(stellen):
        if rest:
            aus[k], rest = rest[-1], rest[:-1]
        elif teile[k][1] == "0":
            aus[k] = "0"
    aus[stellen[0]] = rest + aus[stellen[0]]
    return "".join(aus).strip()


def zahl(text, fmt_id, fmt):
    try:
        x = float(text)
    except ValueError:
        return text
    fmt = (fmt or "").split(";")[0]
    nackt = re.sub(r'"[^"]*"|\\.|\[[^\]]*\]', "", fmt).lower()
    if 14 <= fmt_id <= 17 or re.search(r"[dy]", nackt):
        tag = datetime.date(1899, 12, 30) + datetime.timedelta(days=int(x))
        return tag.strftime("%d.%m.%Y")
    if x.is_integer() and abs(x) < 1e18:
        ziffern = str(int(x))
        if fmt_id == 1:
            return ziffern
        return maske(ziffern, fmt) if fmt and fmt.lower() != "general" else ziffern
    return repr(x).replace(".", ",")


def xlsx_lesen(pfad):
    z = zipfile.ZipFile(pfad)
    namen = set(z.namelist())

    def xml(name):
        return ET.fromstring(z.read(name))

    gemeinsam = [texte(si) for si in xml("xl/sharedStrings.xml").findall(NS + "si")] if "xl/sharedStrings.xml" in namen else []
    formate, stile = {}, []
    if "xl/styles.xml" in namen:
        s = xml("xl/styles.xml")
        for f in s.iter(NS + "numFmt"):
            formate[int(f.get("numFmtId"))] = f.get("formatCode")
        xfs = s.find(NS + "cellXfs")
        if xfs is not None:
            stile = [int(x.get("numFmtId", 0)) for x in xfs.findall(NS + "xf")]

    ziele = {r.get("Id"): r.get("Target") for r in xml("xl/_rels/workbook.xml.rels")}
    blaetter = []
    for blatt in xml("xl/workbook.xml").iter(NS + "sheet"):
        ziel = ziele.get(blatt.get(REL + "id"), "")
        ziel = ziel.lstrip("/") if ziel.startswith("/") else posixpath.normpath("xl/" + ziel)
        if ziel not in namen or "worksheets/" not in ziel:
            continue
        zeilen, fehler, nr = [], [], 0
        for row in xml(ziel).iter(NS + "row"):
            nr = int(row.get("r", nr + 1))
            if nr > MAX_ZEILEN:
                break
            werte, sp = [], -1
            for c in row.findall(NS + "c"):
                sp = spalte(c.get("r")) if c.get("r") else sp + 1
                if sp >= MAX_SPALTEN:
                    continue
                typ, v = c.get("t"), c.find(NS + "v")
                # <v></v> ist ein leeres Ergebnis, ein fehlendes <v> eine nie berechnete Formel.
                wert = (v.text or "") if v is not None else None
                if typ == "inlineStr":
                    ist = c.find(NS + "is")
                    wert = texte(ist) if ist is not None else ""
                elif wert is None or (wert == "" and typ != "str"):
                    # Formel ohne gespeichertes Ergebnis: nie neu berechnet.
                    if c.find(NS + "f") is not None:
                        fehler.append([nr - 1, sp, "ohne Ergebnis"])
                    continue
                elif typ == "s":
                    wert = gemeinsam[int(wert)]
                elif typ == "e":
                    fehler.append([nr - 1, sp, wert])
                    continue
                elif typ == "b":
                    wert = "WAHR" if wert == "1" else "FALSCH"
                elif typ != "str":
                    stil = int(c.get("s", 0))
                    fmt_id = stile[stil] if stil < len(stile) else 0
                    wert = zahl(wert, fmt_id, formate.get(fmt_id, {3: "0", 49: "@"}.get(fmt_id, "")))
                werte.extend([""] * (sp + 1 - len(werte)))
                werte[sp] = wert
            while len(zeilen) < nr - 1:
                zeilen.append([])
            zeilen.append(werte)
        blaetter.append({"name": blatt.get("name"), "versteckt": blatt.get("state", "") != "" and blatt.get("state") != "visible",
                         "zeilen": kuerzen(zeilen), "fehler": fehler})
    return blaetter


def lesen(pfad):
    with open(pfad, "rb") as f:
        anfang = f.read(4)
    if anfang[:2] == b"PK":
        return xlsx_lesen(pfad)
    if anfang == b"\xd0\xcf\x11\xe0":
        raise ValueError("Das ist eine alte .xls- oder eine verschlüsselte Datei. Bitte als .xlsx oder CSV sichern.")
    with open(pfad, "rb") as f:
        return csv_lesen(f.read())


if __name__ == "__main__":
    try:
        aus = {"blaetter": lesen(sys.argv[1])}
    except Exception as e:  # alles als Meldung an das Bedienfeld
        aus = {"fehler": "Die Liste ließ sich nicht lesen: %s" % e}
    print(json.dumps(aus, ensure_ascii=True, separators=(",", ":")))
