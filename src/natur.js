/* ---------- Tiere, Fotos und dunkle Stunden ----------
   Belege in daten/FAKTEN.md. beleg:1 = für dieses Tal genannt, sonst typischer Lebensraum. */
const ARTEN = [
 { id:'steinbock', n:'Steinbock', beleg:1, wo:'Sonnige, steile Hänge im Bergalga und über Juf, wo der Schnee abrutscht.', an:'Gedrungen, braun. Böcke tragen lange, gebogene Hörner mit Wülsten. Im Dezember und Januar ist Brunft, dann stehen Böcke bei den Geissen.' },
 { id:'gaemse', n:'Gämse', beleg:1, wo:'An den Hängen im Bergalga, oft an der Waldgrenze.', an:'Im Winter fast schwarz, helles Gesicht mit dunklem Streifen. Die Hörner sind kurz und hakenförmig.' },
 { id:'adler', n:'Steinadler', beleg:1, wo:'Über den Graten im Avers. Such den Himmel ab, sobald die Sonne die Hänge wärmt.', an:'Bis 2,2 m Spannweite, einheitlich dunkel. Junge Adler haben weisse Flecken in Flügeln und Schwanz.' },
 { id:'geier', n:'Bartgeier', beleg:1, wo:'Selten. Er streicht im Winter weit umher und kann überall im Avers auftauchen.', an:'Über 2,6 m Spannweite, der grösste Vogel der Alpen. Schmale, spitze Flügel und ein langer Schwanz in Keilform.' },
 { id:'amsel', n:'Wasseramsel', wo:'Am schnellen Bach, zum Beispiel an der Hängebrücke in Innerferrera oder am Averser Rhein bei Pürt.', an:'Dunkelbraun mit weisser Brust. Sie knickst auf Steinen, taucht und schwimmt auch im Winter.' },
 { id:'haeher', n:'Tannenhäher', wo:'Im Nadelwald, etwa im Capettawold oder über Mathon.', an:'Braun mit weissen Tupfen, ruft schnarrend. Er gräbt sich durch den Schnee zu seinen versteckten Arvennüssen.' },
 { id:'dohle', n:'Alpendohle', wo:'An Bergrestaurants wie der Tanatzhöhi und über den Dörfern.', an:'Schwarz, gelber Schnabel, rote Beine. Spielt in Schwärmen mit dem Wind.' },
 { id:'sperling', n:'Schneesperling', wo:'Um die Häuser von Juf und an Bergstationen. Er bleibt auch im Winter fast immer über 1500 m.', an:'Grauer Kopf, brauner Rücken. Im Flug blitzen die weissen Flügel auf.' }
];
// Je Tour: Fernglas und Kamera
const NATUR = {
 bergalga:['Bleib bei Nüwa Stofel zehn Minuten stehen und such die sonnigen Hänge Streifen für Streifen ab. Gämse, Steinbock, Steinadler und mit Glück ein Bartgeier sind hier möglich.','Nimm die Schattenlinie, die über den Schnee wandert. Dazu Spuren im Streiflicht, tief am Boden fotografiert.'],
 avers:['Zwischen Juppa und Juf stehen die Hänge offen. Such am Südhang nach Steinböcken und an den Häusern von Juf nach Schneesperlingen.','Obergada zur ersten Sonne: erst die blauen Berge, dann der eine Grat, der golden wird. Mittags in Juf Häuser gegen den hellen Hang.'],
 juf:['Um die Häuser von Juf suchen Schneesperlinge und Alpendohlen nach Futter. Darüber lohnt der Blick zu den steilen, schneefreien Stellen.','Rauch über den Dächern, dahinter der weisse Hang. Ein Tele rückt beides zusammen.'],
 puertjuppa:['Schau an den offenen Stellen des Averser Rheins nach der Wasseramsel.','Eis und Wasser aus der Nähe. Mit kurzer Belichtung stehen die Tropfen, mit langer wird das Wasser zu Seide.'],
 obergada:['In der Dämmerung ist Wild am ehesten unterwegs. Setz dich oben hin und lass das Fernglas liegen, bis sich etwas bewegt.','Sei um 8.15 Uhr oben. Die Gipfel leuchten rund eine Stunde, bevor die Sonne dich erreicht.'],
 rhein:['Am Sufnersee und am Hinterrhein auf Wasservögel achten, wo das Wasser offen ist. Welche dort überwintern, ist nicht belegt, also lass dich überraschen.','Die Burg bei Splügen als Schattenriss. Hinter Medels liegt das Tal im Schatten, dort wird der Schnee blau.'],
 libi:['Achte im Wald auf den Tannenhäher. Oben am Libi-See siehst du die Flanken des Piz Beverin, die Heimat einer Steinbockkolonie. Mit dem Fernglas lohnt eine lange Rast.','Um 9 Uhr kommt die Sonne an die Waldgrenze: Gegenlicht durch die Stämme. Am See spiegelt nichts, aber der Wind zeichnet Muster in den Schnee.'],
 tanatzfrueh:['An der Terrasse tauchen oft Alpendohlen auf. Nicht füttern, auch wenn sie frech werden.','Fotografier vor 09:05 Uhr nach Westen, dort leuchten die Gipfel zuerst. Danach werden die Schatten der Bäume lang.'],
 tanatz:['Alpendohlen halten sich gern an Bergstationen auf. Ihre Flugspiele sind eine gute Übung für bewegte Motive.','Ab 15 Uhr wird das Licht warm. Die letzte Gondel fährt um 16 Uhr.'],
 schams:['Am Rhein zwischen Andeer und Zillis nach der Wasseramsel schauen. Sie sitzt gern auf Steinen mitten im Wasser.','Clugin mit der kleinen Kirche und Rauhreif am Fluss. In Zillis ist die Decke das Motiv: frag, ob du ohne Blitz fotografieren darfst.'],
 dreib:['Von oben überblickst du drei Täler. Achte auf grosse Vögel, die ohne Flügelschlag am Grat entlang ziehen. Im Wald bleibst du auf dem Trail, dort ist Wildruhezone.','Panorama am Gipfel, am besten in Hochformat-Bildern von links nach rechts. Verwehter Schnee am Grat wirkt im Gegenlicht.'],
 sanb:['Offenes Gelände mit weitem Himmel. Such die Kuppen nach Schneehuhnspuren ab, aber geh ihnen nicht nach.','Runde Felsen mit Schneehauben. Lass viel Weiss im Bild, ein einziger Stein reicht.'],
 panell:['Stiller Nadelwald, gut für Tannenhäher und Meisen. Bleib stehen und hör zuerst.','Der Sufnersee von oben durch die Äste. Schnee, der von den Bäumen fällt, leuchtet im Gegenlicht.'],
 cap:['Der Capettawold ist Nadelwald, das passt zum Tannenhäher. Unten am Rhein kann die Wasseramsel sitzen.','Die Kirche von Cresta steht allein am Hang. Geh so weit weg, dass sie klein wird.'],
 macsur:['Nebenan liegt die Wildruhezone Schiahorn. Beobachte nur vom Weg aus, mit dem Fernglas.','Lichte Lärchen ohne Nadeln, als Linien gegen den Schnee.'],
 bles:['Im Val Madris bist du oft allein. Schau an der Rast lange in die Hänge gegenüber.','Die Alphütten mit Schneehauben, dahinter die dunkle Flanke des Piz Bles.'],
 wald:['An der Hängebrücke zehn Minuten warten: Die Wasseramsel fliegt tief über dem Wasser und landet auf Steinen.','Eiszapfen und Blasen unter dem Eis, ganz nah. Die Hängebrücke von einem Ende aus, genau in der Mitte.'],
 ausser:['Tierspuren liegen am Morgen frisch am Wegrand: Hase, Fuchs, Reh, Eichhörnchen.','Spuren im Streiflicht, mit einem Handschuh daneben als Massstab.']
};
const REGELN = ['Bleib auf dem Weg. Wildruhezonen gelten auch für Fotos, ihre Grenzen zeigt die 3D-Karte.','Hebt ein Tier den Kopf oder geht es weg, bist du zu nah. Dann langsam zurück.','Jede Flucht im Schnee kostet Kraft, die bis zum Frühling fehlt. Geh keiner Spur nach.','Nicht füttern, nicht anlocken, kein Blitz, keine Drohne.'];
const KAMERA = ['Belichte im Schnee eine Stufe heller, sonst wird Weiss zu Grau.','Trag den Ersatzakku in der Innentasche. Kälte leert Akkus schnell.','Pack die Kamera vor dem Hineingehen in einen Beutel und lass sie darin warm werden. Dann beschlägt sie nicht.','Für Tiere: Tele, 1/1000 Sekunde bei Vögeln im Flug, Fernglas immer zuerst.','Fotografier nie im Gehen auf Eis oder am steilen Hang.'];
const MOTIVE = [
 ['Zwölf Bilder am Tag','Mehr machst du nicht, wie auf einem alten Film. Du schaust länger, bevor du drückst.'],
 ['Nur eine Farbe','Such einen Tag lang Blau: Schatten, Eis, Dämmerung, Rauch.'],
 ['Dieselbe Stelle','Jeden Tag dasselbe Bild vom Fenster, zur gleichen Zeit. Am Ende hast du eine Woche Licht.'],
 ['Blaue Stunde im Dorf','Gegen 17 Uhr leuchten die Fenster warm, und der Schnee ist noch blau. Das dauert keine halbe Stunde.'],
 ['Klein im Grossen','Stell das Handy oder die Kamera auf Selbstauslöser und geh hundert Schritte ins Bild.'],
 ['Muster statt Berge','Windrippen, Eisblasen, Zaunpfähle, Spuren. Kein Himmel im Bild.']
];
// Mond: gerechnet für Innerferrera bei freiem Horizont. Hinter den Bergen geht er später auf.
const DUNKELAB = { '2026-12-27':['18:30','21:10'],'2026-12-28':['18:30','22:30'],'2026-12-29':['18:30','23:45'],'2026-12-30':['18:30','1 Uhr'],'2026-12-31':['18:30','2 Uhr'],'2027-01-01':['18:30','3 Uhr'] };
const VA='https://viamala.ch/event/';
// Was an diesem Abend wirklich stattfindet. bus/auto = Hinweis zur Fahrt
const ABENDS = {
 '2026-12-27':[{n:'Altjahrmarkt in Splügen',b:978,a:1170,z:'16 bis 20.30 Uhr',t:'Der Markt zwischen den Jahren im alten Oberdorf. Um 17, 18 und 19 Uhr läuft im Museum der Film «Der Kampf ums Bündner Wasser», dazu Beiz im Stall 13 und Barbetrieb ab 20 Uhr.',bus:'Bus 16:18 ab Innerferrera, an 17:06. Zurück 18:53 ab Splügen Dorf, an 19:33. Willst du länger bleiben: 21:09 ab Splügen Dorf, an 21:55. Das letzte Stück ab Andeer fährt der Rufbus. Melde ihn bis 20 Uhr an.',ruf:1,u:VA+'splugner-altjahrmarkt-f3c88cef-02f7-44e1-8365-00f7bbe1d0d0.html'}],
 '2026-12-28':[{n:'Festungsmuseum Crestawald',b:690,a:690,k:'Bis 11.30 Uhr anmelden, Führung um 17 Uhr',z:'17 Uhr',t:'Führung durch die geheime Artilleriefestung bei Sufers, rund anderthalb Stunden, CHF 10 in bar. Anmelden bis 11.30 Uhr am selben Tag, findet ab fünf Personen statt.',bus:'Ohne Auto schwierig: Frag beim Anmelden nach dem Heimweg. Der Rufbus ab Andeer fährt erst um 21:47.',tel:'info',u:VA+'fuhrung-im-festungsmuseum-crestawald-f30ffbee-9a4e-4afb-ace4-1b33abde2d6a.html'}],
 '2026-12-30':[{n:'Kino in der Speluca, Splügen',b:858,a:950,k:'Beginn vermutlich 16 Uhr, ruf vorher an',z:'laut Kalender 16 Uhr',t:'Der Film «Heidi» im Brauhaus. CHF 16, ohne Reservation. Ruf wegen der Anfangszeit vorher an.',bus:'Bus 14:18 ab Innerferrera, an 15:06. Zurück 18:53 ab Splügen Dorf, an 19:33.',tel:'speluca',u:VA+'kinoabend-in-der-speluca-3da3338b-64a6-4020-826a-047f23acc005.html'}],
 '2026-12-31':[{n:'Zwei Celli in der Kirche Andeer',b:978,a:1010,z:'17 bis 18 Uhr',t:'Konzert zum Jahresausklang mit dem Ensemble Le Phénix. Eintritt frei, Kollekte.',bus:'Bus 16:18 ab Innerferrera, an 16:35. Der nächste zurück fährt erst 19:15, an 19:33. Zum Silvestermenü um 19 Uhr kommst du also eine gute halbe Stunde zu spät.',auto:'Mit dem Auto bist du um 19 Uhr zum Silvestermenü zurück.',u:VA+'konzert-zum-jahresausklang-0cdaae84-8707-4eee-b60b-460f1314d8da.html'}]
};
// w: klar = nur bei offenem Himmel, d = drinnen
const DUNKEL = [
 { id:'fernglas', w:'klar', n:'Sterne mit dem Fernglas', z:'30 Minuten', t:'Leg dich mit der dicken Jacke auf eine Bank. Von 18.30 bis 20 Uhr steht Saturn im Süden, ein ruhiger, gelblicher Punkt. Hoch oben findest du die Plejaden, im Fernglas werden aus sieben Sternen Dutzende. Gegen 22 Uhr steht Orion über den Bergen im Südosten: Unter dem Gürtel liegt ein heller Nebelfleck, dort entstehen Sterne.' },
 { id:'sternfoto', w:'klar', n:'Sterne fotografieren', z:'1 Stunde', t:'Stell die Kamera auf ein Stativ oder einen Rucksack. Weitwinkel, offene Blende, ISO 3200, 15 Sekunden, von Hand auf einen hellen Stern scharf stellen. Für Sternspuren: 60 Bilder zu 30 Sekunden hintereinander, daheim übereinander legen. Ein Grat unten im Bild gibt Halt.' },
 { id:'lichtmalen', n:'Mit der Stirnlampe malen', z:'30 Minuten', t:'Kamera aufs Stativ, 20 Sekunden belichten, Blende 8. Geh ins Bild und zeichne mit der Lampe Kreise, einen Umriss oder ein Wort. Rotes Licht am Schnee wirkt am stärksten.' },
 { id:'laterne', n:'Schneelaterne bauen', z:'20 Minuten', t:'Stapel Schneebälle zu einem hohlen Kegel und stell ein Teelicht hinein. Dann Kamera daneben, tief am Boden, eine Sekunde belichten.' },
 { id:'schneefall', w:'schnee', n:'Schneefall im Lampenlicht', z:'15 Minuten', t:'Stell dich so, dass eine Strassenlampe hinter den Flocken steht. Mit 1/30 Sekunde werden sie zu Strichen, mit 1/500 bleiben sie stehen. Ein kurzer Spaziergang danach ist der leiseste des Tages.' },
 { id:'bad', d:1, n:'Abends ins Mineralbad', z:'bis 21 Uhr in Andeer', t:'Das Mineralbad Andeer hat täglich bis 21 Uhr offen, an Silvester bis 18 Uhr. Im Aussenbecken liegst du im Dampf unter dem Nachthimmel. Mit dem Bus zurück: 19:15 ab Andeer, oder 21:47 mit dem Rufbus. Den meldest du eine Stunde vorher an: 0848 000 848.', nicht:['2026-12-27'], tel:'bad' },
 { id:'drei', d:1, n:'Drei Bilder behalten', z:'20 Minuten', t:'Geh die Fotos des Tages durch und behalt nur drei. Schreib zu jedem einen Satz ins Tagebuch. Nach sieben Tagen sind es 21 Bilder, das ist ein kleines Buch.', buch:1 },
 { id:'skizze', d:1, n:'Ein Bild abzeichnen', z:'30 Minuten', t:'Nimm ein Foto des Tages und zeichne nur die Linie des Grats, ohne abzusetzen. Dann die Schatten. Es muss nicht gut werden, du merkst dir den Berg.' },
 { id:'spuren', d:1, n:'Spuren bestimmen', z:'15 Minuten', t:'Hase: zwei grosse Abdrücke vorn, zwei kleine hintereinander dahinter. Fuchs: ein Abdruck hinter dem anderen, wie an einer Schnur. Reh und Gämse: zwei Schalen. Eichhörnchen: Vierergruppen von Baum zu Baum. Vergleich sie mit deinen Fotos.' },
 { id:'klang', n:'Töne sammeln', z:'15 Minuten', t:'Nimm mit dem Handy jeden Abend eine Minute auf: den Bach unter dem Eis, Schritte bei Frost, das Haus, die Kirchenglocke. Am Ende hast du die Reise zum Hören.' },
 { id:'post', d:1, n:'Eine Karte schreiben', z:'20 Minuten', t:'An jemanden, der nicht damit rechnet. Nur eine Sache vom Tag, die nicht auf den Fotos ist.' },
 { id:'spiel', d:1, n:'Am Stammtisch Jass lernen', z:'1 Stunde', t:'Frag in der Gaststube, ob dir jemand das Schweizer Kartenspiel zeigt. Kennst du es schon, frag nach einem vierten Platz am Tisch.' },
 { id:'fragen', d:1, n:'Nach dem Tal fragen', z:'eine Suppe lang', t:'Frag die Wirtsleute, wo im Winter das Wild steht, wer hier noch Rätoromanisch spricht und wie hoch der Schnee früher lag. Die besten Orte stehen in keiner App.' },
 { id:'morgen', d:1, n:'Den nächsten Tag abfliegen', z:'10 Minuten', t:'Öffne die 3D-Karte, lass dich die Tour entlang fliegen und schieb die Sonne durch den Tag. So weisst du, wann du wo mit der Kamera stehen willst.', berg:1 }
];

