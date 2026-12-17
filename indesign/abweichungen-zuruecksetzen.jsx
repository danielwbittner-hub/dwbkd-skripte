// ============================================================================
// Abweichungen-Zuruecksetzen.jsx  —  Adobe InDesign                           Version 1.0
// ----------------------------------------------------------------------------
// Findet Absätze mit lokalen Abweichungen vom Absatzformat (das „+“ im
// Formate-Bedienfeld) und setzt sie auf Wunsch zurück.
// Standard: nur Absatz-Abweichungen (Einzug, Abstand, Größe …). Fett/Kursiv
// und andere Zeichen-Auszeichnungen bleiben erhalten, solange der Haken
// „Auch Zeichenabweichungen“ aus ist. „Nur zählen“ ändert nichts.
// Bereich: Auswahl (Rahmen/Text) oder ganzes Dokument. Ein Rückgängig-Schritt.
// ----------------------------------------------------------------------------
// © 2026 dwbkd · www.dwbkd.de
// ============================================================================

#target indesign

(function () {
    if (app.documents.length === 0) { alert("Kein Dokument geöffnet."); return; }
    var doc = app.activeDocument;

    var w = new Window("dialog", "Abweichungen zurücksetzen");
    w.alignChildren = "left";
    var cA = w.add("checkbox", undefined, "Nur Auswahl (sonst ganzes Dokument)"); cA.enabled = app.selection.length > 0; cA.value = app.selection.length > 0;
    var cC = w.add("checkbox", undefined, "Auch Zeichenabweichungen (Fett/Kursiv … gehen verloren)");
    var cZ = w.add("checkbox", undefined, "Nur zählen"); cZ.value = true;
    var bg = w.add("group"); bg.alignment = "right";
    bg.add("button", undefined, "Abbrechen", { name: "cancel" });
    bg.add("button", undefined, "Los", { name: "ok" });
    if (w.show() !== 1) return;

    var stories = [], seen = {}, i, sel = app.selection;
    if (cA.value) {
        for (i = 0; i < sel.length; i++) { try { var s = sel[i].parentStory || sel[i]; if (s && s.id !== undefined && !seen[s.id]) { seen[s.id] = 1; stories.push(s); } } catch (e) {} }
    } else stories = doc.stories.everyItem().getElements();

    var treffer = 0, geaendert = 0, namen = {};
    function lauf() {
        for (var s = 0; s < stories.length; s++) {
            var ps = stories[s].paragraphs.everyItem().getElements();
            for (var k = 0; k < ps.length; k++) {
                var p = ps[k], ab = false;
                try { ab = p.styleOverridden; } catch (e) {}
                if (!ab) continue;
                treffer++;
                try { namen[p.appliedParagraphStyle.name] = (namen[p.appliedParagraphStyle.name] || 0) + 1; } catch (e) {}
                if (cZ.value) continue;
                try { p.clearOverrides(cC.value ? OverrideType.ALL : OverrideType.PARAGRAPH_ONLY); geaendert++; } catch (e) {}
            }
        }
    }
    app.doScript(lauf, ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Abweichungen zurücksetzen");
    var liste = [], n; for (n in namen) liste.push(n + ": " + namen[n]);
    alert(treffer + " Absatz/Absätze mit Abweichung" + (cZ.value ? " (nur gezählt)" : ", " + geaendert + " zurückgesetzt") + (liste.length ? "\n\n" + liste.slice(0, 12).join("\n") : ""));
})();
