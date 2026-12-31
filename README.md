# Bergruhe

Eine Web-App für ruhige Wintertage im Val Ferrera und Avers (Graubünden): Tagesplan nach Wetter, Tagestouren mit Sonnenzeiten, Schneeschuhrouten, Wege, Essen, Atemübungen, Webcams. Kein Konto, kein Tracking, Notizen bleiben auf dem Gerät.

- `index.html` ist fertig gebaut und läuft auch einzeln.
- Inhalte ändern: `src/inhalt.js`, danach `python tools/build.py`.
- Fakten mit Quellen: `daten/FAKTEN.md`. Fahrplan neu laden: `tools/bus.py raw.json`, dann `tools/build.py raw.json`.
- Touren neu rechnen: `tools/ziele.py` (Busse je Reisetag, mit Kürzeln nur einzelne Orte), `tools/touren.py` (Profil und Sonne, braucht das Höhenmodell, Adresse steht in der Datei).
- Mit dem Auto: `planAuto()` in `src/app.js` rechnet ohne Fahrplan, Minuten aus `daten/auto.json` (`tools/auto.py`), Test `tools/test_auto.py`.
- 3D-Karte: `karte/karte.js` mit MapLibre (BSD-3), Orte in `src/orte.js`. Schneekacheln: `tools/schnee.py`, dazu `tools/schnee.py weit`. Vorschaubilder: `tools/vorschau.py`. Fotos: `tools/fotos.py`, Autoren in `daten/fotos.json`. Links prüfen: `tools/links.sh`.
- Sonnenlauf in der 3D-Karte: Schatten in `karte/karte.js` (werfen), Test `tools/test_sonne.py`.
- Aufbau: `src/app.js` rechnet, `src/ansicht.js` zeigt, `src/szene.js` malt das Titelbild, `src/spur.js` holt das Tagebuch. Gestaltung: erst `DESIGN.md` lesen.
- Titelbild: `tools/blick.py` rechnet Farbe, Normale und Sonnenzeiten je Bildpunkt aus Geländemodell und Luftbild (`daten/blick.json` nennt die Standorte).
- Tagebuch: Garmin Cirqa, Garmin Connect, intervals.icu, dann liest die App mit dem Schlüssel der Nutzerin oder des Nutzers. Der Schlüssel liegt nur im Browser. Test `tools/test_spur.py` mit nachgestellten Daten.
- Tiere, Motive, Abende: `src/natur.js`, Tierfotos `tools/tiere.py`, Test `tools/test_natur.py`.
- Bilder aller Ansichten: `tools/bilder.py`.
- Ausrüstung je Tour: Felder `ger` und `leih` in `src/inhalt.js`, Test `tools/test_geraet.py`.
- Suche im Tab Touren und die zwei Empfehlungen, die nur unter Heute stehen (`suche()` und `obenIds()` in `src/ansicht.js`): Test `tools/test_suche.py`.
- Dreibündenstein ab Pradaschier (Bahn, Umkehrzeit, Status mit Datum im Feld `status`): Test `tools/test_pradasch.py`.
- Piz Piot (Überschreitung, Vergleich der Wege, nur bis Lawinenstufe 2 über das Feld `bis`): Test `tools/test_piot.py`, Spur aus `UEBER` in `tools/skitour.py`.
- Nichts Erledigtes mehr, Anrufe noch da: `tools/test_begleiter.py`.
- Desktop ab 1024 px (Regeln in `DESIGN.md`): Test `tools/test_desktop.py`, mit `2d` oder `3d` am Ende nur ein Teil.
- Test: `tools/test_berg.py` (3D), `tools/test_touren.py`, `tools/test.py` und `tools/test_offline.py` (Playwright). `tools/test_griff.py` prüft Schieber, Ziehen, Atmen und den Betrieb ohne WebGL.

Daten: Open-Meteo, WSL-Institut SLF, transport.opendata.ch, swisstopo, ASTRA, BAFU, Copernicus DEM und Sentinel-2, Mapterhorn, OpenStreetMap, Wikimedia Commons, Webcams von jufferien.ch und avers.ch. Schrift Mona Sans von GitHub (SIL Open Font License, verkleinerter Zeichensatz).
- Umkehrzeit mit dem Auto (Tageslicht, letzte Bahn, eigener Termin, Rückwege in `UMKEHR`): Regel und Herkunft in `daten/umkehr.md`, Test `tools/test_umkehr.py`.
