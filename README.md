# Bergruhe

Eine Web-App für ruhige Wintertage im Val Ferrera und Avers (Graubünden): Tagesplan nach Wetter, Tagestouren mit Sonnenzeiten, Schneeschuhrouten, Wege, Essen, Atemübungen, Webcams. Kein Konto, kein Tracking, Notizen bleiben auf dem Gerät.

- `index.html` ist fertig gebaut und läuft auch einzeln.
- Inhalte ändern: `src/inhalt.js`, danach `python tools/build.py`.
- Fakten mit Quellen: `daten/FAKTEN.md`. Fahrplan neu laden: `tools/bus.py raw.json`, dann `tools/build.py raw.json`.
- Touren neu rechnen: `tools/ziele.py` (Busse je Reisetag), `tools/touren.py` (Profil und Sonne, braucht das Höhenmodell, Adresse steht in der Datei).
- Test: `tools/test_touren.py`, `tools/test.py` und `tools/test_offline.py` (Playwright).

Daten: Open-Meteo, WSL-Institut SLF, transport.opendata.ch, swisstopo, ASTRA, BAFU, Copernicus DEM, Webcams von jufferien.ch und avers.ch. Schriften Grenze und Hind (SIL Open Font License).
