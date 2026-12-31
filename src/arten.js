// Angaben zu Tieren, Fotomotiven und Verhalten.

/* ---------- Tiere, Fotos und dunkle Stunden ----------
   Belege in daten/FAKTEN.md. beleg:1 = für dieses Tal genannt, sonst typischer Lebensraum. */
export const ARTEN = [
  {
    id: 'steinbock',
    n: 'Steinbock',
    beleg: 1,
    wo: 'Sonnige, steile Hänge im Bergalga und über Juf, wo der Schnee abrutscht.',
    an: 'Gedrungen, braun. Böcke tragen lange, gebogene Hörner mit Wülsten. Im Dezember und Januar ist Brunft, dann stehen Böcke bei den Geissen.',
  },
  {
    id: 'gaemse',
    n: 'Gämse',
    beleg: 1,
    wo: 'An den Hängen im Bergalga, oft an der Waldgrenze.',
    an: 'Im Winter fast schwarz, helles Gesicht mit dunklem Streifen. Die Hörner sind kurz und hakenförmig.',
  },
  {
    id: 'adler',
    n: 'Steinadler',
    beleg: 1,
    wo: 'Über den Graten im Avers. Such den Himmel ab, sobald die Sonne die Hänge wärmt.',
    an: 'Bis 2,2 m Spannweite, einheitlich dunkel. Junge Adler haben weisse Flecken in Flügeln und Schwanz.',
  },
  {
    id: 'geier',
    n: 'Bartgeier',
    beleg: 1,
    wo: 'Selten. Er streicht im Winter weit umher und kann überall im Avers auftauchen.',
    an: 'Über 2,6 m Spannweite, der grösste Vogel der Alpen. Schmale, spitze Flügel und ein langer Schwanz in Keilform.',
  },
  {
    id: 'amsel',
    n: 'Wasseramsel',
    wo: 'Am schnellen Bach, zum Beispiel an der Hängebrücke in Innerferrera oder am Averser Rhein bei Pürt.',
    an: 'Dunkelbraun mit weisser Brust. Sie knickst auf Steinen, taucht und schwimmt auch im Winter.',
  },
  {
    id: 'haeher',
    n: 'Tannenhäher',
    wo: 'Im Nadelwald, etwa im Capettawold oder über Mathon.',
    an: 'Braun mit weissen Tupfen, ruft schnarrend. Er gräbt sich durch den Schnee zu seinen versteckten Arvennüssen.',
  },
  {
    id: 'dohle',
    n: 'Alpendohle',
    wo: 'An Bergrestaurants wie der Tanatzhöhi und über den Dörfern.',
    an: 'Schwarz, gelber Schnabel, rote Beine. Spielt in Schwärmen mit dem Wind.',
  },
  {
    id: 'sperling',
    n: 'Schneesperling',
    wo: 'Um die Häuser von Juf und an Bergstationen. Er bleibt auch im Winter fast immer über 1500 m.',
    an: 'Grauer Kopf, brauner Rücken. Im Flug blitzen die weissen Flügel auf.',
  },
];
// Je Tour: Fernglas und Kamera
export const NATUR = {
  bergalga: [
    'Bleib bei Nüwa Stofel zehn Minuten stehen und such die sonnigen Hänge Streifen für Streifen ab. Gämse, Steinbock, Steinadler und mit Glück ein Bartgeier sind hier möglich.',
    'Nimm die Schattenlinie, die über den Schnee wandert. Dazu Spuren im Streiflicht, tief am Boden fotografiert.',
  ],
  avers: [
    'Zwischen Juppa und Juf stehen die Hänge offen. Such am Südhang nach Steinböcken und an den Häusern von Juf nach Schneesperlingen.',
    'Obergada zur ersten Sonne: erst die blauen Berge, dann der eine Grat, der golden wird. Mittags in Juf Häuser gegen den hellen Hang.',
  ],
  juf: [
    'Um die Häuser von Juf suchen Schneesperlinge und Alpendohlen nach Futter. Darüber lohnt der Blick zu den steilen, schneefreien Stellen.',
    'Rauch über den Dächern, dahinter der weisse Hang. Ein Tele rückt beides zusammen.',
  ],
  puertjuppa: [
    'Schau an den offenen Stellen des Averser Rheins nach der Wasseramsel.',
    'Eis und Wasser aus der Nähe. Mit kurzer Belichtung stehen die Tropfen, mit langer wird das Wasser zu Seide.',
  ],
  obergada: [
    'In der Dämmerung ist Wild am ehesten unterwegs. Setz dich oben hin und lass das Fernglas liegen, bis sich etwas bewegt.',
    'Sei um 8.15 Uhr oben. Die Gipfel leuchten rund eine Stunde, bevor die Sonne dich erreicht.',
  ],
  rhein: [
    'Am Sufnersee und am Hinterrhein auf Wasservögel achten, wo das Wasser offen ist. Welche dort überwintern, ist nicht belegt, also lass dich überraschen.',
    'Die Burg bei Splügen als Schattenriss. Hinter Medels liegt das Tal im Schatten, dort wird der Schnee blau.',
  ],
  libi: [
    'Achte im Wald auf den Tannenhäher. Oben am Libi-See siehst du die Flanken des Piz Beverin, die Heimat einer Steinbockkolonie. Mit dem Fernglas lohnt eine lange Rast.',
    'Um 9 Uhr kommt die Sonne an die Waldgrenze: Gegenlicht durch die Stämme. Am See spiegelt nichts, aber der Wind zeichnet Muster in den Schnee.',
  ],
  tanatzfrueh: [
    'An der Terrasse tauchen oft Alpendohlen auf. Nicht füttern, auch wenn sie frech werden.',
    'Fotografier vor 09:05 Uhr nach Westen, dort leuchten die Gipfel zuerst. Danach werden die Schatten der Bäume lang.',
  ],
  tanatz: [
    'Alpendohlen halten sich gern an Bergstationen auf. Ihre Flugspiele sind eine gute Übung für bewegte Motive.',
    'Ab 15 Uhr wird das Licht warm. Die letzte Gondel fährt um 16 Uhr.',
  ],
  schams: [
    'Am Rhein zwischen Andeer und Zillis nach der Wasseramsel schauen. Sie sitzt gern auf Steinen mitten im Wasser.',
    'Clugin mit der kleinen Kirche und Rauhreif am Fluss. In Zillis ist die Decke das Motiv: frag, ob du ohne Blitz fotografieren darfst.',
  ],
  dreib: [
    'Von oben überblickst du drei Täler. Achte auf grosse Vögel, die ohne Flügelschlag am Grat entlang ziehen. Im Wald bleibst du auf dem Trail, dort ist Wildruhezone.',
    'Panorama am Gipfel, am besten in Hochformat-Bildern von links nach rechts. Verwehter Schnee am Grat wirkt im Gegenlicht.',
  ],
  sanb: [
    'Offenes Gelände mit weitem Himmel. Such die Kuppen nach Schneehuhnspuren ab, aber geh ihnen nicht nach.',
    'Runde Felsen mit Schneehauben. Lass viel Weiss im Bild, ein einziger Stein reicht.',
  ],
  panell: [
    'Stiller Nadelwald, gut für Tannenhäher und Meisen. Bleib stehen und hör zuerst.',
    'Der Sufnersee von oben durch die Äste. Schnee, der von den Bäumen fällt, leuchtet im Gegenlicht.',
  ],
  cap: [
    'Der Capettawold ist Nadelwald, das passt zum Tannenhäher. Unten am Rhein kann die Wasseramsel sitzen.',
    'Die Kirche von Cresta steht allein am Hang. Geh so weit weg, dass sie klein wird.',
  ],
  macsur: [
    'Nebenan liegt die Wildruhezone Schiahorn. Beobachte nur vom Weg aus, mit dem Fernglas.',
    'Lichte Lärchen ohne Nadeln, als Linien gegen den Schnee.',
  ],
  bles: [
    'Im Val Madris bist du oft allein. Schau an der Rast lange in die Hänge gegenüber.',
    'Die Alphütten mit Schneehauben, dahinter die dunkle Flanke des Piz Bles.',
  ],
  wald: [
    'An der Hängebrücke zehn Minuten warten: Die Wasseramsel fliegt tief über dem Wasser und landet auf Steinen.',
    'Eiszapfen und Blasen unter dem Eis, ganz nah. Die Hängebrücke von einem Ende aus, genau in der Mitte.',
  ],
  ausser: [
    'Tierspuren liegen am Morgen frisch am Wegrand: Hase, Fuchs, Reh, Eichhörnchen.',
    'Spuren im Streiflicht, mit einem Handschuh daneben als Massstab.',
  ],
};
export const REGELN = [
  'Bleib auf dem Weg. Wildruhezonen gelten auch für Fotos, ihre Grenzen zeigt die 3D-Karte.',
  'Hebt ein Tier den Kopf oder geht es weg, bist du zu nah. Dann langsam zurück.',
  'Jede Flucht im Schnee kostet Kraft, die bis zum Frühling fehlt. Geh keiner Spur nach.',
  'Nicht füttern, nicht anlocken, kein Blitz, keine Drohne.',
];
export const KAMERA = [
  'Belichte im Schnee eine Stufe heller, sonst wird Weiss zu Grau.',
  'Trag den Ersatzakku in der Innentasche. Kälte leert Akkus schnell.',
  'Pack die Kamera vor dem Hineingehen in einen Beutel und lass sie darin warm werden. Dann beschlägt sie nicht.',
  'Für Tiere: Tele, 1/1000 Sekunde bei Vögeln im Flug, Fernglas immer zuerst.',
  'Fotografier nie im Gehen auf Eis oder am steilen Hang.',
];
export const MOTIVE = [
  ['Zwölf Bilder am Tag', 'Mehr machst du nicht, wie auf einem alten Film. Du schaust länger, bevor du drückst.'],
  ['Nur eine Farbe', 'Such einen Tag lang Blau: Schatten, Eis, Dämmerung, Rauch.'],
  ['Dieselbe Stelle', 'Jeden Tag dasselbe Bild vom Fenster, zur gleichen Zeit. Am Ende hast du eine Woche Licht.'],
  ['Blaue Stunde im Dorf', 'Gegen 17 Uhr leuchten die Fenster warm, und der Schnee ist noch blau. Das dauert keine halbe Stunde.'],
  ['Klein im Grossen', 'Stell das Handy oder die Kamera auf Selbstauslöser und geh hundert Schritte ins Bild.'],
  ['Muster statt Berge', 'Windrippen, Eisblasen, Zaunpfähle, Spuren. Kein Himmel im Bild.'],
];