/* Ansichten dazu */
const artBild=a=>FOTO['t_'+a.id]?`<img src="karte/fotos/t_${a.id}.jpg" alt="${esc(FOTO['t_'+a.id].t)}" loading="lazy" onerror="this.remove()">`:'';
function tiere(){ zeig({art:'tiere'},`<h1>Tiere und Fotos</h1><p>Mit dem Fernglas siehst du mehr, wenn du stehst. Zehn Minuten an einem Ort bringen mehr als eine Stunde Suchen im Gehen.</p>
  ${ausTour('tiere')?'':`<h2>Gute Orte zum Schauen</h2><div class="liste">${WEGE.filter(a=>NATUR[a.id]&&['bergalga','avers','libi','wald','obergada','tanatz'].includes(a.id)).map(a=>reihe(`data-weg="${a.id}"`,'fern',a.name,NATUR[a.id][0].split('. ')[0].replace(/\.$/,'')+'.')).join('')}</div>`}
  <h2>Wer im Tal lebt</h2><p class="leise">Die ersten vier nennt die Region für das Bergalga im Winter. Bei den anderen passt der Lebensraum, versprechen kann sie niemand.</p><div class="arten">${ARTEN.map(a=>`<article>${artBild(a)}<div><h3>${a.n}</h3><p>${a.an}</p><p class="leise">${a.wo}</p></div></article>`).join('')}</div><p class="klein leise">Bilder: ${[...new Set(ARTEN.map(a=>FOTO['t_'+a.id]).filter(Boolean).map(f=>`${esc(f.a)} (${esc(f.l)})`))].join(', ')}, über Wikimedia Commons, zugeschnitten.</p>
  <div class="hinweis"><b>Im Winter zählt jeder Meter Abstand</b><ul class="punkte">${REGELN.map(x=>`<li>${x}</li>`).join('')}</ul></div>
  <h2>Ideen für Bilder</h2>${MOTIVE.map(m=>`<section class="laden"><h3>${m[0]}</h3><p>${m[1]}</p></section>`).join('')}
  <h2>Kamera in der Kälte</h2><ul class="punkte">${KAMERA.map(x=>`<li>${x}</li>`).join('')}</ul>`); }
