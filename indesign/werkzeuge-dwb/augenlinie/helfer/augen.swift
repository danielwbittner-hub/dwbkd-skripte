// Augenhelfer für „Augenlinie dwb“ (Apple Vision, nur Mac, alles lokal).
// Aufruf: augen <Auftragsdatei>   (UTF-8, je Zeile ein Bildpfad)
// Ausgabe: eine JSON-Liste auf stdout, in der Reihenfolge der Zeilen.
// Alle Werte normiert 0..1, Ursprung OBEN links, Bild aufrecht (EXIF angewendet).
// Bauen: swiftc -O augen.swift -o augen (macht installieren.command beim Einrichten).
import Foundation
import Vision
import ImageIO

let auftrag = try String(contentsOfFile: CommandLine.arguments[1], encoding: .utf8)
var ergebnis: [[String: Any]] = []

// Zeichnet das Bild auf mittelgrauen RGB-Grund: Vision bekommt so auch bei CMYK, Graustufen und
// Freistellern (durchsichtig wäre schwarz) verlässliche Pixel. Nebenbei: Wo ist das Bild durchsichtig?
func aufbereiten(_ bild: CGImage) -> (bild: CGImage, durchsichtig: Double, inhalt: [Double])? {
    let b = bild.width, h = bild.height
    guard let raum = CGColorSpace(name: CGColorSpace.sRGB),
          let klar = CGContext(data: nil, width: b, height: h, bitsPerComponent: 8, bytesPerRow: b * 4,
                               space: raum, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue),
          let grau = CGContext(data: nil, width: b, height: h, bitsPerComponent: 8, bytesPerRow: b * 4,
                               space: raum, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
    let flaeche = CGRect(x: 0, y: 0, width: b, height: h)
    klar.draw(bild, in: flaeche)
    grau.setFillColor(gray: 0.5, alpha: 1)
    grau.fill(flaeche)
    grau.draw(bild, in: flaeche)
    var leer = 0, x0 = b, y0 = h, x1 = -1, y1 = -1
    let punkte = klar.data!.bindMemory(to: UInt8.self, capacity: b * h * 4)   // erste Zeile = oben
    for y in 0..<h {
        for x in 0..<b {
            if punkte[(y * b + x) * 4 + 3] < 128 { leer += 1; continue }
            x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y)
        }
    }
    guard let fertig = grau.makeImage() else { return nil }
    let inhalt = x1 < 0 ? [0, 0, 1, 1] : [Double(x0) / Double(b), Double(y0) / Double(h),
                                          Double(x1 + 1) / Double(b), Double(y1 + 1) / Double(h)]
    return (fertig, Double(leer) / Double(b * h), inhalt)
}

// autoreleasepool: sonst sammeln sich bei großen Auswahlen alle Bildpuffer im Speicher.
for pfad in auftrag.split(whereSeparator: { $0 == "\n" || $0 == "\r" }).map(String.init) { autoreleasepool {
    var eintrag: [String: Any] = ["pfad": pfad, "gesichter": []]
    let url = URL(fileURLWithPath: pfad)
    let optionen: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true,
                                     kCGImageSourceCreateThumbnailWithTransform: true,
                                     kCGImageSourceThumbnailMaxPixelSize: 1600]
    guard let quelle = CGImageSourceCreateWithURL(url as CFURL, nil),
          let roh = CGImageSourceCreateThumbnailAtIndex(quelle, 0, optionen as CFDictionary),
          let auf = aufbereiten(roh) else {
        eintrag["fehler"] = "nicht lesbar"
        ergebnis.append(eintrag)
        return
    }
    let bild = auf.bild
    let breite = Double(bild.width), hoehe = Double(bild.height)
    eintrag["b"] = breite
    eintrag["h"] = hoehe
    let eigenschaften = CGImageSourceCopyPropertiesAtIndex(quelle, 0, nil) as? [CFString: Any]
    eintrag["orientierung"] = (eigenschaften?[kCGImagePropertyOrientation] as? Int) ?? 1
    eintrag["frei"] = auf.durchsichtig > 0.02
    eintrag["inhalt"] = auf.inhalt   // Kasten der sichtbaren Pixel: links, oben, rechts, unten

    // Erst die Gesichtskästen (Revision 3 liefert die Kopfdrehung), dann darin die Augen.
    let kaesten = VNDetectFaceRectanglesRequest()
    kaesten.revision = VNDetectFaceRectanglesRequestRevision3
    let anfrage = VNDetectFaceLandmarksRequest()
    var drehungen: [UUID: Double] = [:]
    do {
        let sucher = VNImageRequestHandler(cgImage: bild, options: [:])
        try sucher.perform([kaesten])
        for k in kaesten.results ?? [] { drehungen[k.uuid] = k.yaw?.doubleValue ?? 0 }
        anfrage.inputFaceObservations = kaesten.results ?? []
        if !(kaesten.results ?? []).isEmpty { try sucher.perform([anfrage]) }
    }
    catch { eintrag["fehler"] = "Vision: \(error.localizedDescription)" }

    var gesichter: [[String: Any]] = []
    for gesicht in anfrage.results ?? [] {
        let r = gesicht.boundingBox   // Vision: Ursprung unten links
        func mitte(_ flaeche: VNFaceLandmarkRegion2D?) -> [Double]? {
            guard let f = flaeche, f.pointCount > 0 else { return nil }
            let punkte = f.pointsInImage(imageSize: CGSize(width: breite, height: hoehe))
            let x = punkte.map { Double($0.x) }.reduce(0, +) / Double(punkte.count)
            let y = punkte.map { Double($0.y) }.reduce(0, +) / Double(punkte.count)
            return [x / breite, 1 - y / hoehe]
        }
        let l = mitte(gesicht.landmarks?.leftPupil) ?? mitte(gesicht.landmarks?.leftEye)
        let re = mitte(gesicht.landmarks?.rightPupil) ?? mitte(gesicht.landmarks?.rightEye)
        guard let a = l, let b = re else { continue }
        gesichter.append([
            "augen": [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
            // Kopfkasten: x, y, Breite, Höhe
            "kopf": [Double(r.minX), 1 - Double(r.maxY), Double(r.width), Double(r.height)],
            // Kopfdrehung in Radiant; positiv = blickt zur rechten Bildseite
            "drehung": drehungen[gesicht.uuid] ?? 0,
        ])
    }
    // Größtes Gesicht zuerst.
    gesichter.sort { ($0["kopf"] as! [Double])[3] > ($1["kopf"] as! [Double])[3] }
    eintrag["gesichter"] = gesichter
    ergebnis.append(eintrag)
} }

let daten = try JSONSerialization.data(withJSONObject: ergebnis, options: [.sortedKeys])
FileHandle.standardOutput.write(daten)
