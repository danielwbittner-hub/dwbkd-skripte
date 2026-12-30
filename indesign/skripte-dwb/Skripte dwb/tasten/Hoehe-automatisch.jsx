// Höhe wächst mit: stellt die markierten Textrahmen dauerhaft auf
// „Automatische Größenanpassung: nur Höhe“, Bezugspunkt oben.
// © 2026 dwbkd · www.dwbkd.de
#target indesign

(function () {
    function rahmenVon(x) {
        if (x instanceof TextFrame) return x;
        // Textcursor oder markierter Text: der Rahmen, in dem er steht
        try { if (x.parentTextFrames && x.parentTextFrames.length) return x.parentTextFrames[0]; } catch (e) {}
        return null;
    }
    function anwenden() {
        var s = app.selection, n = 0, fehl = 0;
        for (var i = 0; i < s.length; i++) {
            var r = rahmenVon(s[i]);
            if (!r) continue;
            try {
                r.textFramePreferences.autoSizingReferencePoint = AutoSizingReferenceEnum.TOP_CENTER_POINT;
                r.textFramePreferences.autoSizingType = AutoSizingTypeEnum.HEIGHT_ONLY;
                n++;
            } catch (e) { fehl++; }
        }
        if (fehl) alert(fehl + " Rahmen ließen sich nicht umstellen (zum Beispiel verkettete Rahmen).");
        else if (!n) alert("Bitte einen Textrahmen markieren.");
    }
    if (!app.documents.length) return;
    app.doScript(anwenden, ScriptLanguage.JAVASCRIPT, [], UndoModes.ENTIRE_SCRIPT, "Höhe wächst mit");
})();
