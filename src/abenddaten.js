// Angaben zu Veranstaltungen und Ideen, wenn es dunkel ist.

// Mond: gerechnet für Innerferrera bei freiem Horizont. Hinter den Bergen geht er später auf.
export const DUNKELAB = {
  '2026-12-27': ['18:30', '21:10'],
  '2026-12-28': ['18:30', '22:30'],
  '2026-12-29': ['18:30', '23:45'],
  '2026-12-30': ['18:30', '1 Uhr'],
  '2026-12-31': ['18:30', '2 Uhr'],
  '2027-01-01': ['18:30', '3 Uhr'],
};
const VA = 'https://viamala.ch/event/';
// Was an diesem Abend wirklich stattfindet. bus/auto = Hinweis zur Fahrt
export const ABENDS = {
  '2026-12-27': [
    {
      n: 'Altjahrmarkt in Splügen',
      b: 978,
      a: 1170,
      z: '16 bis 20.30 Uhr',
      t: 'Der Markt zwischen den Jahren im alten Oberdorf. Um 17, 18 und 19 Uhr läuft im Museum der Film «Der Kampf ums Bündner Wasser», dazu Beiz im Stall 13 und Barbetrieb ab 20 Uhr.',
      bus: 'Bus 16:18 ab Innerferrera, an 17:06. Zurück 18:53 ab Splügen Dorf, an 19:33. Willst du länger bleiben: 21:09 ab Splügen Dorf, an 21:55. Das letzte Stück ab Andeer fährt der Rufbus. Melde ihn bis 20 Uhr an.',
      ruf: 1,
      u: VA + 'splugner-altjahrmarkt-f3c88cef-02f7-44e1-8365-00f7bbe1d0d0.html',
    },
  ],
  '2026-12-28': [
    {
      n: 'Festungsmuseum Crestawald',
      b: 690,
      a: 690,
      k: 'Bis 11.30 Uhr anmelden, Führung um 17 Uhr',
      z: '17 Uhr',
      t: 'Führung durch die geheime Artilleriefestung bei Sufers, rund anderthalb Stunden, CHF 10 in bar. Anmelden bis 11.30 Uhr am selben Tag, findet ab fünf Personen statt.',
      bus: 'Ohne Auto schwierig: Frag beim Anmelden nach dem Heimweg. Der Rufbus ab Andeer fährt erst um 21:47.',
      tel: 'info',
      u: VA + 'fuhrung-im-festungsmuseum-crestawald-f30ffbee-9a4e-4afb-ace4-1b33abde2d6a.html',
    },
  ],
  '2026-12-30': [
    {
      n: 'Kino in der Speluca, Splügen',
      b: 858,
      a: 950,
      k: 'Beginn vermutlich 16 Uhr, ruf vorher an',
      z: 'laut Kalender 16 Uhr',
      t: 'Der Film «Heidi» im Brauhaus. CHF 16, ohne Reservation. Ruf wegen der Anfangszeit vorher an.',
      bus: 'Bus 14:18 ab Innerferrera, an 15:06. Zurück 18:53 ab Splügen Dorf, an 19:33.',
      tel: 'speluca',
      u: VA + 'kinoabend-in-der-speluca-3da3338b-64a6-4020-826a-047f23acc005.html',
    },
  ],
  '2026-12-31': [
    {
      n: 'Zwei Celli in der Kirche Andeer',
      b: 978,
      a: 1010,
      z: '17 bis 18 Uhr',
      t: 'Konzert zum Jahresausklang mit dem Ensemble Le Phénix. Eintritt frei, Kollekte.',
      bus: 'Bus 16:18 ab Innerferrera, an 16:35. Der nächste zurück fährt erst 19:15, an 19:33. Zum Silvestermenü um 19 Uhr kommst du also eine gute halbe Stunde zu spät.',
      auto: 'Mit dem Auto bist du um 19 Uhr zum Silvestermenü zurück.',
      u: VA + 'konzert-zum-jahresausklang-0cdaae84-8707-4eee-b60b-460f1314d8da.html',
    },
  ],
};
// w: klar = nur bei offenem Himmel, d = drinnen
export const DUNKEL = [
  {
    id: 'fernglas',
    w: 'klar',
    n: 'Sterne mit dem Fernglas',
    z: '30 Minuten',
    t: 'Leg dich mit der dicken Jacke auf eine Bank. Von 18.30 bis 20 Uhr steht Saturn im Süden, ein ruhiger, gelblicher Punkt. Hoch oben findest du die Plejaden, im Fernglas werden aus sieben Sternen Dutzende. Gegen 22 Uhr steht Orion über den Bergen im Südosten: Unter dem Gürtel liegt ein heller Nebelfleck, dort entstehen Sterne.',
  },
  {
    id: 'sternfoto',
    w: 'klar',
    n: 'Sterne fotografieren',
    z: '1 Stunde',
    t: 'Stell die Kamera auf ein Stativ oder einen Rucksack. Weitwinkel, offene Blende, ISO 3200, 15 Sekunden, von Hand auf einen hellen Stern scharf stellen. Für Sternspuren: 60 Bilder zu 30 Sekunden hintereinander, daheim übereinander legen. Ein Grat unten im Bild gibt Halt.',
  },
  {
    id: 'lichtmalen',
    n: 'Mit der Stirnlampe malen',
    z: '30 Minuten',
    t: 'Kamera aufs Stativ, 20 Sekunden belichten, Blende 8. Geh ins Bild und zeichne mit der Lampe Kreise, einen Umriss oder ein Wort. Rotes Licht am Schnee wirkt am stärksten.',
  },
  {
    id: 'laterne',
    n: 'Schneelaterne bauen',
    z: '20 Minuten',
    t: 'Stapel Schneebälle zu einem hohlen Kegel und stell ein Teelicht hinein. Dann Kamera daneben, tief am Boden, eine Sekunde belichten.',
  },
  {
    id: 'schneefall',
    w: 'schnee',
    n: 'Schneefall im Lampenlicht',
    z: '15 Minuten',
    t: 'Stell dich so, dass eine Strassenlampe hinter den Flocken steht. Mit 1/30 Sekunde werden sie zu Strichen, mit 1/500 bleiben sie stehen. Ein kurzer Spaziergang danach ist der leiseste des Tages.',
  },
  {
    id: 'bad',
    d: 1,
    n: 'Abends ins Mineralbad',
    z: 'bis 21 Uhr in Andeer',
    t: 'Das Mineralbad Andeer hat täglich bis 21 Uhr offen, an Silvester bis 18 Uhr. Im Aussenbecken liegst du im Dampf unter dem Nachthimmel. Mit dem Bus zurück: 19:15 ab Andeer, oder 21:47 mit dem Rufbus. Den meldest du eine Stunde vorher an: 0848 000 848.',
    nicht: ['2026-12-27'],
    tel: 'bad',
  },
  {
    id: 'drei',
    d: 1,
    n: 'Drei Bilder behalten',
    z: '20 Minuten',
    t: 'Geh die Fotos des Tages durch und behalt nur drei. Schreib zu jedem einen Satz ins Tagebuch. Nach sieben Tagen sind es 21 Bilder, das ist ein kleines Buch.',
    buch: 1,
  },
  {
    id: 'skizze',
    d: 1,
    n: 'Ein Bild abzeichnen',
    z: '30 Minuten',
    t: 'Nimm ein Foto des Tages und zeichne nur die Linie des Grats, ohne abzusetzen. Dann die Schatten. Es muss nicht gut werden, du merkst dir den Berg.',
  },
  {
    id: 'spuren',
    d: 1,
    n: 'Spuren bestimmen',
    z: '15 Minuten',
    t: 'Hase: zwei grosse Abdrücke vorn, zwei kleine hintereinander dahinter. Fuchs: ein Abdruck hinter dem anderen, wie an einer Schnur. Reh und Gämse: zwei Schalen. Eichhörnchen: Vierergruppen von Baum zu Baum. Vergleich sie mit deinen Fotos.',
  },
  {
    id: 'klang',
    n: 'Töne sammeln',
    z: '15 Minuten',
    t: 'Nimm mit dem Handy jeden Abend eine Minute auf: den Bach unter dem Eis, Schritte bei Frost, das Haus, die Kirchenglocke. Am Ende hast du die Reise zum Hören.',
  },
  {
    id: 'post',
    d: 1,
    n: 'Eine Karte schreiben',
    z: '20 Minuten',
    t: 'An jemanden, der nicht damit rechnet. Nur eine Sache vom Tag, die nicht auf den Fotos ist.',
  },
  {
    id: 'spiel',
    d: 1,
    n: 'Am Stammtisch Jass lernen',
    z: '1 Stunde',
    t: 'Frag in der Gaststube, ob dir jemand das Schweizer Kartenspiel zeigt. Kennst du es schon, frag nach einem vierten Platz am Tisch.',
  },
  {
    id: 'fragen',
    d: 1,
    n: 'Nach dem Tal fragen',
    z: 'eine Suppe lang',
    t: 'Frag die Wirtsleute, wo im Winter das Wild steht, wer hier noch Rätoromanisch spricht und wie hoch der Schnee früher lag. Die besten Orte stehen in keiner App.',
  },
  {
    id: 'morgen',
    d: 1,
    n: 'Den nächsten Tag abfliegen',
    z: '10 Minuten',
    t: 'Öffne die 3D-Karte, lass dich die Tour entlang fliegen und schieb die Sonne durch den Tag. So weisst du, wann du wo mit der Kamera stehen willst.',
    berg: 1,
  },
];
