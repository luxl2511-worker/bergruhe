# Wegnetz und Offline-Paket

Stand 27.12.2026. Erzeugt mit `tools/netz.py` (`wege`, `kacheln`, `pruefen`).

## Wegnetz: `daten/netz.geojson`

1,49 MB roh, 0,37 MB mit gzip, 1579 Linien. Rahmen 9,100 bis 9,739 Ost, 46,367 bis 46,855 Nord. Gewählt ist alles, was 9,14 bis 9,68 / 46,38 bis 46,84 berührt. Wege werden am Rand nicht abgeschnitten, deshalb sind auch Safiental, Lenzerheide und Savognin zum Teil dabei.

| `a` | Inhalt | Linien / Wege | km |
|---|---|---|---|
| `s` | Sommerwanderweg | 1328 / ohne Namen | 3403 |
| `w` | Winterwanderweg, signalisiert | 138 / 138 | 686 |
| `t` | Schneeschuhweg, signalisiert | 24 / 24 | 134 |
| `r` | SAC-Schneeschuhroute, **nicht signalisiert** | 89 / 28 mit Namen | 275 |

- `n` Name, `nr` Nummer (immer Text), `hm` Aufstieg in Metern. Fehlt ein Wert in der Quelle, fehlt das Feld.
- `km`: bei `w` und `t` die offizielle Länge des ganzen Wegs, bei `r` die gezeichnete Länge samt Varianten, bei `s` nur die Länge dieser Linie.
- Stichrouten sind uneinheitlich: 371 und 591 zählen hin und zurück, 375 (Pürt–Juf, 5,1 km) nur hin.
- `min`: bei `w` und `t` die Zeit für den ganzen Weg in Zeichenrichtung. Bei `r` **nur der Aufstieg**, der Abstieg kommt dazu.
- `k`: bei `s` wander, berg oder alpin. Bei `t` leicht oder mittel. Bei `r` die SAC-Skala WT1 bis WT4.
- Vereinfacht auf 6 m statt 5 m, sonst wären es 1,66 MB.

Geprüft: 370, 371, 375, 376, 377 (`w`) und 591 (`t`) sind da. 371 und 375 liegen höchstens 6 m neben den GPX-Spuren des Projekts.

Grenzen:
- Ein Sommerweg sagt nichts darüber, ob er im Winter begehbar oder sicher ist.
- Italien fehlt bei den Sommerwegen und den signalisierten Winterwegen (Valle di Lei, Madesimo, Montespluga). OSM ist nicht verwendet, also gilt auch keine ODbL.
- Sommerwege haben in der Quelle keinen Wegnamen, nur Straßennamen. Die sind weggelassen.
- 56 Linien mit `r` haben in der Quelle keine Routeninfo, also weder Name noch Schwierigkeit.
- GR-W_169 (Lenzerheide) ist 5,2 km lang gezeichnet, angegeben sind 2,1 km. Der Fehler steckt in der Quelle.

## Gebiet des Pakets

Fünf Kästen (West, Süd, Ost, Nord), zusammen rund 1050 km²:

| Kasten | Grenzen |
|---|---|
| Avers, Val Ferrera | 9.38, 46.38, 9.67, 46.57 |
| Rheinwald | 9.15, 46.49, 9.42, 46.61 |
| San Bernardino | 9.14, 46.43, 9.25, 46.55 |
| Schams | 9.34, 46.55, 9.53, 46.69 |
| Dreibündenstein, Feldis, Brambrüesch | 9.42, 46.76, 9.57, 46.84 |

Thusis und das Domleschg dazwischen fehlen, dort fährt man nur durch.

## Gemessen

Kacheln und mittlere Größe in kB. Hang und Wild sind bis Zoom 14 vollständig geladen, sonst Stichproben von 25 (oder alle, wenn es weniger sind).

| Zoom | Kacheln | Karte / Hang | Wild / Gelände |
|---|---|---|---|
| 10 | 7 | 25,9 / 26,4 | 15,8 / 184,0 |
| 11 | 18 | 17,9 / 24,7 | 7,4 / 141,6 |
| 12 | 41 | 23,1 / 20,6 | 5,0 / 148,6 |
| 13 | 127 | 29,9 / 16,3 | 3,1 / 148,6 |
| 14 | 431 | 30,6 / 9,8 | 1,7 / 155,7 |
| 15 | 1635 | 31,3 / 4,6 | 1,1 / 153,1 |

Kein einziger 404. Hang hat keine leeren Kacheln. Wild liefert leere Flächen als durchsichtiges PNG mit Status 200: 0 von 7, 2 von 18, 13 von 41, 60 von 127 und 290 von 431 (Zoom 10 bis 14), bei Zoom 15 waren es 19 von 25 in der Stichprobe.

