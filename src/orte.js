// Punkte entlang der Touren mit Lage, Bild und Text.


// Orte mit Koordinaten aus OpenStreetMap (© Mitwirkende, ODbL), Alpenrose und Bad aus der Adresssuche von swisstopo.
// f = Foto aus daten/fotos.json, c = Webcam aus CAMS. p kann auch 'hoch' (höchster Punkt der Spur) sein.
export const ORTE = {
 inn:{n:'Innerferrera',p:[46.52107,9.44307],f:'inn',t:'Hier wohnst du. Die Alpenrose steht mitten im Dorf, das Postauto hält vor dem Haus.'},
 bruecke:{n:'Hängebrücke',p:[46.51525,9.45033],t:'70 Meter lang, über den Ragn da Ferrera. Bleib in der Mitte stehen und hör dem Wasser zu.'},
 puert:{n:'Pürt',p:[46.46511,9.52575],f:'puert',t:'Dunkle Walserhäuser an der Strasse. Hier hält das Postauto.'},
 obergada:{n:'Obergada',p:'hoch',f:'puert2',t:'Der höchste Punkt der Runde. Um 08:55 Uhr streift hier die erste Sonne über den Grat.'},
 juppa:{n:'Juppa',p:[46.45231,9.54842],f:'juppa',c:3,t:'Hotel Avers, Hotel Bergalga und Dettli-Sport. Der beste Ort für eine warme Pause.'},
 juf:{n:'Juf',p:[46.44546,9.5797],f:'juf',c:0,t:'2126 m, das höchste ganzjährig bewohnte Dorf Europas. Die Pension Edelweiss hat offen.',e:'jufedel'},
 jufalp:{n:'Jufer Alp',p:'hoch',f:'jufalp',t:'Talschluss auf 2250 m, kein Haus mehr. Die Sonne geht hier gegen 14 Uhr weg.'},
 cawetta:{n:'Skihütte Cawetta',p:[46.44569,9.5536],t:'Die letzte Einkehr vor der Stille. Offen, wenn die Skilifte laufen.',u:['Cawetta','https://www.graubuenden.ch/de/gastronomie/skihuette-cavetta']},
 vberg:{n:'Vorder Bergalga',p:[46.44412,9.55482],f:'bergalga2',t:'Ab hier hört der Lärm der Lifte auf. Schau zurück zum Piz Platta.'},
 nuewa:{n:'Nüwa Stofel',p:[46.42665,9.54741],f:'bergalga',t:'Alphütten auf 2050 m, dein Umkehrpunkt. Such die Hänge nach Gämsen und Steinböcken ab.'},
 flue:{n:'Uf da Flüe',p:'hoch',f:'flue',t:'Der Gipfel, 2775 m. Rundherum stehen Piz Platta, Mazzaspitz und Piz Piot.'},
 croet:{n:'Cröt',p:[46.47776,9.48568],f:'croet',t:'Weiler am Eingang zum Val Madris. Die Walserstuba liegt am Weg.',e:'walser'},
 ramsa:{n:'Ramsa',p:[46.46426,9.48214],f:'madris',t:'Nach einer halben Stunde bist du allein im Tal.'},
 merla:{n:'Merlahutta',p:[46.43281,9.48048],t:'Knapp zwei Kilometer vor der Alp Bles. Kehr hier um, wenn die Zeit knapp wird.'},
 bles:{n:'Alp Bles',p:[46.42521,9.48853],f:'bles',t:'1890 m, über dir der Piz Bles. Hier ist Rast.'},
 cresta:{n:'Edelweisskirche in Cresta',p:[46.47142,9.51526],f:'cresta',t:'Die weisse Kirche steht allein am Hang über dem Rhein. Start der Runde.'},
 lezi:{n:'Lezibrücke',p:[46.47772,9.49416],t:'Unten am Averser Rhein. Danach geht es durch den Capettawold wieder hinauf.'},
 macsur:{n:'Macsur',p:'hoch',f:'campsut',t:'Lichte Lärchen über dem Rhein. Daneben liegt die Wildruhezone Schiahorn, dort ist der Zutritt verboten.'},
 sufers:{n:'Sufers',p:[46.57068,9.36644],f:'sufers',t:'Dorf am Sufnersee. Die Sennerei verkauft Bergkäse, 9 bis 11 und 18 bis 19 Uhr.'},
 sufnersee:{n:'Am Sufnersee',p:[46.56706,9.35547],f:'sufnersee',t:'Der Weg taucht am Seeende in den Wald ein.'},
 burg:{n:'Burg Splügen',p:[46.55724,9.33435],t:'Ruine auf einer Kuppe vor dem Dorf, mit Blick über das Rheinwald.'},
 spluegen:{n:'Splügen',p:[46.55307,9.32341],f:'spluegen',t:'Säumerdorf mit Walserhäusern. Käse gibt es in der Sennerei, warmes Essen im Bodenhaus und im Suretta.',e:'boden'},
 medels:{n:'Medels',p:[46.54628,9.29377],f:'medels',t:'Kleiner Weiler mit Kirche. Danach folgt das lange Schattenstück.'},
 nufenen:{n:'Nufenen',p:[46.53956,9.24451],f:'nufenen',t:'Rast und Bushalt. Gegenüber steht das Guggernüll.'},
 hinter:{n:'Hinterrhein',p:[46.53059,9.19895],f:'landbrugg',t:'Das letzte Dorf vor dem San Bernardino. Wenig westlich steht die alte Landbrugg.'},
 mathon:{n:'Mathon',p:[46.63624,9.41556],f:'mathon',t:'Bergdorf auf 1527 m. Ab hier geht es durch den Wald hinauf.'},
 licht:{n:'Waldgrenze',p:[46.64197,9.40607],f:'schams2',t:'Hier öffnet sich der Wald. Um 9 Uhr kommt die Sonne über den Grat.'},
 libi:{n:'Libi-See',p:[46.65148,9.40241],t:'Der verschneite See auf 2010 m, darüber der Piz Beverin. Hier ist die lange Rast.'},
 dros:{n:'Dros',p:[46.65515,9.41732],f:'schams',t:'Maiensässe mit Blick über das ganze Schams.'},
 tipi:{n:'Tipi am Schamserberg',p:[46.64753,9.41637],t:'Käseschnitten, Suppe und Feuer, täglich 12 bis 16 Uhr.',e:'tipi'},
 tan:{n:'Tanatzhöhi',p:[46.53051,9.31419],f:'tambo',t:'Bergstation auf 2140 m. Um 09:05 Uhr kommt die Sonne, die Terrasse liegt daneben.',e:'tanr'},
 bodma:{n:'Bodmenstafel',p:[46.52574,9.32795],t:'Hier dreht der Talweg nach Norden, dem Dorf entgegen.'},
 clugin:{n:'Clugin',p:[46.61683,9.4273],t:'Ein paar Häuser und eine kleine Kirche über dem Rhein.'},
 donat:{n:'Donat',p:[46.62879,9.43038],f:'lohn',t:'Dorf am sonnigen Hang des Schamserbergs. Weiter oben liegt Lohn.'},
 zillis:{n:'Kirche St. Martin, Zillis',p:[46.63429,9.44164],f:'decke',t:'153 bemalte Holztafeln aus dem 12. Jahrhundert. Täglich 10 bis 17.30 Uhr.'},
 andeer:{n:'Andeer',p:[46.60462,9.42646],f:'andeer',t:'Zurück im Dorf. Das Bad liegt am nördlichen Rand, die Beiz der Post hat durchgehend warme Küche.',e:'post'},
 bad:{n:'Mineralbad Andeer',p:[46.6055,9.42663],b:'https://mineralbad-andeer.ch/wp-content/uploads/2026/07/2026-03-mineralbd-andeer-winter-014-sRGB-1024x679.jpg',q:'mineralbad-andeer.ch',t:'34 Grad warmes Wasser aus der eigenen Quelle, draussen im Schnee. Täglich 8 bis 21 Uhr, an Silvester bis 18 Uhr.',u:['Mineralbad','https://mineralbad-andeer.ch']},
 gondel:{n:'Talstation Splügen',p:[46.54883,9.32116],f:'spluegen',t:'Gondel, Schlitten und Schneeschuhe an einem Ort.',u:['Lifte heute','https://www.spluegen.ch/bergbahnen/status/']},
 blachta:{n:'Mittelstation Blachtaboda',p:[46.5403,9.32213],t:'Start der Schlittelbahn auf 1759 m.'},
 panell:{n:'Panell',p:'hoch',t:'Der höchste Punkt des Trails, mitten im stillen Wald.'},
 mutta:{n:'Mutta',p:[46.7966,9.4561],t:'Bergstation über Feldis auf 1970 m. Hier beginnt der Trail.',u:['Bahn heute','https://viamala.ch/informieren/destination/domleschg/bergbahnen-feldis/ssf/betriebszeiten.html']},
 prada:{n:'Pradaschier',p:[46.78301,9.52021],t:'Bergstation über Churwalden auf 1724 m, mit Bergrestaurant. Hier beginnt der Trail. Letzte Bahn hinunter um 16 Uhr.',u:['Zeiten der Bahn','https://pradaschier.ch/informieren/oeffnungszeiten/']},
 dreib:{n:'Dreibündenstein',p:'hoch',t:'2160 m. Hier stiessen der Graue Bund, der Gotteshausbund und der Zehngerichtenbund aneinander.'},
 sbdorf:{n:'San Bernardino',p:[46.4631,9.1913],t:'Dorf auf der Südseite. Hier bekommst du Cappuccino und Schneeschuhe.'},
 sbpass:{n:'Passhöhe, Laghetto Moesola',p:'hoch',t:'Der höchste Punkt liegt kurz über dem Pass. Im Osten steht der Pizzo Uccello.'},
 rappa:{n:'Rappakopf',p:'hoch',f:'schams2',t:'Der Gipfel. Schau hinüber zum Piz Beverin, bevor du nach Lohn absteigst.'},
 lohn:{n:'Lohn',p:[46.6506,9.4252],f:'lohn',t:'Ziel der Überschreitung. Der Bus fährt über Andeer heim.'},
 faller:{n:'Fallerfurgga',p:'hoch',f:'flue',t:'2837 m. Links der Mazzaspitz, rechts der Piz Surparé.'},
 surettasee:{n:'Surettaseen',p:[46.5385,9.3501],t:'Zwei Seen im Kessel. Bleib am Ufer, das Eis ist nicht geprüft.'},
 kino:{n:'Kino Rätia',p:[46.69559,9.43902],t:'Obere Stallstrasse 14 in Thusis.'}
};
// Reihenfolge entlang der Tour
export const HALTE = {
 obergada:['puert','obergada'], avers:['puert','juppa','juf','jufalp'], rhein:['sufers','sufnersee','burg','spluegen','medels','nufenen','hinter'],
 libi:['mathon','licht','libi','dros','tipi'], tanatzfrueh:['tan','bodma','gondel','spluegen'], schams:['andeer','clugin','donat','zillis','bad'], panell:['gondel','panell'],
 flue:['juf','flue'], dreib:['mutta','dreib'], pradasch:['prada','dreib'], sanb:['sbdorf','sbpass'], rappa:['mathon','rappa','lohn'], faller:['juf','faller'], suretta:['spluegen','surettasee'], bles:['croet','ramsa','merla','bles'], cap:['cresta','lezi'], macsur:['croet','macsur'], bergalga:['juppa','cawetta','vberg','nuewa'], juf:['puert','juppa','juf'],
 puertjuppa:['puert','juppa'], wald:['inn','bruecke'], schlitten:['croet'], tanatz:['tan','gondel','spluegen'], rodel:['gondel','blachta'], bad:['bad'], zillis:['zillis'], kino:['kino']
};