# Umkehrzeit mit dem Auto, Stand 29.12.2026

Umkehrzeit = Grenze minus Rückweg, auf 5 Minuten abgerundet. Code: `planAuto()` und `spaetestens()` in `src/plan.js`. Test: `tests/test_umkehr.py`.

- Tageslicht: zurück um 15:45, das sind 30 Minuten Reserve vor 16:15 (eigene Annahme).
- Letzte Bahn: Ankunft an der Bergstation 20 bis 30 Minuten vor der letzten Fahrt, ohne zweite Reserve. Zeiten in `daten/bahnen.md`. Bei Feldis, Sarn und Darlux ist die letzte Talfahrt dort nicht bestätigt.
- Fester Termin: zurück in Innerferrera 30 Minuten vorher. Bekannt ist nur das Silvestermenü am 31.12. um 19 Uhr, es begrenzt keine Tour. Andere trägt man im Tourblatt ein (Speicher `br.termin`).
- Die geplante Rückfahrt begrenzt nicht.
- Wird der Tag knapp, schrumpft die Reserve, bis zehn Minuten nach der geplanten Ankunft bleiben. Ob die Tour reicht, prüft die App ohne Reserve.
- Mit dem Postauto gelten weiter die Zeiten im Plan. Bei `roggi`, `suossa` und `tenna` liegt die Umkehrzeit mit dem Auto darum früher als mit dem Bus: Deren Busplan lässt eine Rückkehr bis 16:30 zu, die Regel hier nur bis 15:45.
- Touren ab Haus ohne Fahrt (`niemet`) behalten ihre Zeit, das Auto ändert dort nichts.

Touren mit einer Dauer an jedem Schritt rechnen den Rückweg aus diesen Dauern (`PLAN`). Für die anderen gilt `UMKEHR` in `src/inhalt.js`:

| Tour | Rückweg | Bergstation bis | Herkunft |
|---|---|---|---|
| `grosshorn` | 120 min | – | Vorgabe aus dem Auftrag vom 29.12. Eigene Regel: 105, im Blatt steht «knapp zwei Stunden» |
| `chlin` | 125 min | – | Eigene Rechnung: gleicher Weg wie das Grosshorn, 20 m höher, darum 5 mehr |
| `houggrat` | 100 min | – | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `grimsla` | 105 min | – | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `huereli` | 110 min | – | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `hoejabuel` | 80 min | – | Eigene Rechnung: 585 Hm und 2,2 km sind 70, aufgerundet |
| `boedagrat` | 145 min | – | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `wengahorn` | 105 min | – | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `faller` | 130 min | – | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `flue` | 130 min | – | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `suretta` | 120 min | – | Früher Plan: «knapp 2 Stunden» |
| `panell` | 120 min | – | Halbe amtliche Zeit (3 h 50), aufgerundet |
| `fluagrind` | 60 min | – | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `sanb` | 140 min | – | Amtliche 300 Minuten minus 160 bis zur Passhöhe im Plan |
| `suossa` | 110 min | – | daten/schneeschuh.md: 14.25 für den Bus 16.31, minus 20 Minuten, aufgerundet. Mit Rückgabe der Schneeschuhe |
| `furestin` | 60 min | – | daten/schneeschuh.md: 14.37 für den Bus 15.56, minus 20 |
| `libi` | 125 min | – | Plan: 13:10 bis 15:15 in Mathon, mit Halt beim Tipi |
| `rappa` | 120 min | – | Plan: «1½ bis 2 Stunden», gilt nach Lohn und zurück nach Mathon. 45 Minuten für den Bus zum Auto |
| `rappagrat` | 100 min | – | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `dreib` | 125 min | 15:40 | Halbe amtliche Zeit (4 h 10) |
| `fulhorn` | 105 min | 15:40 | Dauer im Plan für das Auto (105) |
| `guggernuell` | 135 min | 15:40 | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `tguma` | 70 min | 15:30 | Eigene Rechnung: 465 Hm und 2,4 km sind 58, aufgerundet auf 70 |
| `grattguma` | 105 min | 15:30 | Eigene Rechnung: 35 weiter zum Gipfel und 70 hinunter. Umkehrpunkt ist der Grat bei P. 2019 |
| `darlux` | 70 min | 15:45 | Amtliche Zeit 2 h 35 minus 1½ h Aufstieg, aufgerundet |
| `sporz` | 70 min | – | daten/schneeschuh.md: 14.09 für 15.38, minus 20 |
| `spundis` | 50 min | – | daten/schneeschuh.md: 14.24 für 15.31, minus 20. Letzte Bahn 17:00, begrenzt nicht |
| `meltger` | 85 min | – | daten/schneeschuh.md: 14.14 für 15.56, minus 20 |
| `roggi` | 85 min | – | daten/schneeschuh.md: 15.08 bis 16.30 an der Haltestelle |
| `tenna` | 80 min | – | daten/schneeschuh.md: 14.32 für 16.09, minus 20 |
| `dumagns` | 75 min | – | daten/schneeschuh.md: 14.04 für 15.35, minus 20 |
| `glaser` | 75 min | – | Plan: 13:25 bis 14:40 am Glaspass |
| `bles` | 180 min | – | Halbe Zeit (6 h). Umkehrzeit ist der Schritt selbst |
| `kirchlein` | 90 min | – | Abstand im Plan zwischen Ziel und Rückkehr, eigene Rechnung |
| `avers` | 60 min | – | Halbe amtliche Zeit Juf - Jufer Alp - Juf (2 h). Grenze ist der Bus um 15:50 ab Juf zum Auto in Pürt, minus 10 |