## Pakete

Immer dabei: Karte, Hang und Wild bis Zoom 14, Gelände bis 13. Mehr fragt `karte/karte.js` bei Hang, Wild und Gelände nicht ab.

| Paket | Karte in Zoom 15 | Kacheln | MB |
|---|---|---|---|
| **A, empfohlen** | überall im Gebiet | 3700 | **108** |
| B | bis 400 m neben allen Wegen | 3347 | 95 |
| C | bis 400 m neben `w`, `t`, `r` | 2561 | 71 |

Zum Vergleich: ohne Zoom 15 sind es 57 MB, alle vier Lagen bis Zoom 15 wären 435 MB. Der Messfehler der Stichproben liegt bei A um 3 MB. Der Speicher im Browser kann etwas mehr belegen.

**Empfehlung A.** B spart nur 13 MB und hat dafür Löcher genau dort, wo man sich verlaufen hat.

Beim Einbau beachten:
- Die Karte hat in `karte.js` `maxzoom:16` bei `tileSize:256`. Nah herangezoomt fragt sie Zoom 16 ab, der im Paket fehlt. Ohne Netz `maxzoom:15` setzen, dann wird Zoom 15 vergrößert.
- Höchstens 1000 Anfragen pro Minute an geo.admin.ch, bei 429 warten, bei 403 aufhören. Das ganze Paket hat 3507 Anfragen dorthin, also mindestens 4 Minuten Ladezeit. Das ist langsamer, als acht ungebremste Anfragen nebeneinander wären.

## Darf man das?

**Speichern auf dem eigenen Handy: ja, mit Quellenangabe.** Der Ladeweg über den Kartendienst von geo.admin.ch ist weder ausdrücklich erlaubt noch verboten.

| Quelle | Bedingung |
|---|---|
| swisstopo: Karte, Hang, Sommerwege, SAC-Routen | [Frei nutzen, weitergeben, bearbeiten, auch kommerziell. Quelle ist Pflicht](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices): „©swisstopo“ |
| ASTRA: Winter- und Schneeschuhwege | [Freie Nutzung, Quelle ist Pflicht](https://opendata.swiss/en/terms-of-use/#terms_by): Autor, Titel, Link |
| BAFU und Kantone: Wildruhezonen | Für die Bundesebene keine eigene Lizenzangabe gefunden, in [geocat](https://www.geocat.ch/geonetwork/srv/ger/catalog.search#/metadata/4a0c8bc7-89d1-484e-a34a-454a31267c41) steht nur die Rechtsverbindlichkeit. Die [Daten des Kantons Graubünden](https://www.geodienste.ch/services/wildruhezonen) sind frei, Quelle ist Pflicht |
| Mapterhorn: Gelände | [Offline speichern ist nach deren Wissen erlaubt](https://mapterhorn.com/faq), kein Limit. Für große Mengen empfehlen sie `pmtiles extract`. Quellen: [Liste](https://mapterhorn.com/attribution), hier nach der Liste wohl swissALTI3D, in Italien Regione Lombardia (CC BY 4.0) |

Zum Dienst von geo.admin.ch:
- Die [Nutzungsbedingungen](https://www.geo.admin.ch/en/general-terms-of-use-fsdi) (Ziffer 2.3) nennen für WMTS höchstens 1200 Anfragen pro Minute. Apps mit im Schnitt 20 000 Nutzern am Tag gelten als faire Nutzung. Bei zu viel Last kann der Zugang gesperrt werden.
- Dieselbe Ziffer sagt, für Offline-Systeme „sollte“ man den Download-Dienst nehmen. Die [WMTS-Anleitung](https://docs.geo.admin.ch/visualize-data/wmts.html) rechnet dagegen damit, dass Apps Kacheln lokal speichern, und verlangt dann, veraltete zu löschen.
- Offizielle [Offline-Archive (PMTiles)](https://docs.geo.admin.ch/download-data/stac-api/pmtiles.md) gibt es nur für die normale Karte in Farbe und Grau und das Luftbild, nicht für Winterkarte, Hang oder Wild.
- Für viele Anfragen soll man sich vorher bei webgis@swisstopo.ch melden. Für ein paar Personen, die das Paket einmal laden, halte ich das nicht für nötig. Das ist meine Einschätzung, keine Zusage von swisstopo.
- Sie wünschen sich im User-Agent einen Kontakt. Das Skript schickt bewusst nur `wegdaten/1.0`.
