# Bergruhe

Eine Web-App für ruhige Wintertage im Val Ferrera und Avers (Graubünden): Tagesplan nach Wetter, Tagestouren mit Sonnenzeiten, Schneeschuhrouten, Wege, Essen, Atemübungen, Webcams. Kein Konto, kein Tracking, Notizen bleiben auf dem Gerät.

- `index.html` ist fertig gebaut und läuft auch einzeln.
- Inhalte ändern: `src/inhalt.js`, danach `python tools/build.py`.
- Fakten mit Quellen: `daten/FAKTEN.md`. Fahrplan neu laden: `tools/bus.py raw.json`, dann `tools/build.py raw.json`.
- Touren neu rechnen: `tools/ziele.py` (Busse je Reisetag, mit Kürzeln nur einzelne Orte), `tools/touren.py` (Profil und Sonne, braucht das Höhenmodell, Adresse steht in der Datei).
- Mit dem Auto: `planAuto()` in `src/plan.js` rechnet ohne Fahrplan, Minuten aus `daten/auto.json` (`tools/auto.py`), Test `tests/test_auto.py`.
- 3D-Karte: `src/karte/` mit MapLibre (BSD-3), gebaut nach `karte/karte.js`. `karte/berg.js` lädt nur Seiten neu, die noch einen Stand von vor dem 31.12.2026 offen haben, Orte in `src/orte.js`. Schneekacheln: `tools/schnee.py`, dazu `tools/schnee.py weit`. Vorschaubilder: `tools/vorschau.py`. Fotos: `tools/fotos.py`, Autoren in `daten/fotos.json`. Links prüfen: `tools/links.sh`.
- Sonnenlauf in der 3D-Karte: Schatten in `src/karte/sonne.js` (werfen), Test `tests/test_sonne.py`.
- Gestaltung, Navigation und Controls der Karte: erst `DESIGN.md` lesen.
- Titelbild: `tools/blick.py` rechnet Farbe, Normale und Sonnenzeiten je Bildpunkt aus Geländemodell und Luftbild (`daten/blick.json` nennt die Standorte).
- Tagebuch: Garmin Cirqa, Garmin Connect, intervals.icu, dann liest die App mit dem Schlüssel der Nutzerin oder des Nutzers. Der Schlüssel liegt nur im Browser. Test `tests/test_spur.py` mit nachgestellten Daten.
- Tiere, Motive, Abende: `src/arten.js` und `src/abenddaten.js`, Tierfotos `tools/tiere.py`, Test `tests/test_natur.py`.
- Umkehrzeit mit dem Auto (Tageslicht, letzte Bahn, eigener Termin, Rückwege in `UMKEHR`): Regel und Herkunft in `daten/umkehr.md`, Test `tests/test_umkehr.py`.
- Bilder aller Ansichten: `tools/bilder.py`.
- Ausrüstung je Tour: Felder `ger` und `leih` in `src/inhalt.js`, Test `tests/test_geraet.py`.
- Suche im Tab Touren und die zwei Empfehlungen, die nur unter Heute stehen (`suche()` in `src/suche.js`, `obenIds()` in `src/heute.js`): Test `tests/test_suche.py`.
- Dreibündenstein ab Pradaschier (Bahn, Umkehrzeit, Status mit Datum im Feld `status`): Test `tests/test_pradasch.py`.
- Piz Piot (Überschreitung, Vergleich der Wege, nur bis Lawinenstufe 2 über das Feld `bis`): Test `tests/test_piot.py`, Spur aus `UEBER` in `tools/skitour.py`.
- Nichts Erledigtes mehr, Anrufe noch da: `tests/test_begleiter.py`.
- Desktop ab 1024 px (Regeln in `DESIGN.md`): Test `tests/test_desktop.py`, mit `2d` oder `3d` am Ende nur ein Teil.
- Test: `tests/test_berg.py` (3D), `tests/test_touren.py`, `tests/test.py` und `tests/test_offline.py` (Playwright). `tests/test_griff.py` prüft Schieber, Ziehen, Atmen und den Betrieb ohne WebGL.