const naturTeil=id=>NATUR[id]?`<h2>Mit Fernglas und Kamera</h2><dl class="blick"><dt>${I('fern')}<span class="nur">Fernglas</span></dt><dd>${NATUR[id][0]}</dd><dt>${I('kamera')}<span class="nur">Kamera</span></dt><dd>${NATUR[id][1]}</dd></dl><button class="knopf" data-tiere>Tiere und Fotos</button>`:'';
// Passt zum Wetter des Abends: klar, Schneefall oder drinnen
function dunkelWahl(d){ const w=tagw('inn',d,18,23),klar=!!w&&w.cloud<50,sn=!!w&&w.snow>=.5,n=Math.max(0,TAGE.indexOf(d)); const p=DUNKEL.filter(x=>(x.w!='klar'||klar)&&(x.w!='schnee'||sn)&&!x.nicht?.includes(d)&&!(x.id=='bad'&&d==jetzt().tag&&!auto()&&!bus('inn','and',uhr(jetzt().min),d))), vorn=p.filter(x=>x.w), rest=p.filter(x=>!x.w); return [...vorn.slice(n%Math.max(1,vorn.length)),...vorn.slice(0,n%Math.max(1,vorn.length)),...rest.slice(n*2%rest.length),...rest.slice(0,n*2%rest.length)]; }
// Was noch erreichbar ist: heute nur, solange der Bus oder die Anmeldung nicht vorbei ist
const events=d=>(ABENDS[d]||[]).filter(e=>d!=jetzt().tag||jetzt().min<=(auto()?e.a:e.b));
const fahrt=e=>auto()?e.auto||'':e.bus||'';
const mondText=d=>{const m=DUNKELAB[d];return m?`Richtig dunkel ist es ab ${m[0].replace(':','.')} Uhr. Der Mond kommt erst gegen ${m[1].replace(':','.').replace(/ Uhr$/,'')} Uhr.`:''};
function dunkel(){ const d=S.tag,ev=events(d),w=tagw('inn',d,18,23),L=dunkelWahl(d),rest=DUNKEL.filter(x=>!L.includes(x)); const eintrag=x=>`<section class="laden"><h3>${x.n}</h3><p class="leise">${x.z}${x.d?', drinnen':', draussen'}</p><p>${x.t}</p>${x.tel?tel(x.tel,'Anrufen'):''}${x.buch?'<button class="knopf" data-tab="ruhe" data-ziel="tagebuch">Zum Tagebuch</button>':''}${x.berg&&kann3d()&&hat3d(vorschlag(nah(d,1)||d))?`<button class="knopf" data-berg="tour:${vorschlag(nah(d,1)||d)}">Karte öffnen</button>`:''}</section>`;
  zeig({art:'dunkel'},`<h1>Wenn es dunkel ist</h1><p class="leise">${lang(d)}. ${mondText(d)}${w?` ${w.cloud<50?'Der Himmel soll offen sein.':w.snow>=.5?'Es soll schneien.':'Es bleibt wohl bewölkt.'}`:''}</p>
  ${ev.map(e=>`<div class="feld"><p class="leise">${e.z}</p><h2>${e.n}</h2><p>${e.t}</p>${fahrt(e)?`<p>${fahrt(e)}</p>`:''}<div class="tasten"><a class="knopf voll" href="${e.u}" target="_blank" rel="noopener">Angaben ansehen</a>${e.tel?`<a class="knopf" href="tel:${TEL[e.tel]}">Anrufen</a>`:''}${e.ruf&&!auto()?`<a class="knopf" href="tel:${TEL.rufbus}">Rufbus anmelden</a>`:''}</div></div>`).join('')}
  <h2>Ideen für diesen Abend</h2>${L.map(eintrag).join('')}${rest.length?`<h2>Bei anderem Wetter</h2>${rest.map(eintrag).join('')}`:''}`); }
const dunkelZeilen=d=>{ if(d==TAGE[6]) return ''; const ev=events(d),x=dunkelWahl(d)[0]; return ev.map(e=>reihe('data-dunkel','tag',e.n,`${e.k||`${e.z[0].toUpperCase()+e.z.slice(1)}. ${fahrt(e).split('. ')[0].replace(/\.$/,'')}`}`.trim())).join('')+reihe('data-dunkel','lampe','Wenn es dunkel ist',`${x.n} und ${DUNKEL.length-1} weitere Ideen`); };
