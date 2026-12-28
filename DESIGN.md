# Design der App Bergruhe

Gilt seit 26.12.2026. Wer weiterarbeitet, hält sich daran und entscheidet nicht neu.

## Richtung
- **Produkt:** begleitet eine Person sieben Wintertage lang durch ein Tal, in dem die Sonne das Dorf nur zwei Stunden erreicht.
- **Charakter:** still, genau, hell.
- **Welt:** Schnee, Schatten der Grate, erstes Licht.
- **Moment:** das Titelbild auf Heute. Die echten Berge aus dem Höhenmodell, beleuchtet nach Sonnenstand, Uhrzeit und Wetter. Man zieht die Sonne durch den Tag. Dasselbe Bild trägt nachts die Atemübung.
- **Kennzeichen:** das Sonnenband. Ein schmaler Streifen von 8 bis 17 Uhr, golden, wenn Licht auf Dorf oder Weg fällt. Immer gerechnete Daten, nie Schmuck.

## Regeln
1. Gold heisst Sonne. Alpenrose-Pink ist der einzige Akzent für Bedienung. Rot und Grün nur für Gefahr und offen.
2. Ein gefüllter Knopf je Ansicht. Daneben höchstens ein leiser. Alles Weitere sind Zeilen mit Pfeil oder Symbolen.
3. Listen statt Kartenstapel. Eine Tour ist eine Zeile, Details stehen im Blatt.
4. Zuerst, was als Nächstes passiert. Dann der Tag. Dann der Rest.
5. Sicherheit bleibt sichtbar: Lawinenstufe, "nur mit Guide", Wildruhe, letzter Bus, Rega. Nie hinter einem Tipp verstecken.
6. Bewegung nur als Antwort auf eine Handlung. Einstieg nur beim Wechsel des Bereichs. Nur transform und opacity.
7. Fotos nur im Blatt, mit Jahreszeit. Listen zeigen die einheitlichen Schneebilder aus der 3D-Karte.
8. Texte: Satzanfang gross, sonst normal. Keine Grossbuchstaben-Label, keine Mittelpunkte, keine Pfeile in Knöpfen, keine Ausrufezeichen.

## Masse
- Raster 4. Seitenrand 20. Zwischen Gruppen 32 bis 40, in Gruppen 8 bis 16. Tippziel mindestens 44.
- Schrift: Mona Sans variabel (Gewicht und Breite), eingebettet. Titel breit (wdth 112), Zahlen tabellarisch.
  Stufen: 34 Titel, 24 Abschnitt, 19 Zeile gross, 17 Text, 15 Nebentext, 13 Beschriftung.
- Radien: Blatt 28, Karte 20, Bild in Zeile 12, Knopf 14.
- Eine Kurve: cubic-bezier(.22,1,.36,1). 160 ms Antwort, 420 ms Blatt.
- Farben stehen als Variablen oben in src/app.css, hell und dunkel.

## Desktop
Gilt ab 1024 px Breite, im CSS eine einzige Abfrage am Ende von src/app.css, im Code `gross1()` und in der 3D-Karte `desktop()`. Darunter ändert sich nichts, auch nicht am Handy im Querformat.
1. Navigation als Leiste links, 208 breit. Inhalt höchstens 1480 breit, Rand 40, Fliesstext höchstens 68 Zeichen.
2. Heute und Ruhe: das Bergbild steht links über die ganze Höhe, darauf Tag und Uhrzeit. Rechts läuft der Inhalt. Das Bild nie über die ganze Breite, sonst ist der Gipfel abgeschnitten.
3. Touren und Essen: Listen in zwei Spalten. Live: Wetter und Lawinen links, Bus, Kameras und Vergleich rechts.
4. Das Blatt steht als Fenster in der Mitte, 760 breit, ohne Griff. Es schliesst mit Escape, dem Kreuz oder einem Klick daneben.
5. 3D-Karte: Karten als Spalte links, die Kamera rechnet mit der freien Fläche rechts davon. Ein Klick auf eine Karte wählt, Scrollen wählt nicht. Plus, Minus und Kompass unten rechts.
6. Nichts scrollt waagrecht, denn mit der Maus kommt man dort nicht hin. Filter brechen um, Kameras stehen im Raster.
7. Hover tönt die Fläche leicht. Der Fokusrahmen ist immer sichtbar, in Listen liegt er innen, und nach dem Neuzeichnen bleibt er auf demselben Knopf.

## Quellen
- Apple, Human Interface Guidelines: Sheets (Griff zeigen, Wischen zum Schliessen, nur ein Blatt), Tab bars (sichtbar lassen, nur Navigation, ein Wort je Reiter), Layout (Wichtiges oben, Details schrittweise), Motion (kurz, abbrechbar, abschaltbar), Typography (keine dünnen Schnitte, wenige Schriften). https://developer.apple.com/design/human-interface-guidelines/
- Apple Design Awards 2026: Tide Guide gewann mit einer Palette, die dem Himmel folgt, und Daten, die jeder sofort liest. https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/
- Skills: unslop-ui von Damir Sokolovsky (@heydamir, CC BY 4.0), frontend-design.

## Was an der alten App nach Baukasten aussah
| Zeichen | Wo | Jetzt |
|---|---|---|
| Alles gleich wichtig | Touren 17 600 px, Essen 8 000 px lang | Empfehlung, dann Zeilen, Details im Blatt |
| Überall Umriss-Knöpfe | vier je Gasthaus, neun Filter als Wand | ein Hauptknopf, Rest Zeilen, Filter in einer Reihe |
| Krumme Abstände | 9, 11, 13, 7 px | Raster 4 |
| Schrift wirkt mittelalterlich | Grenze als Titel | eine Familie, Rang durch Grösse und Breite |
| Schema statt Bild | Talprofil als Kopf | gerechnetes Bergbild |
| Tagesleiste springt | auf jeder Seite woanders | immer unter dem Titel, bleibt beim Scrollen oben |
| Blatt ohne Griff | Detailblatt | Griff, Ziehen, Einfahrt und Ausfahrt |
| Bunte Fotomischung | Sommerwiesen neben Schnee | Schneebilder in Listen |