## Aufbau

`src/` hat ES-Module, eine Aufgabe je Datei. `tools/build.py` ordnet sie nach ihren Importen und klebt sie in die eine `index.html`, die Karte nach `karte/karte.js`. Beide Ausgaben nie von Hand ändern. `tools/` hat die Werkzeuge für Daten und Bilder, `tests/` die Tests und ihre Proben.

| Modul | Aufgabe |
|---|---|
| **Grundlage** | |
| `kern.js` | Kleinste Helfer: Element suchen, Text entschärfen, Speicher br.*, Adresse der Seite. |
| `zeit.js` | Datum, Uhrzeit und Wochentag in Zürcher Zeit. |
| `zustand.js` | Was gerade gewählt ist: Tab, Tag, Filter, Auto. Dazu der Zugriff auf eine Tour. |
| `start.js` | Startet die App. |
| **Daten** | |
| `inhalt.js` | Alle Texte und Angaben zu Touren, Gasthäusern, Übungen und Tagen. |
| `orte.js` | Punkte entlang der Touren mit Lage, Bild und Text. |
| `arten.js` | Angaben zu Tieren, Fotomotiven und Verhalten. |
| `abenddaten.js` | Angaben zu Veranstaltungen und Ideen, wenn es dunkel ist. |
| `laden.js` | Holt Wetter und Lawinenbulletin und weiss, wann sie veraltet sind. |
| `paket.js` | Lädt Karten für unterwegs auf das Gerät und füllt fehlende Teile still nach. |
| **Rechnen** | |
| `wetter.js` | Rechnet aus den Wetterdaten Werte und Worte je Tag und Ort. |
| `lage.js` | Lawinenstufe je Tour und der Hinweis dazu, amtlich oder nicht bestätigt. |
| `bulletin.js` | Lawinenbulletin lesen und das Problem je Tour zeigen. |
| `regeln.js` | Welche Tour an welchem Tag möglich ist und welche zwei die App vorschlägt. |
| `fahrt.js` | Fahrzeiten mit Bus und Auto, früh los oder nach dem Frühstück. |
| `plan.js` | Ablauf einer Tour mit Uhrzeiten und Umkehrzeit. |
| `suche.js` | Findet Touren auch bei Tippfehlern. |
| `sortieren.js` | Reihenfolge der Touren nach Fahrzeit, Höhe oder Schwierigkeit. |
| **Rahmen** | |
| `seite.js` | Zeichnet den gewählten Tab und die Leiste der Tabs. |
| `navi.js` | Verlauf, Zurück und welche Ebene über dem Tab liegt. |
| `blatt.js` | Das Blatt über dem Tab: füllen, ziehen, schliessen. |
| `bedienung.js` | Ein Ort für alle Klicks und Eingaben der Seite. |
| `auffrischen.js` | Holt neue Daten, wenn sie fällig sind, ohne beim Lesen zu stören. |
| `teile.js` | Kleine Bausteine der Anzeige: Symbole, Zeilen, Tagesleiste, Telefon und Rega. |
| **Tabs** | |
| `heute.js` | Tab Heute. |
| `touren.js` | Tab Touren mit Filtern und Liste. |
| `essen.js` | Tab Essen und das Blatt eines Gasthauses. |
| `ruhe.js` | Tab Ruhe mit Übungen, Klängen und Notiz. |
| `live.js` | Tab Live mit Bulletin, Wetter, Kameras und Abfahrten. |
| **Blätter** | |
| `tourblatt.js` | Inhalt des Blatts einer Tour. |
| `lawinenwissen.js` | Nachschlagen zu Lawinenproblemen, Stufen und Notfall. |
| `ausruestung.js` | Welche Ausrüstung eine Tour braucht und wo man sie leiht. |
| `tiere.js` | Blatt Tiere und Fotos. |
| `abend.js` | Blatt mit Ideen für den Abend, passend zu Himmel und Tag. |
| `pass.js` | Blatt zum Via Mia Pass und was davon schon benutzt ist. |
| `cirqa.js` | Verbindung zur Garmin Cirqa einrichten und Aufzeichnungen einlesen. |
| `gang.js` | Blatt einer aufgezeichneten Tour mit Karte und Verlauf. |
| `uebung.js` | Atemübung in voller Grösse. |
| **Bausteine** | |
| `tourkarte.js` | Eine Tour als Karte in den Listen. |
| `tourgruppen.js` | Texte über den Gruppen der Tourenliste, zum Beispiel Bergtouren und kleine Wege. |
| `buehne.js` | Titelbild auf Heute mit Uhrzeit zum Schieben. |
| `szene.js` | Malt das bewegte Titelbild mit Sonnenstand und Wetter. |
| `sonnenband.js` | Band, das zeigt, wann ein Ort Sonne hat. |
| `bilder.js` | Vorschaubilder von Touren und Gasthäusern und die Bildnachweise. |
| `profil.js` | Höhenprofil mit Sonne, GPX-Datei und Mitlesen unterwegs. |
| `tafel.js` | Abfahrtstafel der Postautos. |
| `flach.js` | Flache Karte, wenn 3D nicht geht. |
| `klang.js` | Klänge und Glocke für die Ruhe. |
| `tagebuch.js` | Tagebuch mit Schlaf, Puls und Gängen aus intervals.icu. |
| `kalender.js` | Pläne als Kalenderdatei ausgeben. |
| `karte3d.js` | Entscheidet, ob die 3D-Karte geht, und lädt sie erst beim Öffnen. |
| **3D-Karte** | |
| `karte/karte.js` | Öffnet und schliesst die 3D-Karte und verteilt die Klicks darin. |
| `karte/stand.js` | Gemeinsamer Zustand der 3D-Karte und Rechnen entlang einer Spur. |
| `karte/stil.js` | Quellen, Farben und Schichten der Karte. |
| `karte/ebenen.js` | Kartenbild, Ebenen, Legende und ihr Menü. |
| `karte/marken.js` | Namen und Punkte auf der Karte, ohne dass sie sich überdecken. |
| `karte/leiste.js` | Die Karten am unteren Rand mit Tour, Halt oder Gasthaus. |
| `karte/kamera.js` | Bewegt die Kamera und passt eine Spur ins Bild. |
| `karte/tour.js` | Ansicht einer einzelnen Tour. |
| `karte/uebersicht.js` | Alle Touren oder alle Gasthäuser als Punkte. |
| `karte/flug.js` | Fliegt die Spur ab. |
| `karte/sonne.js` | Sonnenlauf: Schatten des Geländes je Uhrzeit. |
| `karte/standort.js` | Eigener Standort und Auskunft zu den Wegen ringsum. |

## Tests

Eine Reihe: `tests/alle.sh <chromium> wege karte ...` gegen einen Server auf 127.0.0.1:8301. 3D-Tests einzeln laufen lassen (`N=1`).

- `test_wege.py` öffnet von jedem Tab alle Wege und prüft, dass Zurück an den Ausgangspunkt führt.
- `test_schnell.py` schliesst ein Blatt und tippt sofort weiter. Der letzte Tipp muss gelten.
- `test_karte.py` prüft die Controls der Karte bei 390 und 1440 Breite.
- `test_update.py` geht mit gespeicherten Daten von einer alten Version auf die neue, auch ohne Netz.
- `vergleich.py` schreibt Pläne und Umkehrzeiten aller Touren an allen Tagen in eine Datei. Zwei Stände, zwei Dateien, `cmp`.

Daten: Open-Meteo, WSL-Institut SLF, transport.opendata.ch, swisstopo, ASTRA, BAFU, Copernicus DEM und Sentinel-2, Mapterhorn, OpenStreetMap, Wikimedia Commons, Webcams von jufferien.ch und avers.ch. Schrift Mona Sans von GitHub (SIL Open Font License, verkleinerter Zeichensatz).
