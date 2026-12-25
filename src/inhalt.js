// Inhalte. Quellen und Stand: daten/FAKTEN.md
const TAGE = ['2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02'];
const ORT = { and:'Andeer', aus:'Ausserferrera', inn:'Innerferrera', cro:'Cröt', cre:'Cresta', pue:'Pürt', jup:'Juppa', juf:'Juf', spl:'Splügen' };
const PKT = { and:[46.6035,9.4262,985], inn:[46.5211,9.4429,1475], juf:[46.4535,9.5482,2020], tan:[46.5307,9.3150,2150] };
const TEL = { alp:'+41816671213', dettli:'+41816671166', bad:'+41816611878', post:'+41816611126', cap:'+41816508822', walser:'+41816671128', bergalga:'+41816671168', edel:'+41816611827', fravi:'+41816600101', bahn:'+41816509010', guide:'+41791023365', info:'+41816509030' };
// Splügen mit Umsteigen, eigene Abfragen vom 25.12.
const SPL = {
  wk:{ hin:[['08:22','09:06'],['10:18','11:06'],['11:18','12:13'],['12:52','14:13']], rueck:[['13:43','14:15'],['16:53','17:33'],['18:53','19:33']] },
  so:{ hin:[['08:22','09:06'],['10:18','11:06'],['11:18','12:13'],['13:18','14:13']], rueck:[['13:43','14:15'],['16:53','17:33'],['18:53','19:33']] }
};
const WEGE = [
 { id:'bergalga', name:'Ins stille Bergalga', nr:'371', art:'offen', haupt:1, wx:'juf', ort:'jup', gpx:'berg', zeit:'1 h 35', km:5, hm:100, sonne:'jup',
   kurz:'Fast ebenes Hochtal auf 2000 m. Nach der Skihütte hört der Lärm auf.',
   text:'Vom Ponylift in Juppa geht es an der Loipe entlang, vorbei an der Skihütte Cawetta und hinein ins Bergalgatal. Bei den Alphütten von Nüwa Stofel drehst du um und gehst denselben Weg zurück. Mit Glück siehst du Gämsen, Steinböcke oder einen Bartgeier.',
   wissen:['Präparierter, signalisierter Winterwanderweg. Neben der Spur kein Schritt: dort beginnt Lawinengelände, und das Wild braucht Ruhe.','Ganz ohne Bäume. Bei Wind ist es viel kälter als die Temperatur sagt.'], ruhe:'stille',
   link:['Weg 371 bei SchweizMobil','https://www.schweizmobil.ch/de/winterwandern/wege/route-00371.html'] },
 { id:'juf', name:'Zu Fuss nach Juf', nr:'375', art:'offen', haupt:1, wx:'juf', ort:'juf', gpx:'puertjuf', zeit:'1 h 50', km:5, hm:260, sonne:'juf',
   kurz:'Dem Averser Rhein entlang ins höchste ganzjährig bewohnte Dorf Europas.',
   text:'Start in Pürt. Du gehst an dunklen Walserhäusern vorbei über Am Bach und Juppa nach Juf auf 2126 m. Zurück fährt das Postauto. Kürzer wird es, wenn du erst in Juppa aussteigst: dann sind es 2,7 km und 45 Minuten.',
   wissen:['Signalisierter Winterwanderweg. MySwitzerland nennt 10 km, das ist Hin- und Rückweg.','Das Gasthaus Alpenrose in Juf ist bis 31.12. zu. Einkehren kannst du in Juppa.'], ruhe:'gehen',
   link:['Weg 375 bei SchweizMobil','https://www.schweizmobil.ch/de/winterwandern/wege/route-00375.html'] },
 { id:'tanatz', achtung:'Ruf vorher an, ob die Gondel fährt.', name:'Gondel zur Tanatzhöhi', art:'offen', haupt:1, wx:'tan', ort:'spl', zeit:'2 bis 4 h', sonne:null,
   kurz:'Mit der Gondel auf über 2000 m, oben spazieren und in der Sonne sitzen. Ganz ohne Ski.',
   text:'Die Bergbahnen Splügen fahren dich hinauf. Oben gibt es gepfadete Winterwanderwege, eine Terrasse und heisse Schoggi. Danach lohnt sich das Dorf Splügen mit seinen Säumerhäusern und dem Museum Rheinwald, das ohne Personal täglich offen ist.',
   wissen:['Retourfahrt und Museum sind im Via Mia Pass je einmal inklusive.','Ruf vorher an, ob Bahn und Wege offen sind. Bei starkem Wind steht die Gondel.'], ruhe:'weite', tel:['Bergbahnen Splügen','bahn'] },
 { id:'wald', achtung:'Sommerweg: Frag beim Frühstück, ob er gespurt ist.', name:'Schneespaziergang ab Haustür', art:'wald', haupt:1, wx:'inn', ort:'inn', gpx:'wald', zeit:'45 min', km:2, hm:126, sonne:'inn',
   kurz:'Durch den Wald zur 70 m langen Hängebrücke über den Ragn da Ferrera.',
   text:'Der Rundweg beginnt am südlichen Dorfausgang beim alten Zollamt. Er führt über Wiesen und durch moosigen Wald zur Hängebrücke und auf der alten Averserstrasse zurück.',
   wissen:['Das ist ein Sommerweg. Ob er gespurt ist, weiss die Alpenrose. Frag beim Frühstück.','Bei Eis, viel Neuschnee oder Lawinenstufe 4 bleibst du im Dorf und auf geräumten Wegen.','Schuh-Spikes helfen. Es gibt sie bei Dettli-Sport.'], ruhe:'wasser' },
 { id:'bad', name:'34 Grad, Schnee auf dem Kopf', art:'drin', haupt:1, wx:'and', ort:'and', zeit:'2 bis 3 h', sonne:'and',
   kurz:'Mineralbad Andeer: draussen im warmen Quellwasser liegen, während es schneit.',
   text:'Das Wasser kommt aus der eigenen Quelle. Innen- und Aussenbecken, Sprudelliegen, auf Wunsch Sauna und Dampfbad. Bis 11 Uhr ist das Bad nur für Erwachsene offen und am ruhigsten.',
   wissen:['Zwei Stunden sind im Via Mia Pass einmal inklusive. Sonst CHF 23, mit Sauna CHF 32 für drei Stunden.','Täglich 8 bis 21 Uhr, am 31.12. nur bis 18 Uhr. Sauna unter der Woche ab 11 Uhr, montags ab 18 Uhr nur für Frauen.','Badetuch und Badehose kannst du für CHF 6 mieten.'], ruhe:'schweben', tel:['Mineralbad','bad'] },
 { id:'schlitten', achtung:'Ruf vorher bei Dettli-Sport an: Bahn offen, Schlitten reserviert?', name:'Schlitteln in Cröt', art:'schnee', haupt:1, wx:'juf', ort:'cro', gpx:'croet', zeit:'1 bis 2 h', km:1, hm:133, sonne:'cro',
   kurz:'Hochlaufen, runtersausen, nochmal. Kurze, steile Bahn der Hornschlittler.',
   text:'Von Cröt gehst du zum Start bei «uf da Cheirli» und fährst einen Kilometer ins Dorf zurück. Bei frischem Schnee ist es gemütlich, bei Eis schnell.',
   wissen:['Die Bahn wird für die Wochenenden präpariert. Frag bei Dettli-Sport, ob sie gerade geht.','Schlitten gibt es bei Dettli-Sport oben in Juppa, nur mit Reservation. Täglich 9 bis 11.30 und 13 bis 17 Uhr. Klär dabei gleich die Rückgabe, denn die Bahn liegt weiter unten in Cröt.','Mit Helm und festen Schuhen zum Bremsen.'], ruhe:'gehen', tel:['Dettli-Sport','dettli'] },
 { id:'puertjuppa', name:'Kurz durchs Hochtal', art:'offen', wx:'juf', ort:'jup', gpx:'puertjup', zeit:'45 min', km:2.5, hm:84, sonne:'jup',
   kurz:'Von Pürt nach Juppa zwischen Strasse und Bach. Leicht und kurz.', text:'Der einfachste Winterwanderweg im Avers. Gut als Einstieg, bei müden Beinen oder wenn die Sonne nur kurz da ist. In Juppa kannst du einkehren.',
   wissen:['Signalisiert, leicht. Der Weg lässt sich bis Juf oder ins Bergalga verlängern.'], ruhe:'gehen' },
 { id:'schneeschuh', name:'Schneeschuhtour mit Guide', art:'offen', wx:'juf', ort:'jup', zeit:'halber Tag', sonne:'jup',
   kurz:'Schneeschuhe kann man ohne Kurs. Das Gelände lesen nicht.', text:'Die Bergsportschule Grischa sitzt in Am Bach im Avers und führt Schneeschuhtouren. Das ist der sichere Weg in den unberührten Schnee.',
   wissen:['Allein nur auf markierten Trails. Im Avers gibt es keinen, der nächste ist der Panell-Trail bei Splügen (rund 9 km).','Früh anfragen, zwischen den Jahren ist viel los.'], ruhe:'stille', tel:['Bergsportschule Grischa','guide'] },
 { id:'ausser', name:'Runde in Ausserferrera', art:'wald', wx:'inn', ort:'aus', gpx:'rund', zeit:'40 min', km:2, hm:43, sonne:null,
   kurz:'Über Brücken durch den Wald, mit Tafeln zu Bergbau und Gletscher.', text:'Eine kleine Runde ab dem Gasthaus Edelweiss, zehn Busminuten talabwärts. Im Wald liegen die grossen Blöcke des Magic Wood, wo im Sommer die Boulderer hängen.',
   wissen:['Sommerweg, Zustand im Winter unbekannt.','Das Gasthaus Edelweiss mischt Bündner und thailändische Küche. Gelistet ist es ab Januar, Freitag bis Montag.'], ruhe:'wasser' },
 { id:'zillis', name:'Die Bilderdecke von Zillis', wo:'Zillis, hinter Andeer', art:'drin', wx:'and', ort:'and', zeit:'1 h', sonne:null,
   kurz:'153 bemalte Holztafeln aus dem 12. Jahrhundert. Leise, kühl, einmalig.', text:'In der Kirche St. Martin ist die romanische Holzdecke noch da, laut Graubünden Ferien als einziges Werk dieser Art weltweit. Am Rand Fabelwesen und Meer, innen das Leben Christi. Nimm dir einen Spiegel oder leg dich in Gedanken auf den Boden.',
   wissen:['Die Kirche ist täglich 10 bis 17.30 Uhr offen, ausser bei Gottesdiensten. Die Ausstellung nebenan ist im Winter zu.','Passt gut zum Bad in Andeer oder auf die Heimreise.'], ruhe:'schauen' },
 { id:'kino', name:'Kino Rätia in Thusis', wo:'Thusis', art:'drin', wx:'and', ort:'and', zeit:'Abend', sonne:null,
   kurz:'Dorfkino, das ein Verein am Leben hält. Für einen Tag, an dem nichts geht.', text:'162 Plätze, Studiofilme und aktuelle Filme. Eine Vorstellung ist im Via Mia Pass inklusive.',
   wissen:['Mit dem Postauto heimwärts zählt der letzte Kurs ab Thusis um 18:35. Danach fährt nur der Rufbus, den du vorher anmelden musst.'], ruhe:'schauen' }
];
const ESSEN = [
 { id:'alp', name:'Gasthaus Alpenrose', ort:'Innerferrera, im Haus', tel:'alp', auf:{0:[9,17],3:[9,18],4:[9,18],5:[9,21],6:[9,21]}, extra:{'2026-12-31':'Silvestermenü ab 19 Uhr, nur mit Reservation'},
   iss:'Steinbock-Cannelloni (26.50), Hirschburger mit Hirsch aus Innerferrera (30), Rindsragout mit Steinpilzen (35.50). Vegetarisch: Randenrisotto (25.50).', gut:'Fleisch und Käse kommen aus dem Tal, das Brot ruht 48 Stunden.', satz:'Warme Küche 11.30 bis 19.30 Uhr, abends mit Reservation.', url:'https://alpenroseferrera.ch' },
 { id:'avers', name:'Hotel Avers', ort:'Juppa, Avers', auf:'tag', iss:'Durchgehend warme Küche, Sonnenterrasse.', gut:'Beste Adresse nach dem Bergalga oder Juf, auch am Montag und Dienstag.', url:'https://www.hotel-avers.com' },
 { id:'berg', name:'Hotel Bergalga', ort:'Juppa, Avers', tel:'bergalga', auf:'tag', zeit:'14 bis 17 Uhr Kuchen, 18 bis 20 Uhr Abendessen', iss:'Hausgemachter Kuchen und Sirup, abends Bündner Küche aus Bio-Zutaten.', gut:'Fürs Abendessen bis 14 Uhr anrufen. Der letzte Bus ab Juppa fährt aber um kurz nach 18 Uhr.', url:'https://bergalga.ch/restaurant' },
 { id:'cap', name:'Hotel Capetta', ort:'Cresta, Avers', tel:'cap', auf:'tag', iss:'Gutbürgerliche Küche in der Arvenstube, abends mit Salatbuffet.', gut:'Vom 26.12. bis 3.1. ganztags offen.', url:'https://www.hotel-capetta.com' },
 { id:'walser', name:'Walserstuba', ort:'Cröt, Avers', tel:'walser', auf:{0:[11.5,17],1:'?',2:'?',3:[9,21],4:[9,21],5:[9,21],6:[9,21]}, zeit:'warm 11.30 bis 14 und 18 bis 21 Uhr', iss:'Regionale Küche mit Latino-Einschlag, eigene Weinbodega.', gut:'Zu Montag und Dienstag widersprechen sich die Angaben. Ruf an.', url:'https://walserstuba-avers.ch' },
 { id:'post', name:'Beiz der Post Andeer', ort:'Andeer', tel:'post', auf:'tag', zeit:'warme Küche 11 bis 21 Uhr', iss:'Regionale und weltliche Gerichte, die täglich wechseln.', gut:'Über die Festtage ohne Ruhetag. Ideal nach dem Bad.', url:'https://hotelpostandeer.ch' },
 { id:'fravi', name:'Hotel Fravi', ort:'Andeer', tel:'fravi', auf:'?', iss:'Marktküche im Jugendstil-Speisesaal, grosser Weinkeller.', gut:'Für einen schönen Abend. Zeiten vorher erfragen.', url:'https://fravi-hotel.ch/gastronomie' }
];
const ABEND = {
 '2026-12-27':['Heute schliesst die Alpenrose um 17 Uhr','Iss bis dahin warm im Haus, die Küche läuft ab 11.30 Uhr. Kommst du später an, ruf vorher an und frag nach einem Abendessen.'],
 '2026-12-28':['Ruhetag in der Alpenrose','Iss unterwegs früh warm und nimm Brot und Bergkäse mit aufs Zimmer. Frag am Vortag, ob es für Hausgäste etwas gibt.'],
 '2026-12-29':['Ruhetag in der Alpenrose','Iss unterwegs früh warm. Für den Abend reichen Brot, Käse und Geiss-Salsiz.'],
 '2026-12-30':['Alpenrose bis 18 Uhr','Setz dich um 16.30 Uhr an den Tisch, dann bleibt Zeit für Cannelloni und Dessert.'],
 '2026-12-31':['Silvestermenü ab 19 Uhr','Fondue Chinoise mit Hirsch aus Innerferrera und Steinbock aus Juf, CHF 73. Nur mit Reservation.'],
 '2027-01-01':['Alpenrose bis 21 Uhr','Warme Küche bis 19.30 Uhr. Reservier ab 18 Uhr einen Tisch.'],
 '2027-01-02':['Brot für daheim','Nimm vor der Abreise ein Brot aus der Mini-Bäckerei mit.']
};
const UEBUNG = {
 ankommen:['Ankommen',5,'Stell die Tasche ab und geh noch einmal hinaus. Bleib stehen, bis du drei Geräusche unterscheiden kannst. Mehr ist heute nicht zu tun.','Vor dem Haus'],
 stille:['Schnee hören',10,'Geh, bis du keine Strasse mehr hörst. Bleib stehen und schliess die Augen. Schnee schluckt fast jeden Ton. Hör auf das Leiseste, das noch da ist.','Im Bergalga, hinter der Skihütte'],
 gehen:['Hundert Schritte',10,'Zähl hundert Schritte, einen pro Atemzug. Spür Ferse, Sohle, Zehen. Hör das Knirschen: je kälter, desto höher der Ton. Wenn du dich verzählst, fang bei eins an.','Auf jedem gespurten Weg'],
 wasser:['Der Bach unter dem Eis',5,'Stell dich ans Ufer oder auf die Brücke. Such mit den Ohren die Stelle, an der das Wasser am lautesten ist. Bleib dort, bis es sich leiser anfühlt.','An der Hängebrücke'],
 weite:['Der weiteste Punkt',5,'Such den fernsten Gipfel. Lass den Blick dort, ohne ihn zu benennen. Dann werd weit: nimm alles wahr, was links und rechts davon liegt.','Auf der Tanatzhöhi'],
 schweben:['Ohren unter Wasser',10,'Leg dich im Aussenbecken auf den Rücken, bis die Ohren unter Wasser sind. Hör deinen Atem von innen. Schau, wohin der Dampf zieht.','Im Mineralbad'],
 schauen:['Ein Bild, fünf Minuten',5,'Such dir ein einziges Bild aus. Schau es fünf Minuten an. Nach zwei Minuten wird es langweilig, nach vier siehst du etwas Neues.','In der Kirche von Zillis'],
 sterne:['Dunkelheit',10,'Geh um neun hinaus, weg von den Lampen. Gib den Augen zehn Minuten ohne Handy. Such Orion im Südosten, an den drei Sternen seines Gürtels. Oben links daneben leuchtet Beteigeuze rötlich.','Am Dorfrand'],
 jahr:['Das Jahr ablegen',10,'Schreib drei Dinge auf, die du hierlässt, und eins, das mitkommt. Das Blatt mit den dreien zerreisst du.','Vor dem Silvestermenü'],
 leer:['Nichts',10,'Setz dich ans Fenster. Zehn Minuten ohne Aufgabe. Wenn du aufstehen willst, bleib noch eine Minute.','In deinem Zimmer']
};
const ABENDUEBUNG = { '2026-12-27':'ankommen','2026-12-28':'sterne','2026-12-29':'leer','2026-12-30':'sterne','2026-12-31':'jahr','2027-01-01':'leer','2027-01-02':'wasser' };
const FRAGE = { '2026-12-27':'Was hast du heute hinter dir gelassen?','2026-12-28':'Welches Geräusch ist dir geblieben?','2026-12-29':'Was war heute langsamer als sonst?','2026-12-30':'Wo hast du am längsten hingeschaut?','2026-12-31':'Was bleibt in diesem Jahr, was kommt mit?','2027-01-01':'Womit soll das Jahr weitergehen?','2027-01-02':'Was nimmst du aus dem Tal mit nach Hause?' };
const VORHER = [
 ['alp','Alpenrose anrufen','Frag, ob du am 27., 28. und 29.12. abends im Haus essen kannst, und reservier das Silvestermenü.','alp'],
 ['pass','Via Mia Pass installieren','Der Zugang kommt per Mail vor der Anreise. Nicht da? Frag die Alpenrose danach.',null,['App öffnen','https://app.viamiapass.com']],
 ['guide','Schneeschuhtour anfragen','Nur wenn du Lust auf unberührten Schnee hast.','guide'],
 ['schuhe','Wasserfeste Schuhe und Spikes','Spikes zum Überziehen reichen. Dettli-Sport in Avers verkauft sie auch.',null],
 ['pack','Einpacken','Thermosflasche, Mütze, Handschuhe, Sonnenbrille, Sonnencreme, Stirnlampe, Badesachen.',null],
 ['homescreen','App auf den Startbildschirm legen','Im Browser: Teilen, dann «Zum Home-Bildschirm». Öffne sie danach dort einmal mit Netz, dann geht vieles auch ohne.',null]
];
const ZU = ['Viamala-Schlucht: bis Ende März','Rofflaschlucht mit Gasthaus: bis Ende März','Bergbau-Museum Innerferrera: bis Ende März','Ausstellung in Zillis: bis Ende März (die Kirche ist offen)','Gasthaus Alpenrose in Juf: bis 31. Dezember'];
const CAMS = [['Juf, Dorf','https://webcam.jufferien.ch/current_links.jpg'],['Juf, zweite Kamera','https://webcam.jufferien.ch/current_rechts.jpg'],['Juppa, Blick ins Bergalga','https://www.avers.ch/webcam/skilift-avers-links.jpg'],['Juppa, zweite Kamera','https://www.avers.ch/webcam/skilift-avers-rechts.jpg']];

