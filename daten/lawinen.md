# Lawinenwissen: Quellen und Vergleich, Stand 28.12.2026

Die App fasst in eigenen Worten zusammen (`LWISSEN`, `LSTUFEN` in src/lawine.js). Das Bulletin selbst kommt nur vom SLF und steht unverändert als Zitat. Bilder sind keine übernommen, die Expositionsrose ist selbst gezeichnet.

## Gelesen

| Quelle | Genutzt für |
| :- | :- |
| [SLF, Interpretationshilfe](https://www.slf.ch/fileadmin/user_upload/SLF/Lawinenbulletin_Schneesituation/Wissen_zum_Lawinenbulletin/Interpretationshilfe/Interpretationshilfe_DE.pdf), S. 5 bis 30 | Fünf Probleme, Kernzone, was ausserhalb gilt |
| [SLF, Gefahrenstufen](https://www.slf.ch/de/lawinenbulletin-und-schneesituation/wissen-zum-lawinenbulletin/gefahrenstufen/) | Stufen, Anteil am Winter und an den Todesopfern |
| [SLF, Gefahrenstellen](https://www.slf.ch/de/lawinenbulletin-und-schneesituation/wissen-zum-lawinenbulletin/gefahrenstellen/) | Ab 30 Grad, Grenzbereich 200 m und ein Achtelkreis |
| [Merkblatt Achtung Lawinen, 2022](https://wsl.ch/fileadmin/user_upload/SLF/Lawinen/Lawinenkunde_und_Praevention/KAT/20221006_Lawinenfolder_d_web.pdf) | Erkennen im Gelände, kritische Neuschneemenge, Alarmzeichen, Dauer |
| [Merkblatt Lawinenunfall 2026, Englisch](https://www.slf.ch/fileadmin/user_upload/SLF/Lawinen/Lawinenkunde_und_Praevention/KAT/2026_KAT_Merkblatt_Lawinenunfall_EN.pdf) | Notfall |
| [EAWS, Avalanche problems](https://www.avalanches.org/standards/avalanche-problems/) | Gegenprobe der Definitionen |
| [DAV, Lawinenprobleme](https://www.alpenverein.de/artikel/schneearten-und-lawinenprobleme_9dd5da22-d444-410c-92bf-61af0c6557bc) | Gegenprobe, gleicher Wortlaut wie EAWS 2017 |
| [SAC, Schneeschuhtouren](https://www.sac-cas.ch/de/ausbildung-und-sicherheit/sicher-unterwegs/sicher-unterwegs-auf-schneeschuhtouren/) | Weiterlesen |
| [BFU, Abseits der Piste](https://www.bfu.ch/de/dossiers/wintersport-abseits-der-piste), [Suva](https://www.suva.ch/praevention/freizeit/verletzungen-beim-schneesport-vermeiden/lawinen-besser-einschaetzen) | Gegenprobe |

White Risk ist eine App-Seite ohne lesbaren Text für die Abfrage. Sie steht nur unter «Weiterlesen», ihr Inhalt ist hier nicht geprüft. Von bergundsteigen ist nur die Themenseite geöffnet, kein Artikel ausgewertet.

## Widersprüche

| Thema | Unterschied | In der App |
| :- | :- | :- |
| Stufe 3 | Suva: die Hälfte der Wintertage, 30 % der Todesopfer. SLF: 30 % des Winters, rund die Hälfte der Todesopfer | SLF |
| Zeit bei Verschüttung | Merkblatt 2020: gute Chancen in den ersten 15 Minuten. Ausgabe 2026: 10 Minuten | 10 Minuten, neuere Ausgabe |
| Dauer Triebschnee | Merkblatt: 1 bis 3 Tage. SLF und EAWS: einige Tage nach dem letzten Wind | Wenige Tage nach dem letzten Wind |

## Tour gegen Bulletin

- `daten/hang.json` aus `tools/hang.py`: je 200 m Weg die Hänge von 30 bis 50 Grad, bis 30 m neben der Spur oder von oben hereinreichend (Neigung zur Spur über 28 Grad, bis 400 m entfernt), nach Exposition und Höhe. Höhenmodell swissALTI3D, 10 m.
- «Berührt»: Exposition und Höhe eines solchen Hangs liegen im Bereich des SLF. «Am Rand»: bis 200 m oder ein Achtelkreis daneben. Sonst «ausserhalb», immer mit dem Satz, dass das nicht sicher heisst.
- Grenzen: Grosse Lawinen kommen weiter als 400 m. `rodel` hat keine Spur, dort sagt die App das. `tanatz` nutzt die Spur von `tanatzfrueh`.
- Die Warnregionen je Gebiet stehen in `RID`. Heinzenberg und Dreibündenstein liegen an der Grenze von zwei Regionen, die App zeigt beide.
- Der Vergleich ändert keine Planungsregel.
