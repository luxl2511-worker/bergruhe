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

## Navigation
Gilt seit 31.12.2026. Code: `src/navi.js`. Prüft: `test_wege.py`.
1. **Ein Tab, darüber höchstens eine sichtbare Ebene.** Blatt, 3D-Karte und Atemübung liegen nie aufeinander. Öffnet sich eines, geht das andere zu.
2. **Zurück geht genau einen Schritt**, egal ob Geste, Browser, Escape oder der Pfeil oben links, und landet an derselben Scrollposition. Das Kreuz im Blatt und ein Klick daneben schliessen bis zum Tab. Ein Tabwechsel ist auch ein Schritt.
3. **Ablauf und Karte sind zwei Ansichten derselben Tour**, der Umschalter oben wechselt. Das ist kein Schritt. Genauso Gasthaus und seine Karte, Bulletin und Lawinenwissen, und die zwei Wege auf den Piz Piot.
4. **Höchstens drei Schritte über dem Tab**, je Art einer: Auswahl (Übersichtskarte, Wo bin ich, Ausrüstung, Tiere, Abendideen), dann Tour, dann Nachschlagen (Lawinen, Ausrüstung, Tiere, Übung) oder Gasthaus. Drei und nicht eine, weil man aus einer Tour kurz etwas nachliest und danach wieder in der Tour sein will.
5. **Keine Schleife.** Führt ein Knopf zu etwas, das schon darunter liegt, geht er dorthin zurück. Eine zweite Tour ersetzt die erste. Ausrüstung und Tiere zeigen aus einer Tour heraus keine Links zu anderen Touren.
6. **Jeder Inhalt hat einen Ort.** Eine Liste steht im Tab. Die Karte zeigt dieselben Dinge als Punkte und nur das gewählte als kleine Karte.

### Controls der Karte
1. Ständig sichtbar: Schliessen oder Zurück, Ebenen, Standort, unten Abfliegen als Hauptaktion und daneben leise der Sonnenlauf. Am Desktop kommen die Zoomknöpfe dazu.
2. Der Sonnenlauf bleibt auch in den Übersichten und bei «Wo bin ich», weil er sonst dort verloren wäre. Abfliegen gibt es nur bei einer Tour mit Spur.
3. Das Menü der Ebenen hat das Kartenbild (Schnee, Karte, Sommer), die Schalter Hänge über 30°, Wildruhe und Alle Wege und die Quellen. Escape, Zurück oder ein Tipp daneben schliessen zuerst das Menü.
4. Sind Hänge oder Wildruhe an, steht ihre Farbe als kleine Legende auf der Karte, auch bei geschlossenem Menü. Bei einer Tour ohne Tafeln und bei «Wo bin ich» sind sie von selbst an.
5. Jedes Tippziel ist mindestens 44 gross. Namen auf der Karte sind sichtbar kleiner, reagieren aber auf 44. Geprüft von `test_karte.py`.

### Screens und Wege
Vorher ist der Stand vom 29.12.2026 (c2f34b0).

| Screen | Vorher erreichbar von, führte zu | Jetzt |
|---|---|---|
| Fünf Tabs | ersetzten sich im Verlauf, Zurück verliess die App | jeder Wechsel ein Schritt |
| Tourblatt | Heute, Touren, Tiere, Ausrüstung, jede Karte. Führte zu 3D-Karte, Lawinen, Ausrüstung, Tiere, Übung | Tour, Ansicht Ablauf |
| 3D-Karte einer Tour | lag über dem Tourblatt. «Ablauf» schloss sie und öffnete das Blatt neu. **Schleife** | Tour, Ansicht Karte |
| 3D-Karte «Alle Touren» | Touren und «Alle» in jeder Tourkarte. **Zweite Tourenliste, Schleife** | Auswahl, nur aus dem Tab Touren, ohne Liste |
| 3D-Karte «Essen im Tal» | Essen, Gasthaus, Haltepunkte. **Zweite Gasthausliste, Schleife** | Auswahl aus dem Tab Essen, ohne Liste |
| 3D-Karte «Wo bin ich» | Heute, Touren. «Alle» führte weiter zu allen Touren. **Schleife** | Auswahl, führt nur zur Tour eines angetippten Wegs |
| Gasthaus | Essen. Haltepunkte führten statt hierher in die Essenskarte | Gasthaus, Ansicht Angaben oder Karte |
| Andere Tour | «Bus verpasst». **Zweite Tourenliste** | weg, führt in den Tab Touren zum Filter «Passt noch». Er zeigt nach derselben Regel alle statt nur drei |
| Lawinenbulletin | Tour, Live. «Zurück zur Tour» öffnete das Tourblatt neu, oben statt an der alten Stelle | Nachschlagen «Lawinen», Ansicht Bulletin |
| Lawinenwissen | Tour, Live, Touren, Bulletin. **Schleife mit Bulletin und Tour** | Nachschlagen «Lawinen», Ansicht Wissen |
| Bulletin Avers unter Live | stand dort ganz, die Tabelle darüber öffnete denselben Text noch einmal als Blatt. **Doppelt** | steht unter Live, die Tabelle öffnet nur die anderen Gebiete. Aus einer Tour kommt das Bulletin ihrer Region als Blatt |
| Was brauchst du wofür | Touren, Tour. Führte zu jeder Tour. **Schleife** | «Ausrüstung», aus einer Tour ohne Tourenliste |
| Ausrüstung holen | Touren. **Dieselben Läden wie im Blatt darüber** | Teil von «Ausrüstung» |
| Tiere und Fotos | Heute, Touren, Tour. Führte zu Touren. **Schleife** | aus einer Tour ohne Tourenliste |
| Wenn es dunkel ist | Heute, Ruhe. Führte zur Karte von morgen | Auswahl |
| Via Mia Pass, Cirqa, Aufzeichnung | Live, Ruhe | Nachschlagen |
| Atemübung | Ruhe, Heute, Tour. Schloss das Tourblatt, danach stand man im Tab | Nachschlagen, danach wieder in der Tour |
| Berichte der Regionen | Touren und Live. **Doppelt** | Live, der Tab Touren führt hin |
| Flache Karte ohne WebGL | statt «Wo bin ich», im Tourblatt statt der 3D-Karte | wie bisher |

Absichtlich doppelt: Rega und Lawinenstufe stehen überall, wo es um eine Tour geht. Eine Kamera steht auf Heute, alle unter Live. Die zwei Empfehlungen stehen nur unter Heute.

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