// Tagesablauf: bus = [von, nach, frühestens ab], sonst [Uhrzeit oder "+Minuten nach Ankunft", Text]
const PLAN = {
 bergalga:[{bus:['inn','jup','09:50']},['+5','Losgehen ins Bergalga'],['12:30','Warm essen im Hotel Avers in Juppa'],['14:00','Kuchen im Hotel Bergalga'],{bus:['jup','inn','14:45']}],
 juf:[{bus:['inn','pue','09:50']},['+5','Von Pürt langsam bergauf, am Averser Rhein entlang'],['11:30','Warm essen in Juppa, die Hälfte ist geschafft'],['12:40','Weiter nach Juf, 45 Minuten'],{bus:['juf','inn','13:45']}],
 tanatz:[{spl:['hin','10:00']},['+15','Mit der Gondel hinauf und oben spazieren'],['13:00','Mittag auf der Terrasse'],['15:00','Durchs alte Splügen, dann ins Museum Rheinwald'],{spl:['rueck','16:30']}],
 wald:[['09:40','Losgehen. Bei klarem Himmel kommt jetzt die Sonne über den Grat'],['11:30','Suppe und Brot, oder Brot und Bergkäse im Zimmer'],['14:00','Lesen, schlafen, aus dem Fenster schauen'],['16:15','Noch einmal hinaus in die blaue Stunde']],
 waldRuhetag:[['09:40','Losgehen. Bei klarem Himmel kommt jetzt die Sonne über den Grat'],['11:30','Brot und Bergkäse im Zimmer, lesen, schlafen'],{bus:['inn','and','14:00']},['+5','Durchs Dorf schlendern, dann früh warm essen in der Beiz der Post Andeer'],{bus:['and','inn','17:00']}],
 bad:[['09:40','Eine Runde durchs Dorf, bei klarem Himmel in der Sonne'],{bus:['inn','and','12:30']},['+10','Ins Wasser, zuerst nach draussen'],['15:45','Früh warm essen in der Beiz der Post Andeer'],{bus:['and','inn','17:00']}],
 schlitten:[{bus:['inn','jup','09:50']},['+5','Reservierten Schlitten bei Dettli-Sport holen'],['11:15','Warm essen im Hotel Avers in Juppa'],{bus:['jup','cro','12:15']},['+10','Hoch und runter, solange die Sonne da ist'],{bus:['cro','jup','14:15']},['+5','Schlitten zurückgeben, Kuchen im Bergalga'],{bus:['jup','inn','15:30']}],
 anreise:[['14:30','Zimmer beziehen, Fenster auf'],['15:30','Warm essen im Haus, die Alpenrose schliesst um 17 Uhr'],['16:40','Zehn Minuten in die Dämmerung gehen']],
 abreise:[['08:30','Langes Frühstück'],['09:40','Letzte Runde durchs Dorf'],['11:00','Brot aus der Mini-Bäckerei holen'],['11:15','Auf dem Heimweg lohnt sich die Bilderdecke in Zillis oder das Bad in Andeer']]
};
