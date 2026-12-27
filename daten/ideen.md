# Nicht bestätigte Ideen, Stand 27.12.2026

Niemand beschreibt diese Linien als Wintertour. In der App stehen sie unter «Wilde Ideen», mit Warndreieck und nie im Vorschlag.

## So gesucht
- `tools/ideen.py`: Aussichtspunkte auf Sommerwegen (`netz.geojson`), die ab 17 Haltestellen und Bergstationen an einem Bustag reichen, grob am Copernicus-Modell mit 30 m.
- Dazu Gratverbindungen zwischen offiziellen Gipfeln und Kuppen im Avers, auf dem Weg mit dem wenigsten Steilgelände (swissALTI3D, 10 m).
- `tools/pruefidee.py` misst fein: Hang, hohe Steilhänge darüber, Abbrüche (über 45 Grad im Umkreis von 40 m neben der Spur), Wildruhezonen und Jagdbanngebiete.
- Jede Linie wurde auf der Landeskarte mit den Zonen angesehen.
- Grenze: Wechten, Schneelage und kleine Felsstufen zeigt kein Höhenmodell.

## In der App
| Idee | Hin und zurück | Über 30 Grad, unter Steilhängen | Abbruch neben der Spur |
|---|---|---|---|
| Über den Grat zum Tguma (`grattguma`) | 6,1 km, 500 Hm | 0,5 %, 0 % | 2 % |
| Rappakopf und weiter am Grat (`rappagrat`) | 6,1 km, 730 Hm | 0,6 %, 0 % | 2 % |
| Houggrätli (`houggrat`) | 6,2 km, 770 Hm | 2,9 %, 7 % | 2 % |
| Fluagrind (`fluagrind`) | 4 km, 420 Hm | 7 %, 6 % | 7 % |

Alle vier: keine Wildruhezone und kein Jagdbanngebiet auf der Spur.

## Verworfen
| Idee | Grund |
|---|---|
| Grosshorn nach Chlin Hüreli | Auf 68 % der Strecke fällt es auf beiden Seiten über 30 Grad ab, Wechtengelände |
| Hüreli nach Grimsla | Auf 41 % beidseitig über 30 Grad, Felsen im Norden |
| Höjabüel nach Grosshorn | 38 % unter hohen Steilhängen, schmale Stücke |
| Grat zur Präzer Höhi (P. 2119) | Auf 8 % beidseitig steil, bis 62 Grad |
| Rappakopf bis Zwölfihorn | Ende im Jagdbanngebiet, darum Umkehr vor P. 2226 |
| Kanten über Lohn (1815 und 1906 m) | Wildruhezone Dagneda, kein erlaubter Weg belegt |
| Punkte über Tschappina und Glaspass | Wildruhezone Tschappina |
| Piz Vizan | Wildruhezone, 13 % über 30 Grad, Felsstufen bis 63 Grad |
| Stätzerhorn | 18 % Abbrüche, 19 % schmaler Grat |
| Kuppe über Pürt (2224 m), Bandflue, Pass südlich von Juf | 76, 38 und 57 % unter hohen Steilhängen |
| Bachalpa ab Pürt direkt | Quert den Averser Rhein ohne Brücke. Die Kuppe erreichst du offiziell über `hoejabuel` |
| Letzialpa und Rand über dem Capettawold | Schutzgebiet Capettawald laut SAC |
| Piz la Tschera, Kuppen über Innerferrera | 69 bis 80 % unter hohen Steilhängen |

## Offizielle Touren, die trotzdem fehlen
- **Parpeinahorn:** SAC-Skitour, aber der oberste Kilometer liegt im Jagdbanngebiet Beverin, und dort ist auf dieser Linie keine erlaubte Route eingetragen (Zonenkarte, 27.12.). Das hebt die Empfehlung in `offiziell.md` auf.
- **Zwölfihorn** ist drin: Die Spur liegt genau auf der erlaubten Route. Nicht am 1.1., der Bus kommt zu spät an.
- **Präzer Höhi, Fulhorn, Tambo, Mucia und die langen Touren** in `offiziell.md`, Teil 3: Bus zu spät, zu lang, zu steil oder Ausrüstung nötig.
- **Tschappina 372:** 3 h 25, gleicher Hang wie die Glaserrunde, die drin ist.
