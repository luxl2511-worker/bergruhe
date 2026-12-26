# Bergruhe

Eine Web-App für ruhige Wintertage im Val Ferrera und Avers (Graubünden): Tagesplan nach Wetter, Tagestouren mit Sonnenzeiten, Schneeschuhrouten, Wege, Essen, Atemübungen, Webcams. Kein Konto, kein Tracking, Notizen bleiben auf dem Gerät.

- `index.html` ist fertig gebaut und läuft auch einzeln.
- Inhalte ändern: `src/inhalt.js`, danach `python tools/build.py`.
- Fakten mit Quellen: `daten/FAKTEN.md`. Fahrplan neu laden: `tools/bus.py raw.json`, dann `tools/build.py raw.json`.
- Touren neu rechnen: `tools/ziele.py` (Busse je Reisetag, mit Kürzeln nur einzelne Orte), `tools/touren.py` (Profil und Sonne, braucht das Höhenmodell, Adresse steht in der Datei).
- 3D-Karte: `karte/berg.js` mit MapLibre (BSD-3), Orte in `src/orte.js`. Schneekacheln: `tools/schnee.py`, dazu `tools/schnee.py weit`. Vorschaubilder: `tools/vorschau.py`. Fotos: `tools/fotos.py`, Autoren in `daten/fotos.json`. Links prüfen: `tools/links.sh`.
- Sonnenlauf in der 3D-Karte: Schatten in `karte/berg.js` (werfen), Test `tools/test_sonne.py`.
- Ausrüstung je Tour: Felder `ger` und `leih` in `src/inhalt.js`, Test `tools/test_geraet.py`.
- Test: `tools/test_berg.py` (3D), `tools/test_touren.py`, `tools/test.py` und `tools/test_offline.py` (Playwright).

Daten: Open-Meteo, WSL-Institut SLF, transport.opendata.ch, swisstopo, ASTRA, BAFU, Copernicus DEM und Sentinel-2, Mapterhorn, OpenStreetMap, Wikimedia Commons, Webcams von jufferien.ch und avers.ch. Schriften Grenze und Hind (SIL Open Font License).
