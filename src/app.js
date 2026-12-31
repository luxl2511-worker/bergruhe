const $=(s,e=document)=>e.querySelector(s), esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={get(k,d){try{return JSON.parse(localStorage.getItem('br.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('br.'+k,JSON.stringify(v))}catch{}}};
const Q=new URLSearchParams(location.search);
const jetzt=()=>{ if(Q.get('date')) return {tag:Q.get('date'),min:zuMin(Q.get('time')||'08:00')};
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Zurich',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  return {tag:`${p.year}-${p.month}-${p.day}`,min:p.hour*60+ +p.minute}; };
const zuMin=s=>+s.slice(0,2)*60+ +s.slice(3,5), uhr=m=>`${String(m/60|0).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const wtag=d=>new Date(d+'T12:00Z').getUTCDay(), WT=['So','Mo','Di','Mi','Do','Fr','Sa'], WTL=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const lang=d=>`${WTL[wtag(d)]}, ${+d.slice(8)}. ${d.slice(5,7)=='12'?'Dezember':'Januar'}`;
const typ=d=>['2026-12-28','2026-12-29','2026-12-30','2026-12-31'].includes(d)?'wk':'so';
const kommt=()=>jetzt().tag<TAGE[0], vorbei=()=>jetzt().tag>TAGE[6];
let S={tab:location.hash.slice(1)||'heute',tag:TAGE.includes(jetzt().tag)?jetzt().tag:kommt()?TAGE[0]:TAGE[6],filter:'alle',halt:'inn'};
let W=LS.get('wetter',null), L=LS.get('lawine',null), fehler={};
const auto=()=>LS.get('auto',false);

/* ---------- Live-Daten ---------- */
async function hol(u,ms,o){for(let i=0;;i++){try{return await hol1(u,ms,o)}catch(e){if(i>1||!navigator.onLine)throw e;await new Promise(r=>setTimeout(r,1500*(i+1)))}}}
async function hol1(u,ms=15000,o={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal,...o});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}}
async function wetter(){
  const k=Object.keys(PKT), z=i=>k.map(x=>PKT[x][i]).join(',');
  try{ const r=await hol(`https://api.open-meteo.com/v1/forecast?latitude=${z(0)}&longitude=${z(1)}&elevation=${z(2)}&hourly=temperature_2m,apparent_temperature,rain,snowfall,weather_code,cloud_cover,wind_gusts_10m,snow_depth,freezing_level_height,sunshine_duration&daily=sunrise,sunset&current=temperature_2m,weather_code&timezone=Europe%2FZurich&forecast_days=10&past_days=1`);
    W={stand:Date.now(),o:Object.fromEntries(k.map((x,i)=>[x,{h:r[i].hourly,d:r[i].daily,c:r[i].current}]))}; LS.set('wetter',W); fehler.w=0 }catch(e){fehler.w=1}
}
async function lawine(){
  try{ // no-cache fragt immer beim SLF nach, sonst darf der Browser eine alte Ausgabe zeigen
    const r=await hol('https://aws.slf.ch/api/bulletin/caaml/de/json',25000,{cache:'no-cache'}), f=id=>r.bulletins.find(b=>b.regions.some(x=>x.regionID==id));
    const b=f('CH-5233'); if(!b) throw 0;
    const n={low:1,moderate:2,considerable:3,high:4,very_high:5}, stf=b=>Math.max(0,...(b?.dangerRatings||[]).map(x=>n[x.mainValue]||0)), st=stf(b), sub=b.dangerRatings?.find(x=>n[x.mainValue]==st)?.customData?.CH?.subdivision;
    L={stand:Date.now(),aus:b.publicationTime,neu:b.nextUpdate,reg:{av:st,ju:stf(f('CH-7114')),sch:stf(f('CH-5222')),rh:stf(f('CH-5223')),in:stf(f('CH-5223')),dr:Math.max(stf(f('CH-5122')),stf(f('CH-5221'))),sb:stf(f('CH-6211')),br:stf(f('CH-5122')),lz:stf(f('CH-5221')),sv:stf(f('CH-5232')),sf:stf(f('CH-5214')),al:stf(f('CH-5231')),gl:f('CH-5214')&&f('CH-5222')?Math.max(stf(f('CH-5214')),stf(f('CH-5222'))):0},bis:b.validTime.endTime,stufe:st,fein:{minus:'−',plus:'+'}[sub]||'',tend:b.tendency?.[0]?.comment||'',kern:Object.fromEntries(Object.entries({av:'CH-5233',ju:'CH-7114',sch:'CH-5222',rh:'CH-5223',in:'CH-5223',dr:'CH-5122',sb:'CH-6211',br:'CH-5122',lz:'CH-5221',sv:'CH-5232',sf:'CH-5214',gl:'CH-5214',al:'CH-5231'}).map(([k,i])=>[k,(t=>t?.match(/ (an .*?)\.?$/)?.[1]||'')(f(i)?.avalancheProblems?.map(p=>p.customData?.CH?.coreZoneText).find(Boolean))])),b:bulAlle(r.bulletins)}; LS.set('lawine',L); fehler.l=0 }catch(e){fehler.l=1}
}
// Neu holen: nach jeder angekündigten Ausgabe (8 und 17 Uhr), nach einem Fehler, sonst alle 30 Minuten
const ms=t=>Date.parse(t)||0, lAlt=()=>!L||ms(L.bis)<Date.now();
const lFaellig=()=>!L||!L.aus||L.reg?.ju==null||!L.kern||!L.b||fehler.l||lAlt()||Date.now()-L.stand>18e5||ms(L.neu)<=Date.now();
const zeitWort=t=>{ if(!ms(t)) return '?'; const o={timeZone:'Europe/Zurich'},x=new Date(t),d=x.toLocaleDateString('en-CA',o),n=jetzt().tag,k=(Date.parse(d)-Date.parse(n))/864e5,z=x.toLocaleTimeString('de-CH',{...o,hour:'2-digit',minute:'2-digit'}).replace(/^0/,'').replace(':00',''); return `${k==0?'heute':k==1?'morgen':k==-1?'gestern':`${WT[wtag(d)]}, ${+d.slice(8)}.${+d.slice(5,7)}.,`} ${z} Uhr`; };
const lStand=()=>!L?(fehler.l?'Das Bulletin lädt gerade nicht. Die App versucht es weiter.':'Das Bulletin lädt.'):`${L.aus?`Ausgabe ${zeitWort(L.aus)}, gilt`:'Gilt'} bis ${zeitWort(L.bis)}. `+(lAlt()?'Abgelaufen, die App sucht die neue Ausgabe.':fehler.l?'Eine neue Ausgabe lädt gerade nicht.':ms(L.neu)>Date.now()?`Nächste Ausgabe ${zeitWort(L.neu)}.`:'Die nächste Ausgabe kommt jeden Moment.');
const stand=t=>{const m=Math.round((Date.now()-t)/6e4);return m<2?'gerade eben':m<90?`vor ${m} Minuten`:m<2880?`vor ${Math.round(m/60)} Stunden`:`vor ${Math.round(m/1440)} Tagen`};

/* ---------- Wetter je Tag und Ort ---------- */
function tagw(o,d,a=9,b=16){
  const h=W?.o?.[o]?.h; if(!h) return null; const i=h.time.map((t,i)=>[t,i]).filter(([t])=>t.startsWith(d)); if(i.length<20) return null;
  const g=i.filter(([t])=>+t.slice(11,13)>=a&&+t.slice(11,13)<=b).map(x=>x[1]), all=i.map(x=>x[1]), v=(k,ix)=>ix.map(j=>h[k][j]??0), sum=x=>x.reduce((p,q)=>p+q,0);
  return {tmin:Math.min(...v('temperature_2m',all)),tmax:Math.max(...v('temperature_2m',all)),feel:Math.min(...v('apparent_temperature',g)),gust:Math.max(...v('wind_gusts_10m',g)),
    snow:sum(v('snowfall',g)),snow24:sum(v('snowfall',all)),rain:sum(v('rain',g)),cloud:a>=17||b<=7?sum(v('cloud_cover',g))/g.length:(sum(v('cloud_cover',g))/g.length+100-Math.min(100,sum(v('sunshine_duration',g.slice(1)))/36/(g.length-1)))/2,fl:sum(v('freezing_level_height',g))/g.length,depth:h.snow_depth[g[0]]};
}
const R=x=>Math.round(x), T=x=>`${R(x)}°`.replace('-0°','0°').replace('-','−');
const fenster=o=>GEL.sonne[o]?.[0];
function lage(w){ if(!w) return 'leer'; if(w.snow>=1) return 'schnee'; if(w.rain>=1) return 'regen'; return w.cloud<35?'klar':w.cloud<70?'wechsel':'grau'; }
const WORT={klar:'Klarer Himmel',wechsel:'Sonne und Wolken',grau:'Grau und still',schnee:'Es schneit',regen:'Regen im Tal',leer:'Ruhe im Tal'};

/* ---------- Lawinen je Tour ---------- */
const REG={av:'im Avers',sch:'im Schams',rh:'im Rheinwald',in:'in Innerferrera',dr:'am Dreibündenstein',sb:'am San Bernardino',br:'bei Chur',lz:'um die Lenzerheide',sv:'im Oberhalbstein',sf:'im Safiental',gl:'am Heinzenberg',al:'im Albulatal',ju:'am Julier'};
const skala=s=>`<div class="skl s${s}" aria-hidden="true">${[1,2,3,4,5].map(i=>`<i${i<=s?' class="an"':''}></i>`).join('')}</div>`;
// Die höchste Stufe aus Gebiet und genauen Warnregionen der Spur
// Fehlt eine Region im gespeicherten Bulletin, ist die Stufe unbekannt (0). Sie wird nie vom Avers geliehen
const lstufe=a=>L?.b&&bul(a).length<regT(a).length?0:Math.max(L?.reg?.[a.reg||'av']??0,...bul(a).map(b=>b.st));
// Offizielle Touren sind beschrieben, nicht täglich kontrolliert. Die Lage steht als Auskunft dabei, gesperrt wird erst ab Stufe 4
const offi=a=>a.art=='drin'||!!OFF[a.id], lArt=s=>s?LW[s]:'';
const kern=a=>bul(a).map(b=>b.k).find(Boolean)??L?.kern?.[a.reg||'av']??'';
// Auskunft vor Ort: gilt nicht mehr, wenn die Stufe steigt oder seither viel Neuschnee fällt
const seitSchnee=(o,von,d)=>{ const h=W?.o?.[o]?.h; return h?h.time.reduce((p,t,i)=>t>=von+'T20'&&t<=d+'T16'?p+(h.snowfall[i]||0):p,0):0; };
const ortOk=(a,d)=>!a.vorort||!lAlt()&&lstufe(a)>0&&lstufe(a)<=a.vorort.stufe&&seitSchnee(a.wx,a.vorort.stand,d)<20;
const DREI='<svg class="drei" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500 22 20.500H2Z"/><path d="M12 10v5M12 17.600v.1"/></svg>';
function ampel(a,d){
  if(a.art=='drin'||a.id=='eis'||a.id=='schneeschuh') return ''; const s=lstufe(a),alt=lAlt(),wo=s>(L?.reg?.[a.reg||'av']??s)?`in der Warnregion ${esc(bul(a).find(b=>b.st==s)?.name)}`:REG[a.reg||'av'],o=OFF[a.id],q=o&&(o[1]||a.link?.[1]);
  const st=a.st30!=null?`<p>${a.st30?`${String(a.st30).replace('.',',')} % der Spur sind steiler als 30 Grad.`:'Kein Stück der Spur ist steiler als 30 Grad.'}${a.ger.includes('lvs')?' Ein Lawinenset ist hier üblich.':''}</p>`:a.steil?`<p>${a.steil} % der Strecke liegen in Hängen über 30 Grad.</p>`:'';
  const zone=!alt&&s&&kern(a)&&(a.frei||!o)?`<p>Heikel sind laut SLF Hänge ${kern(a).replace(/^an /,'')}.</p>`:'';
  const ort=a.vorort?(ortOk(a,d)?`<p>Laut Auskunft vor Ort offen, Stand ${+a.vorort.stand.slice(8)}.${+a.vorort.stand.slice(5,7)}.</p>`:`<p><b>Frag neu nach.</b> Die Auskunft vom ${+a.vorort.stand.slice(8)}.${+a.vorort.stand.slice(5,7)}. gilt nicht mehr, ${!s||alt?'das Bulletin fehlt':s>a.vorort.stufe?'die Lawinenstufe ist gestiegen':'seither ist viel Schnee gefallen oder angesagt'}.</p>`):'';
  let k,t; if(!s||alt){k='gelb';t='<b>Kein aktuelles Lawinenbulletin</b><p>Die App sucht danach, sobald du Netz hast. Frag sonst im Haus, bevor du gehst.</p>'+st}
  else if(s>=4) [k,t]=['rot',`<b>Lawinenstufe ${s} ${wo}: heute nicht</b><p>Auch offizielle Wege können dann gesperrt oder gefährdet sein.</p>`];
  else [k,t]=[o&&ortOk(a,d)?'still':'gelb',`<b>Lawinenstufe ${s} ${wo}, ${lArt(s)}</b>${zone}${st}`];
  if(!o) t='<b class="wd">'+DREI+'Nicht bestätigt: vor Ort fragen oder mit Guide</b>'+t.replace(/^<b>(.*?)<\/b>/,'<p>$1.</p>');
  const bis=L&&new Date(L.bis).toLocaleDateString('en-CA',{timeZone:'Europe/Zurich'});
  return `<div class="hinweis ${k}" data-amp>${s&&!alt?skala(s):''}${t}${ort}${o?`<p class="leise">Offiziell: ${q?`<a href="${q}" target="_blank" rel="noopener">${o[0]}</a>`:o[0]}.${a.frei?' Ohne Tafeln am Weg.':''}</p>`:''}${L&&!alt&&d>bis?`<p class="leise">Das Bulletin gilt noch nicht für ${WTL[wtag(d)]}. Schau am Vorabend nach 17 Uhr wieder hier.</p>`:''}</div>`;
}

// gast:1 = so genannt, gast:2 = nur vermutlich gemeint
const gastTipp=a=>a.gast==1?'Tipp der Gastgeberin':'Vermutlich Tipp der Gastgeberin';
// Kurzfassung für die 3D-Karte: nur Einordnung und Lawinenstufe. <p[ >], weil <p allein auch <path im Dreieck trifft
const ampelKurz=(a,d)=>ampel(a,d).replace(/<p[ >].*?<\/p>/g,m=>/Lawinen(stufe|bulletin)/.test(m)?m:'');

/* ---------- Schnee und Lawinen je Tag ---------- */
// Neuschnee der 48 Stunden bis zum Abend des Tages, am Ort der Tour
function in48(o,d,k){ const h=W?.o?.[o]?.h; if(!h) return []; const e=h.time.findIndex(t=>t.startsWith(d+'T16')); return e<0?[]:h[k].slice(Math.max(0,e-47),e+1).map(v=>v||0); }
const neu48=(o,d)=>in48(o,d,'snowfall').reduce((p,q)=>p+q,0);
// Viel Neuschnee oder Sturm: die Gefahr kann steigen. Das ist ein Hinweis, keine erfundene Stufe
const steigt=(a,d)=>{ const n=neu48(a.wx,d); return n>=30||n>=15&&Math.max(...in48(a.wx,d,'wind_gusts_10m'))>=50; };
const lGilt=d=>!lAlt()&&new Date(L.bis).toLocaleDateString('en-CA',{timeZone:'Europe/Zurich'})>=d;
const eigen=()=>LS.get('schuhe',false);
// Bahn steht: selbst gemeldet für diesen Tag, oder Böen ab 60 km/h oben (eigene Grenze)
const bahnSteht=(a,d)=>!!BAHN[a.id]&&((LS.get('steht',{})[d]||[]).includes(BAHN[a.id])||(tagw(a.wx,d)?.gust||0)>=60);
// Satzanfang klein, ausser es ist ein Hauptwort
const klein1=t=>/^(Sonne|Regen|Ruhe|Schnee|Wind|Sturm|Nebel|Wolken)/.test(t)?t:t[0].toLowerCase()+t.slice(1);
// bis: höchste Lawinenstufe, bei der die App diese Tour noch vorschlägt
// Harte Regeln: was hier false ist, schlägt die App nie von selbst vor. Nur offizielle Touren, amtliche Sperren und Wildruhezonen gelten immer
function planbar(a,d){ if(a.art=='drin') return true; if(!offi(a)||a.id=='eis'||a.id=='schneeschuh'||a.zone) return false; if(a.nurAuto&&!auto()) return false; const s=lstufe(a);
  if(nurFrueh(a.id,d)&&!wach(d)) return false;
  if(PLAN[a.id]&&!plan(a.id,d,null).ok) return false; // die Zeit reicht an diesem Tag nicht
  if(bahnSteht(a,d)) return false;
  if(s>=4||a.bis&&s>a.bis) return false; if(a.frei){ if(lAlt()||!s||steigt(a,d)||!ortOk(a,d)) return false; const w=tagw(a.wx,d); if(a.g=='gipfel'&&(!w||w.cloud>60||w.gust>45||w.snow>=2)) return false; } // Bergtouren ohne Tafeln nur mit Bulletin und bei gutem Wetter
  if(mitSchuh(a)&&!eigen()&&!['mutta','spl','sbe','mark','chw'].includes(a.leih)) return false; return true; }

/* ---------- Vorschlag ---------- */
function punkte(a,d){
  const w=tagw(a.wx,d); let p={dreib:4.3,pradasch:4.2,sanb:4.1,libi:4.4,avers:4.2,tanatzfrueh:4.1,rhein:3.7,panell:3.5,furestin:3.8,eravedra:3.9,sporz:3.4,spundis:3.3,roggi:3.4,tenna:3,feldisrund:3.8,sarnrund:3.8,glaserrund:3.6,tguma:3.8,guggernuell:3.8,darlux:3.9,grosshorn:4.4,huereli:4,grimsla:3.9,hoejabuel:3.7,boedagrat:3.6,rappalohn:4,zwoelfi:4.1,chlin:3.7,praezer:3.9,juferalp:3.1,sufersee:3.3,dorfwald:2.4,faller:3.6,dumagns:3.3,meltger:3.5,glaser:3.8,suossa:3.3,schams:3.4,bergalga:3.4,juf:3,tanatz:2.8,cap:3.3,dorftag:.3,wald:2.6,kehren:2.7,niemet:3,lavenzug:2.7,bad:2.4,schlitten:2.1}[a.id]??1;
  if(a.lang&&d=='2026-12-31') p-=.6;
  const ruhetag=[1,2].includes(wtag(d)); if(a.id=='schlitten'&&typ(d)=='wk') p-=1.2; if(a.id=='wald'&&ruhetag) p-=1; if(a.id=='bad'&&d=='2026-12-31') p-=.6;
  if(!w) return p; const s=1-w.cloud/100;
  if(a.art=='offen') p+=(a.lang?6:a.id=='bergalga'?5:4)*s-Math.max(0,w.gust-28)/(a.id=='bergalga'?4:5)-w.snow*.5-w.rain*.8-Math.max(0,-14-w.feel)*.25;
  if(a.art=='wald') p+=1.2*s+Math.min(w.snow,4)*.5-w.rain*.7-Math.max(0,w.gust-50)/6;
  if(a.art=='schnee') p+=1.5*s+Math.min(w.snow24,6)*.25-w.rain-Math.max(0,w.gust-45)/8;
  if(a.art=='drin') p+=3*(1-s)+Math.min(w.rain+w.snow,5)*.35+Math.max(0,w.gust-45)/15;
  if(a.art!='drin'){ const n=neu48(a.wx,d); if(steigt(a,d)) p-=a.art=='offen'||mitSchuh(a)?3:1;
    if(mitSchuh(a)&&!eigen()&&d=='2027-01-01') p-=1; // am Neujahrstag ist offen, ob der Verleih da ist
    if(mitSchuh(a)) p+=w.depth<.25?-5:Math.min(n,20)*.05; else p-=Math.min(Math.max(0,n-5),40)*.06; // frischer Schnee: gut für Schneeschuhe, Winterwege sind dann noch nicht gespurt
    if(a.id=='schlitten'&&w.depth<.2) p-=3; }
  if(lstufe(a)>=3&&!lAlt()) p-=(a.st30||0)*.12+(a.id=='meltger'?1:0); // bei Stufe 3 gewinnt das flachere Gelände
  // Bergtouren nur bei gutem Wetter von selbst einplanen
  if(a.g=='gipfel') p-=Math.max(0,w.cloud-40)/12+Math.min(w.snow24,20)*.6;
  return p;
}
const nah=(d,n)=>TAGE[TAGE.indexOf(d)+n], weg=id=>WEGE.find(w=>w.id==id);
let vm={};
function verteile(){ const k=JSON.stringify([jetzt().tag,LS.get('pin',{}),LS.get('gemerkt',{}),W?.stand,L?.stand,lAlt(),auto(),LS.get('fruehT',{}),eigen(),LS.get('steht',{}),LS.get('termin',{})]); if(vm.k!=k) vm={k,r:verteile1()}; return vm.r; }
function verteile1(){
  const voll=TAGE.slice(1,6), pin={...LS.get('pin',{})}, j=jetzt().tag, H=WEGE.filter(w=>w.haupt), gemerkt=LS.get('gemerkt',{});
  voll.forEach(d=>{ if(d<=j&&gemerkt[d]&&!pin[d]&&weg(gemerkt[d])&&(d<j||jetzt().min>=960||planbar(weg(gemerkt[d]),d))) pin[d]=gemerkt[d] });
  const frei=voll.filter(d=>!pin[d]), da=new Set(Object.values(pin)), grp=new Set([...da].map(x=>weg(x)?.grp).filter(Boolean)); let best=-1e9,erg={};
  // Der Vorschlag für morgen springt nicht wegen Kleinigkeiten um. Der Avers-Tag am 28.12. ist mit dem Nutzer abgesprochen
  const zul=LS.get('zuletzt',{'2026-12-28':{id:'avers'}}), mo=nah(j,1);
  const P=Object.fromEntries(frei.map(d=>[d,Object.fromEntries(H.map(a=>[a.id,punkte(a,d)+(zul[d]?.id==a.id?1:0)]))]));
  // je Tag nur die besten durchspielen, dazu immer drei kürzere, sonst rechnet ein Handy zu lange
  const C=Object.fromEntries(frei.map(d=>{ const x=H.filter(a=>(a.mehrfach||!da.has(a.id))&&!(a.grp&&grp.has(a.grp))&&planbar(a,d)).sort((a,b)=>P[d][b.id]-P[d][a.id]); return [d,x.filter((a,i)=>i<6||a.mehrfach||mitSchuh(a)&&x.filter(mitSchuh).indexOf(a)<4||!a.lang&&x.filter(b=>!b.lang).indexOf(a)<3)]; })), schuhDa=[...da].some(x=>weg(x)&&mitSchuh(weg(x)));
  const rest=frei.map((_,i)=>frei.slice(i).reduce((p,d)=>p+Math.max(0,...C[d].map(a=>P[d][a.id])),2.5)); // mehr ist ab hier nicht zu holen
  (function geh(i,ges,m){ if(i<frei.length&&ges+rest[i]<=best) return; if(i==frei.length){ if(ges>best){best=ges;erg={...m}} return }
    const d=frei[i],vor=m[nah(d,-1)]||pin[nah(d,-1)],nach=pin[nah(d,1)],mg=Object.values(m);
    for(const a of C[d]){ if(mg.includes(a.id)&&!a.mehrfach||a.grp&&mg.some(x=>weg(x).grp==a.grp)) continue;
      const v=weg(vor)?.lang, n=weg(nach)?.lang, hart=a.lang?(v?1:0)+(n?1:0)+(v&&(n||weg(m[nah(d,-2)]||pin[nah(d,-2)])?.lang)?4:0):0; m[d]=a.id; const neu=mitSchuh(a)&&!schuhDa&&!mg.some(x=>mitSchuh(weg(x)))?Math.max(0,Math.min(2.5,(P[d][a.id]-3)*.4)):0; geh(i+1,ges+P[d][a.id]-hart+neu,m); // einmal Schneeschuhe gehört zur Reise, wenn der Tag passt
      delete m[d]; } })(0,0,{});
  const r={...pin,...erg}; if(voll.includes(j)&&r[j]&&W&&!gemerkt[j]) LS.set('gemerkt',{...gemerkt,[j]:r[j]});
  if(mo&&r[mo]&&W&&zul[mo]?.id!=r[mo]) LS.set('zuletzt',{...zul,[mo]:{id:r[mo],von:zul[mo]?.id}});
  return r;
}
// Zweite Empfehlung je Tag: anderes Tal, kürzer oder im Schutz, nie an derselben Bahn, möglichst keine Tour, die an einem anderen Tag oben steht
const BAHN={pradasch:'prad',grattguma:'sarn',tanatz:'tan',tanatzfrueh:'tan',rodel:'tan',guggernuell:'tan',dreib:'mutta',fulhorn:'mutta',feldisrund:'mutta',sarnrund:'sarn',tguma:'sarn',darlux:'darlux',spundis:'bram',eravedra:'roth'};
const TAL={av:'Avers',fe:'Val Ferrera',sch:'Schams',rh:'Rheinwald',dr:'Domleschg',sb:'San Bernardino',br:'Chur',lz:'Lenzerheide',sv:'Oberhalbstein',sf:'Safiental',gl:'Heinzenberg',al:'Albulatal',ju:'Julier'}, tal=a=>a.reg=='in'?'fe':a.reg||(['inn','aus'].includes(a.ort)?'fe':a.ort=='and'?'sch':'av');
const rau=(a,d)=>{const w=tagw(a.wx,d);return !!w&&(w.gust>=40||w.cloud>=75||w.snow>=2)};
function anders(t,a,d){ if(a.id==t.id||a.grp&&a.grp==t.grp||BAHN[a.id]&&BAHN[a.id]==BAHN[t.id]) return '';
  if(t.art=='offen'&&rau(t,d)&&a.art!='offen') return a.art=='drin'?'Drinnen, falls es oben zu rau ist.':'Im Wald, falls es oben zu rau ist.';
  if(tal(a)!=tal(t)) return `Anderes Tal: ${TAL[tal(a)]} statt ${TAL[tal(t)]}.`;
  if(t.lang&&!a.lang) return `Kürzer: ${a.zeit} statt ${t.zeit}.`;
  return t.art=='drin'&&a.art=='drin'&&a.ort!=t.ort?'Auch bei jedem Wetter möglich.':''; }
const geht=(a,d)=>{ if(!PLAN[a.id]) return a.art=='drin'; const n=jetzt(),p=plan(a.id,d),b=p.S.find(x=>x.z); return p.ok&&(d!=n.tag||a.art=='drin'&&a.ort=='inn'||!!b&&zuMin(b.z)>=n.min); };
let am={};
function alternativen(){ const V=verteile(), n=jetzt(), k=JSON.stringify([vm.k,n.tag,n.min/10|0]); if(am.k==k) return am.r; const r={}, oben=Object.values(V);
  for(const d of TAGE.slice(1,6)){ const t=weg(V[d]); if(!t) continue; const weit=Object.values(r).map(x=>x.id);
    const X=WEGE.filter(a=>a.id!='kino'&&a.id!=t.id&&planbar(a,d)).map(a=>{const g=anders(t,a,d); return {id:a.id,g,p:punkte(a,d)+(a.haupt?1:0)-(oben.includes(a.id)?4:0)-(weit.includes(a.id)?2:0)-(a.lang&&weg(V[nah(d,-1)])?.lang?.5:0)-(g?0:50)-(geht(a,d)?0:100)}}).sort((x,y)=>y.p-x.p);
    if(X[0]) r[d]={id:X[0].id,g:X[0].g||'Passt heute auch.'}; }
  am={k,r}; return r; }
const zweite=d=>d==TAGE[6]?{id:'bad',g:'Liegt auf dem Heimweg und geht bei jedem Wetter.'}:alternativen()[d];
function warum(a,d){ const w=tagw(a.wx,d); if(!w) return 'Ohne Wetterdaten ist das der ruhigste Standardplan.';
  const ort={juf:'auf 2000 m',tan:'oben',inn:'im Dorf',and:'in Andeer',mat:'am Libi-See',rhw:'im Rheinwald',drb:'am Dreibündenstein',sbe:'auf dem Pass',sbd:'in San Bernardino',lzh:'um die Lenzerheide',sav:'über Parsonz',saf:'zwischen Heinzenberg und Safiental',dar:'am Piz Darlux',gug:'am Julier'}[a.wx], t=[], n=neu48(a.wx,d), s=lstufe(a);
  t.push(w.cloud<35?`klarer Himmel ${ort}`:w.cloud<70?`Sonne und Wolken ${ort}`:`dichte Wolken ${ort}`);
  if(w.snow>=.5) t.push(`${R(w.snow)||1} cm Neuschnee tagsüber`); if(w.rain>=1) t.push(`${R(w.rain)} mm Regen`);
  t.push(w.gust<30?'wenig Wind':`Böen bis ${R(w.gust)} km/h`);
  if(a.art!='drin'){ t.push(`gefühlt bis ${T(w.feel)}`); if(w.depth>=.1&&a.wx!='juf') t.push(`laut Modell rund ${Math.round(w.depth*10)*10} cm Schnee`);
    if(steigt(a,d)) t.push(`mit ${R(n)} cm Neuschnee in zwei Tagen kann die Lawinengefahr steigen`);
    t.push(!s||lAlt()?'Lawinenstufe gerade unbekannt':(lGilt(d)?`Lawinenstufe ${s}`:`Lawinenstufe zuletzt ${s}, für ${WTL[wtag(d)]} noch offen`)+(!offi(a)?', nicht bestätigt':a.frei?', offizielle Route ohne Tafeln':', offizieller Weg')); }
  else if(!lAlt()&&L.stufe>=4) t.unshift(`Lawinenstufe ${L.stufe} im Avers`);
  const x=t.join(', '); return x[0].toUpperCase()+x.slice(1)+'.'; }
const FOLGE=['and','aus','inn','cro','cre','pue','jup','juf'];
function bus(v,n,ab,d){ const r=FOLGE.indexOf(n)>FOLGE.indexOf(v)?'up':'down'; return BUS[typ(d)][r].find(t=>!t.r&&t[v]&&t[n]&&t[v]>=ab); }
// Bus zu den Tagestouren, je Reisetag abgefragt. Mit Auto gilt auch an Feiertagen der frühe Ablauf.
const ziel=(k,ab,d)=>ZIELE[d][k]?.find(x=>x[0]>=ab), dz=(d,m=auto())=>m&&typ(d)=='so'?'2026-12-28':d;
// Touren mit nurAuto zeigen ihren Ablauf immer mit dem Auto, auch wenn der Schalter auf Postauto steht
const mitAuto=id=>auto()||!!weg(id)?.nurAuto;
// Frühstück gibt es ab 08:00, darum startet jeder Tag frühestens um 08:45. Früh los geht nur, wenn es für diesen Tag gewählt ist (br.fruehT, der alte Schalter br.spaet zählt nicht mehr)
const AB='08:45', wach=d=>!!LS.get('fruehT',{})[d], frueh=d=>wach(d)&&typ(dz(d))=='wk'?1:0, setzFrueh=(d,v)=>LS.set('fruehT',{...LS.get('fruehT',{}),[d]:v});
// Diese Touren reichen nach dem Frühstück nicht mehr bis vor die Dämmerung, erst mit dem Auto, dann mit dem Bus. tools/test_auto.py rechnet die Autoliste nach
const FRUEHA=['wissberg','maerc','wenglis','surgonda','chilchalp'];
const nurFrueh=(id,d)=>mitAuto(id)?FRUEHA.includes(id):(['dreib','pradasch','sanb','rhein','rappa','suretta','guggernuell','darlux','sascel','wissberg','maerc','tscheisch','piot','piotue','wannagrat','valserberg','wenglis','safierberg','mittaghorn','praezer','schluechtli','fulhorn'].includes(id)||id=='libi'&&typ(d)=='so');
const fruehText=(id,d)=>(z=>!z?'':mitAuto(id)&&nurFrueh(id,d)?`Startet vor dem Frühstück, um ${z}. Danach reicht das Tageslicht nicht`:z<'08:00'?`Startet vor dem Frühstück, um ${z}`:`Startet um ${z}, das Frühstück ab 8 Uhr wird knapp`)(start(id,d));
// Bus verpasst: der Rest des Tages verschiebt sich. so = späte Variante des Plans, z = frühestens ab
const versatz=(id,d)=>{ const v=LS.get('versatz',{}); return v.d==d&&v.id==id?v:null };
const schritte=(id,d,v=versatz(id,d))=>{ const f=!v?.so&&(wach(d)||nurFrueh(id,d)), m=mitAuto(id), so=typ(dz(d,m))=='so'; return PLAN[m&&(!f||id=='glaser')&&PLAN[id+'Au']?id+'Au':so&&PLAN[id+'Ft']?id+'Ft':v?.so||f&&so?PLAN[id+'So']?id+'So':id:f?id:PLAN[id+'Sp']?id+'Sp':PLAN[id+'So']?id+'So':id=='wald'&&[1,2].includes(wtag(d))?'waldRuhetag':id]||[]; };
const start=(id,d)=>schritte(id,d).length?plan(id,d).S.find(x=>x.z)?.z:undefined;
const plus=(z,m)=>uhr(Math.min(1439,zuMin(z)+m));
const fahr=(s,ab,D)=>{ if(s.bus){ const b=bus(s.bus[0],s.bus[1],ab,D); return b&&[b[s.bus[0]],b[s.bus[1]],s.bus[0],s.bus[1]] } const [o,h]=s.ziel[0].split('_'),z=ziel(s.ziel[0],ab,D); return z&&[z[0],z[1],...(h=='hin'?['inn',o]:[o,'inn'])] };
// Auto: Minuten aus dem Routendienst (tools/auto.py), im Tal zwischen zwei Haltestellen die Differenz
const autoMin=(a,b)=>{ const m=AUTOZEIT.min; return a=='inn'?m[b]:b=='inn'?m[a]:Math.abs(m[a]-m[b]) };
// Einfache Fahrt von der Alpenrose zum Startpunkt, in Minuten. bus:null = an dem Tag fährt nichts. Ab Haus: null
const NAH={kino:'thu',zillis:'zil'};
function anfahrt(a,d){ const e=!NAH[a.id]&&schritte(a.id,d).find(s=>s.bus||s.ziel), o=NAH[a.id]?NAH[a.id]:e?(e.bus?e.bus[1]:e.ziel[0].split('_')[0]):({Andeer:'and',Mathon:'mat','Splügen':'spl'})[a.ort]||a.ort; if(!o||o=='inn'||AUTOZEIT.min[o]==null) return null;
  const t=e||(['and','aus','cro','cre','pue','jup','juf'].includes(o)?{bus:['inn',o,AB]}:{ziel:[o+'_hin',a.id=='kino'?'18:00':AB]}), soll=(t.bus?.[2]||t.ziel[1]), los1=wach(d)||nurFrueh(a.id,d)?'06:00':AB, f=a.nurAuto?null:fahr(t,soll<los1?los1:soll,d);
  return {o,bahn:o!='spu'&&!!BAHN[a.id]&&BAHN[a.id]!='roth',auto:autoMin('inn',o),bus:f?zuMin(f[1])-zuMin(f[0]):null,f}; }
// Schritte mit Uhrzeit. ok=false: mit dem späteren Bus reicht der Tag nicht (Rückfahrt, Dunkelheit oder Umkehrzeit)
function plan(id,d,v=versatz(id,d)){ if(mitAuto(id)) return planAuto(id,d);
  const D=d,S=[]; let an='06:00',erst=1,dt=0,ok=true; const los1=wach(d)||nurFrueh(id,d)?'06:00':AB;
  for(const s of schritte(id,d,v)){
    if(s.bus||s.ziel){ const soll=plus(s.bus?s.bus[2]:s.ziel[1],dt),ab=erst&&soll<los1?los1:soll>an?soll:an; let f=fahr(s,ab,D);
      if(erst&&v?.z&&f&&f[0]<v.z){ const g=fahr(s,v.z,D); if(g) dt=zuMin(g[1])-zuMin(f[1]); f=g }
      if(!f){ ok=false; const [x,y]=s.bus||(s.ziel[0].endsWith('hin')?['inn',s.ziel[0].split('_')[0]]:[s.ziel[0].split('_')[0],'inn']); S.push({z:'',t:`Kein Bus mehr von ${ORT[x]} nach ${ORT[y]}. Schau im SBB-Fahrplan.`}); continue }
      const [los,ank,,nach]=f; an=ank;
      S.push({z:los,ank:an,erst,s,bus:1,t:`Postauto nach <b>${ORT[nach]}</b>, an ${ank}${s.ziel?/^fed/.test(s.ziel[0])?', mehrmals umsteigen, das letzte grosse Stück mit der Seilbahn':/^spu/.test(s.ziel[0])?', mehrmals umsteigen, zuletzt mit der Bahn ab Chur':/^(prd|fur|era|spo|rog|ten|dum|gla|mel|sar|bgn|dal|tem)/.test(s.ziel[0])?', mit Umsteigen':', einmal umsteigen':''}${s.dazu?`<br><span class="leise">${s.dazu}</span>`:''}`}); erst=0 }
    else { const rel=s[0][0]=='+',z0=rel?plus(an,+s[0].slice(1)):plus(s[0],dt),z=z0<an?an:z0; if(z0<an||s[2]&&zuMin(z)<zuMin(an)+s[2]) ok=false; an=z; // s[2]: so viele Minuten braucht es seit dem Schritt davor
      if(dt&&(zuMin(z)>990&&(rel||zuMin(s[0])<=990)||[...s[1].matchAll(/um (\d{1,2})(?:[:.](\d\d)| Uhr)/g)].some(m=>+m[1]*60+ +(m[2]||0)<zuMin(z)+15))) ok=false;
      S.push({z,t:s[1]}) } }
  return {S,ok}; }
/* Mit dem Auto. Zwei Arten: Steht an jedem festen Schritt eine Dauer (s[2]), zählt nur die Dauer ab der Ankunft.
   Sonst gelten die Abstände des Plans. Wartet der Plan nur auf den ersten Bus nach dem Frühstück (soll bis AB), geht es um AB los und alles rückt mit.
   Ist der Start absichtlich später oder früh für die Sonne, bist du zur selben Zeit am Start wie mit dem Bus.
   Endet die Tour nicht beim Auto, bringt dich der Bus dorthin zurück.
   Umkehrzeit = Grenze minus Rückweg. Die geplante Rückfahrt begrenzt sie nicht, nur Tageslicht, letzte Bahn oder ein fester Termin (spaetestens()).
   Rückweg: Summe der Dauern nach dem Schritt, sonst UMKEHR in src/inhalt.js. u: alte Umkehrzeit -> neue, für Hinweis und «Gut zu wissen» im Blatt */
const HELL='16:15', RESERVE=30, max=(a,b)=>a>b?a:b, fuenf=m=>Math.floor(m/5)*5;
const KEHR=/(Bist du um |[Ss]pätestens um |Kehr um )(\d\d:\d\d|\d\d Uhr)/;
// Fester Punkt am Abend: selbst eingetragen (br.termin), sonst der bekannte aus TERMIN. '' = nichts mehr vor
const termin=d=>LS.get('termin',{})[d]??TERMIN[d]??'';
/* Wann der Rückweg spätestens zu Ende ist, in Minuten. ziel: mit Reserve, hart: ohne. Eine Bahnzeit (bis) enthält ihre Reserve schon.
   heim: Minuten vom Ende des Rückwegs bis nach Innerferrera, bus: letzter Bus zum Auto vor der Dunkelheit */
function spaetestens(d,bis,heim,bus){ const T=termin(d), g=[['licht',zuMin(HELL),RESERVE]]; if(bis) g.push(['bahn',zuMin(bis),0]); if(bus) g.push(['bus',zuMin(bus)-10,0]); if(T) g.push(['termin',zuMin(T)-heim,RESERVE]);
  const x=g.map(q=>q[1]-q[2]), ziel=Math.min(...x); return {ziel,hart:Math.min(...g.map(q=>q[1])),grund:g[x.indexOf(ziel)][0]}; }
// Umkehrzeit bei rueck Minuten Rückweg. an = geplante Ankunft: wird der Tag knapp, schrumpft die Reserve, bis zehn Minuten nach der Ankunft bleiben
const kehrzeit=(g,rueck,an)=>fuenf(Math.max(g.ziel-rueck,an==null?0:Math.min(g.hart-rueck,an+10)));
const ohneBus=t=>t.replace(/ ?Wart auf den Bus oder geh[^.]*\.?/,'').replace(/ ?Ab Mathon fährt der Bus[^.]*\.?/,'').replace(/ ?Früher heim geht um [\d:]+\.?/,'').replace(' an der Haltestelle','').replace(/ ?Ab Lohn fährt nach deinem Bus.*$/,'').replace(/^Bis 31\. Dezember fährt.* Bus\.$/,'');
const mitBus=(a,b,ab,d)=>{ if(FOLGE.includes(a)&&FOLGE.includes(b)){ const x=bus(a,b,ab,d); return x&&[x[a],x[b]] } return ziel(a+'_'+b,ab,d) };
function planAuto(id,d){
  const S=[],u={},P=schritte(id,d,null),fest=P.filter(s=>s[0]&&s[0][0]!='+'),genau=!!fest.length&&fest.every(s=>s[2]), U=UMKEHR[id],los1=wach(d)||nurFrueh(id,d)?'06:00':AB; let an='06:00',wo='inn',dt=0,erst=1,ok=true,vor='',grund='';
  P.forEach((s,i)=>{
    if(s.bus||s.ziel){ const [o,h]=s.bus?[]:s.ziel[0].split('_'), von=s.bus?s.bus[0]:h=='hin'?'inn':o, nach=s.bus?s.bus[1]:h=='hin'?o:'inn', soll=s.bus?s.bus[2]:s.ziel[1]; let los, umweg=0;
      if(!erst&&von!=wo){ const z=nach=='inn'?wo:nach, f=mitBus(von,z,max(an,plus(soll,dt)),d); if(!f){ ok=false; S.push({z:'',t:`Kein Bus mehr von ${ORT[von]} nach ${ORT[z]}. Schau im SBB-Fahrplan.`}); return }
        S.push({z:f[0],ank:f[1],bus:1,s,t:`Postauto nach <b>${ORT[z]}</b>, an ${f[1]}${nach=='inn'?'. Dort steht das Auto':''}`}); an=f[1]; if(nach!='inn') return; an=plus(an,5); umweg=1 }
      const ab=nach=='inn'&&!erst?wo:von, dau=[ab,nach].includes('spu')?75:autoMin(ab,nach);
      if(erst){ los=max(soll,los1); const f=!genau&&fahr(s,soll,dz(d,true)); if(f){ los=!wach(d)&&soll<=AB?AB:max(los1,uhr(Math.max(0,zuMin(f[1])-dau))); dt=zuMin(los)+dau-zuMin(f[1]) } }
      else los=umweg?an:genau?plus(an,Math.min(45,Math.max(0,zuMin(soll)-zuMin(vor||soll)))):max(an,plus(soll,dt));
      an=plus(los,dau); wo=nach; S.push({z:los,ank:an,erst,s,bus:1,t:`Fahren nach <b>${ORT[nach]}</b>, rund ${dau} Minuten${[ab,nach].includes('spu')?' mit Bergbahn und Warten':''}`}); erst=0; return }
    const rel=s[0][0]=='+'; let z=rel?plus(an,+s[0].slice(1)):genau?plus(an,s[2]):plus(s[0],dt), t=ohneBus(s[1]); if(z>='08:15') t=t.replace(/, am Anfang mit Stirnlampe/,'');
    if(!rel) vor=s[0];
    const heimweg=wo=='inn'?0:wo=='spu'?75:autoMin(wo,'inn');
    if(genau&&!rel){ const nach=P.slice(i+1).filter(x=>x[0]&&x[0][0]!='+'), bis=(nach.at(-1)||s)[3], unten=P.slice(i+1).reduce((p,x)=>p+(x[0]?.[0]=='+'?+x[0].slice(1):0),0)||(bis?15:0), g=spaetestens(d,bis,heimweg+unten), rueck=nach.reduce((p,x)=>p+x[2],0), m=t.match(KEHR);
      if(m){ const k=kehrzeit(g,rueck,zuMin(z)); u[m[2]]=uhr(k); grund=g.grund; t=t.replace(m[2],uhr(k)); if(fuenf(g.hart-rueck)<zuMin(z)+10) ok=false } else if(zuMin(z)>g.hart-rueck) ok=false }
    else { if(!rel&&(z<an||s[2]&&zuMin(z)<zuMin(an)+s[2])) ok=false; if(z<an) z=an;
      const m=t.match(KEHR), punkt=/^Umkehren, auch/.test(t);
      if(U&&(m||punkt)){ const g=spaetestens(d,U.bis,heimweg+(U.heim||0)+(U.bis?15:0),U.bus&&BUS[typ(d)].down.filter(x=>x[U.bus[0]]&&x[U.bus[1]]&&x[U.bus[0]]<=HELL).at(-1)?.[U.bus[0]]), k=kehrzeit(g,U.min,rel||punkt?null:zuMin(z)); grund=g.grund;
        if(punkt) z=max(an,uhr(k)); else { u[m[2]]=uhr(k); t=t.replace(m[2],uhr(k)) }
        if(grund=='termin'&&!rel&&!punkt&&fuenf(g.hart-U.min)<zuMin(z)+10) ok=false }
      if(dt>0&&(zuMin(z)>990&&(rel||zuMin(s[0])<=990)||[...t.matchAll(/um (\d{1,2})(?:[:.](\d\d)| Uhr)/g)].some(m=>+m[1]*60+ +(m[2]||0)<zuMin(z)+15))) ok=false }
    an=z; S.push({z,t}); });
  if(termin(d)&&S.at(-1)?.ank>termin(d)) ok=false;
  return {S,ok,u,grund}; }
// Warum die Umkehrzeit so liegt, steht unter dem Ablauf
const GRUND={licht:()=>'Die Umkehrzeit richtet sich nach dem Tageslicht, nicht nach der geplanten Rückfahrt.',bahn:()=>'Die Umkehrzeit richtet sich nach der letzten Bahn, nicht nach der geplanten Rückfahrt.',bus:()=>'Die Umkehrzeit richtet sich nach dem letzten Bus zum Auto, bevor es dunkel wird.',termin:d=>`Die Umkehrzeit richtet sich danach, dass du um ${termin(d)} in Innerferrera sein willst.`};
// «Gut zu wissen» und Hinweis im Blatt nennen dieselben Umkehrzeiten wie der Ablauf
const wissen=(a,d)=>{ const u=PLAN[a.id]&&plan(a.id,d).u||{}, n=Object.values(u); return a.wissen.map(x=>x.replace(KEHR,(q,v,z)=>v+(u[z]||(n.length==1?n[0]:z)))) }; // der frühe Plan nennt eine andere alte Zeit als der Text
const achtung=(a,d)=>{ const u=a.achtung&&PLAN[a.id]&&plan(a.id,d).u; return u?ohneBus(a.achtung).replace(/\d\d:\d\d/g,t=>u[t]||t):a.achtung||'' };
function spaeter(id,d){ const n=uhr(jetzt().min),v=versatz(id,d); for(const o of !v?.so&&frueh(d)&&PLAN[id+'So']?[{so:1,z:n}]:[{so:v?.so,z:n}]){ const p=plan(id,d,o),b=p.S.find(x=>x.erst); if(p.ok&&b?.z>=n) return {...o,ab:b.z} } return null; }
// Letzter normaler Kurs nach dem geplanten Heimweg
function letzter(s,z,d){ let l=null,x=fahr(s,plus(z,1),d); while(x&&(!l||x[0]>l[0])){ l=x; x=fahr(s,plus(x[0],1),d) } return l; }
function ablauf(id,d){
  const {S,ok,grund}=plan(id,d), n=jetzt(), heut=d==n.tag, um=heut?S.reduce((a,x,i)=>x.z&&zuMin(x.z)<=n.min?i:a,-1):-1, m=mitAuto(id), v=!m&&versatz(id,d), ende=S.at(-1), l=!m&&ende?.s&&ende.z?letzter(ende.s,ende.z,d):null;
  return (weg(id)?.nurAuto&&!auto()?'<p class="acht">Diese Tour geht nur mit dem Auto. Die Zeiten hier rechnen damit. Stell unter Live auf Auto um, dann kann die App sie auch vorschlagen.</p>':'')+(ok?'':'<p class="acht">An diesem Tag reicht die Zeit für diese Tour nicht. Wähl einen anderen Tag oder eine kürzere Tour.</p>')+'<ol class="ablauf">'+S.map((x,i)=>{ const nun=i==um&&(i<S.length-1||x.bus&&n.min<zuMin(x.ank)); let q='';
    if(x.erst&&heut&&!m){ if(zuMin(x.z)<n.min&&n.min<zuMin(x.z)+90){ const p=spaeter(id,d); q=p?`<div class="verp">Bus verpasst? Um ${p.ab} fährt der nächste.<button class="knopf" data-spaeter="${p.z}" data-so="${p.so?1:''}">Tag anpassen</button></div>`:'<div class="verp">Bus verpasst? Für diese Tour reicht der Tag dann nicht mehr.<button class="knopf" data-passt>Andere Tour wählen</button></div>' }
      else if(v&&n.min<=zuMin(x.z)) q='<div class="verp">Die Zeiten sind angepasst. Umkehrzeiten gelten weiter.<button class="knopf" data-spaeter="">Zurück zum ersten Plan</button></div>' }
    return `<li class="${nun?'nun':i<=um?'rum':''}"${nun?' aria-current="step"':''}><time>${x.z}</time><div class="${x.bus?'bus':''}">${x.t}${q}</div></li>` }).join('')+(l?`<li class="res"><time>${l[0]}</time><div><b>Letzter normaler Bus</b>, an ${l[1]}</div></li>`:'')+'</ol>'+(grund?`<p class="klein leise" data-grund="${grund}">${GRUND[grund](d)}</p>`:'')+(!m&&ende?.s&&!l?'<p class="klein leise">Der letzte Bus im Plan ist auch der letzte des Tages. Sei eine halbe Stunde früher dort.</p>':''); }

function abend(d){ const id=vorschlag(d);
  const e=weg(id)?.ess, r=TAGE.slice(1,4).includes(d);
  if(r&&e=='and'&&!auto()) return ['Abendessen schon in Andeer',`Die Beiz der Post kocht dort durchgehend von 11 bis 21 Uhr. ${d=='2026-12-30'?'Die Alpenrose schliesst heute um 18 Uhr.':'Die Alpenrose hat heute Ruhetag.'}`];
  if(r&&e=='spl') return ['Warm essen in Splügen',`${d=='2026-12-30'?'Die Alpenrose schliesst heute um 18 Uhr, kurz nach deiner Rückkehr.':'Die Alpenrose hat heute Ruhetag.'} Iss am Nachmittag in Splügen, bevor du fährst.`];
  if(d=='2026-12-30'&&(id=='bad'||id=='tanatz')) return ['Warm essen unterwegs','Die Alpenrose schliesst heute um 18 Uhr, kurz nach deiner Rückkehr. '+(id=='bad'?'Darum isst du schon in Andeer.':'Iss darum in Splügen, bevor du fährst.')];
  return ABEND[d]; }
const vorschlag=d=>d==TAGE[0]?'anreise':d==TAGE[6]?'abreise':verteile()[d];

/* ---------- Hilfen der Ansichten ---------- */
const tel=(k,t)=>`<a class="knopf" href="tel:${TEL[k]}">${t}</a>`;
function mond(d){const t=(Date.parse(d+'T20:00Z')-Date.parse('2000-01-06T18:14Z'))/864e5/29.530588%1;return {p:R((1-Math.cos(2*Math.PI*t))*50),ab:t>.5}}
function himmel(d){const w=tagw('inn',d,20,23),m=mond(d);return w?(w.cloud<40?'Heute Nacht wird es klar. ':w.cloud<75?'Der Himmel reisst heute vielleicht auf. ':'Heute verdecken wohl Wolken die Sterne. Geh trotzdem kurz hinaus. ')+`Der Mond ist zu ${m.p} % beleuchtet und geht erst spät auf. `:''}
const leihText=a=>eigen()?'Nimm deine Schneeschuhe mit.':LEIHE[a.leih][0];
const mitSchuh=a=>a.ger.includes('schuhe'), leihTel=a=>{const k=LEIHE[a.leih][2];return tel(k,(VERLEIH.find(v=>v[1]==k)[0].split(',')[0])+' anrufen')};
const kurzN=a=>a.name.replace(/^Gipfel: /,'').split(', ')[0];
function offen(e,d){ if(e.extra?.[d]) return ['offen','ab 19 Uhr']; if(e.auf=='tag') return ['offen',e.zeit?`offen, ${e.zeit}`:'offen, Küche erfragen']; if(e.auf=='?') return ['','anrufen, ob offen']; const x=e.auf[wtag(d)]; if(!x) return ['zu','Ruhetag']; if(x=='?') return ['','anrufen, ob offen']; const z=v=>String(v).replace('.5','.30'); return ['offen',`${z(x[0])} bis ${z(x[1])} Uhr`]; }
const KL={bach:'Bergbach',wind:'Wind am Grat',feuer:'Ofenfeuer'};
const LW=['','gering','mässig','erheblich','gross','sehr gross'];
let taf={};
async function tafel(){
  const k=S.halt,N={inn:'Ferrera, Innerferrera',jup:'Avers, Juppa',juf:'Avers, Juf',and:'Andeer, posta'}; let o;
  try{ const r=await hol(`https://transport.opendata.ch/v1/stationboard?station=${encodeURIComponent(N[k])}&limit=7`);
    o=r.stationboard.map(s=>`<li><time>${esc(s.stop.departure.slice(11,16))}</time><div>${esc(s.to)}${/^RUB/.test(s.category)?' <span class="leise">(Rufbus, anmelden)</span>':''}${s.stop.delay>0?` <span class="zu">+${+s.stop.delay} min</span>`:''}</div></li>`).join(''); if(!o) throw 0; o=`<ol class="ablauf" style="margin:0">${o}</ol>`;
  }catch{ const n=jetzt(),d=TAGE.includes(n.tag)?n.tag:TAGE[0],l=[...BUS[typ(d)].up.map(t=>[t,'Juf']),...BUS[typ(d)].down.map(t=>[t,'Andeer'])].filter(([t,z])=>t[k]&&t[k]>=uhr(d==n.tag?n.min:0)&&!(k=='juf'&&z=='Juf')&&!(k=='and'&&z=='Andeer')).sort((a,b)=>a[0][k]<b[0][k]?-1:1).slice(0,7);
    o=`<p class="leise">Ohne Netz: gespeicherter Fahrplan für ${lang(d)}.</p><ol class="ablauf" style="margin:0">${l.map(([t,z])=>`<li><time>${t[k]}</time><div>${t.r?'Rufbus, anmelden':'Richtung '+z}</div></li>`).join('')||'<li><time></time><div>Heute fährt nichts mehr.</div></li>'}</ol>`; }
  taf[k]=o; if(S.tab=='live'&&S.halt==k&&$('#tafel')) $('#tafel').innerHTML=o;
}


/* ---------- 3D-Karte ---------- */
const kann3d=(()=>{let x;return ()=>x??=(()=>{if(Q.has('flach')||!location.protocol.startsWith('http'))return false;try{const g=document.createElement('canvas').getContext('webgl2');g?.getExtension('WEBGL_lose_context')?.loseContext();return !!g}catch{return false}})()})();
const hat3d=id=>!!(HALTE[id]||weg(id)?.gpx);
// Ziele ohne Route zeigen ein Foto des Ortes statt nur Gelände
const vorBild=a=>{ const o=a.art=='drin'&&(HALTE[a.id]||[]).map(k=>ORTE[k]).find(o=>o.f||o.b); return o?(o.f?`karte/fotos/${o.f}.jpg`:esc(o.b)):`karte/vorschau/${a.id}.jpg`; };
const poster=(a,blatt)=>hat3d(a.id)?`<button class="poster" ${kann3d()?`data-berg="tour:${a.id}"`:`data-weg="${a.id}"`} aria-label="${a.name}${kann3d()?' in 3D ansehen':''}"><img src="${vorBild(a)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='karte/vorschau/${a.id}.jpg'">${kann3d()&&!blatt?'<span>In 3D ansehen</span>':''}</button>`:'';
const route=p=>`https://www.google.com/maps/dir/?api=1&destination=${p[0]},${p[1]}`;
const esBild=e=>e.bild?`<img class="esb" src="${e.bild}" alt="${e.name}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:e.f?`<img class="esb" src="karte/fotos/${e.f}.jpg" alt="${esc(FOTO[e.f].t)}" loading="lazy" onerror="this.remove()">`:'';
const nachweis=()=>`<details><summary>Bilder und Karten: wer sie gemacht hat</summary><p class="klein">Schneebild vom 16.12.2026: enthält veränderte Copernicus-Sentinel-Daten 2026. Gelände: Mapterhorn, swisstopo. Karten: swisstopo, BAFU. Wegenetz: swisstopo, ASTRA. Orte und kleine Wege: © OpenStreetMap-Mitwirkende. Bilder der Gasthäuser kommen direkt von deren Websites. 3D-Karte: MapLibre.</p><ul class="punkte klein">${Object.values(FOTO).map(f=>`<li><a href="${esc(f.q)}" target="_blank" rel="noopener">${esc(f.t)}</a>: ${esc(f.a)}, ${f.lu?`<a href="${esc(f.lu)}" target="_blank" rel="noopener">${esc(f.l)}</a>`:esc(f.l)}, verkleinert</li>`).join('')}</ul></details>`;
async function berg(was){ if($('#berg').open&&!window.bergKarte) return; const v=bergEintrag(was); auf(v); const stand=oben().stand; try{ const k=await import('./karte/karte.js'); if(!oben()||bergName(oben())!=was) return; nur('berg'); k.oeffne(was,stand) }catch(e){ console.warn(e); schliesse('berg'); const id=v.id; if(v.art=='tour'&&weg(id)?.gpx){ wegblatt(id); const p=$('#blatt .poster'); if(p){p.outerHTML='<p class="leise">Die 3D-Karte lädt gerade nicht. Hier ist die flache Karte.</p>'+karte(TOUR[weg(id).gpx]?.w||GPX[weg(id).gpx]);lagenAn(weg(id))} } else zeig({...v,sicht:undefined},'<h1>Kein Netz für die 3D-Karte</h1><p>Lade die Karten im WLAN einmal aufs Handy, der Knopf steht unter Touren. Dann gehen sie auch ohne Netz.</p>') } }
/* Kacheln rund um die Spuren in den Speicher legen, den auch sw.js liest */
const KSP='bergruhe-karten-1';
function kacheln(){ const u=new Set(['karte/karte.js','karte/netz-1.json','karte/maplibre-gl.mjs','karte/maplibre-gl-worker.mjs','karte/maplibre-gl.css']), xy=(a,o,z)=>{const n=2**z,r=a*Math.PI/180;return [Math.floor((o+180)/360*n),Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n)]};
  for(let z=10;z<=13;z++){const [a,b]=xy(46.84,9.16,z),[c,d]=xy(46.38,9.66,z);for(let i=a;i<=c;i++)for(let j=b;j<=d;j++)u.add(`karte/schnee/${z}/${i}/${j}.jpg`)}
  for(const z of [10,11]){const [a,b]=xy(46.90,9.05,z),[c,d]=xy(46.15,10,z);for(let i=a;i<=c;i++)for(let j=b;j<=d;j++)u.add(`karte/weit/${z}/${i}/${j}.jpg`)}
  Object.keys(FOTO).forEach(k=>u.add(`karte/fotos/${k}.jpg`)); WEGE.filter(a=>hat3d(a.id)).forEach(a=>u.add(`karte/vorschau/${a.id}.jpg`));
  const D='https://tiles.mapterhorn.com/',G='https://wmts.geo.admin.ch/1.0.0/'; for(let z=5;z<=12;z++){const [a,b]=xy(z<12?47.05:46.93,z<12?8.8:9.1,z),[c,d]=xy(z<12?46.05:46.32,z<12?10.2:9.84,z);for(let i=a;i<=c;i++)for(let j=b;j<=d;j++)u.add(`${D}${z}/${i}/${j}.webp`)}
  const lage=(e,k,x)=>u.add(`${G}${e}/default/current/3857/${k}.${x}`);
  // Ganzes Gebiet, nicht nur Streifen um die Touren. Grenzen und Messung: daten/netz.md
  for(const [w,s,o,n] of GEBIET) for(let z=10;z<=15;z++){ const [a,b]=xy(n,w,z),[c,d]=xy(s,o,z); for(let i=a;i<=c;i++) for(let j=b;j<=d;j++){ const k=`${z}/${i}/${j}`; lage('ch.swisstopo.pixelkarte-farbe-winter',k,'jpeg'); if(z<15){ lage(EB.hang,k,'png'); lage(EB.wild,k,'png') } if(z==13) u.add(`${D}${k}.webp`) } }
  WEGE.filter(a=>a.gpx).forEach(a=>(TOUR[a.gpx]?.w||GPX[a.gpx]).forEach(([p,q])=>{ for(const z of [13,14,15]) for(const [e,f] of [[0,0],[.004,0],[-.004,0],[0,.006],[0,-.006]]){ const k=`${z}/${xy(p+e,q+f,z).join('/')}`; lage('ch.swisstopo.pixelkarte-farbe-winter',k,'jpeg') } }));
  return [...u]; }
const GEBIET=[[9.38,46.38,9.67,46.57],[9.15,46.49,9.42,46.61],[9.14,46.43,9.25,46.55],[9.34,46.55,9.53,46.69],[9.42,46.76,9.57,46.84],[9.51,46.675,9.61,46.77],[9.53,46.575,9.62,46.64],[9.29,46.72,9.38,46.785],[9.3,46.655,9.41,46.71],[9.34,46.705,9.41,46.74],[9.76,46.61,9.82,46.64],[9.725,46.465,9.785,46.515]], KARTENV=7;
const kartenDa=()=>LS.get('karten',0)&&LS.get('kartenV',1)>=KARTENV;
const ladText=()=>{ const t=LS.get('kartenP',0); return laedt?['Laden anhalten','Lädt.']:kartenDa()?['Karten neu prüfen','Das ganze Gebiet ist gespeichert und geht ohne Netz.']:t?['Karten weiter laden',`${t} % sind da. Es geht dort weiter, wo du angehalten hast.`]:LS.get('karten',0)?['Neues Kartenpaket laden','Neu ist das ganze Gebiet mit allen Wegen und den Schneeschuhtouren. Bis zu 150 MB, was schon da ist, bleibt. Am besten im WLAN.']:['Karten aufs Handy laden','Ganzes Gebiet: Avers, Val Ferrera, Schams, Rheinwald, Dreibündenstein, San Bernardino. Rund 150 MB und sechs Minuten, am besten im WLAN.']; };
const ladZeile=()=>`<button class="zeile" data-speichern>${I('laed')}<span><b class="ladt">${ladText()[0]}</b><small class="ladmsg" role="status">${ladText()[1]}</small></span>${I('rechts')}</button>`;
let laedt=0, halten=0;
async function speichern(){ if(!('caches' in window)) return; if(laedt){ halten=1; return } laedt=1; halten=0; const sag=(t,k)=>{ document.querySelectorAll('.ladmsg').forEach(e=>e.textContent=t); document.querySelectorAll('.ladt').forEach(e=>e.textContent=k||ladText()[0]) }; sag('Prüfe, was schon da ist.');
  navigator.storage?.persist?.(); let wach; try{ wach=await navigator.wakeLock?.request('screen') }catch{}
  let weg=0,by=0,f=0,n=1,voll=0,sperr=0,slot=0; const takt=async()=>{ slot=Math.max(slot+65,Date.now()); await new Promise(r=>setTimeout(r,slot-Date.now())) }; // geo.admin.ch erlaubt 1200 Anfragen je Minute, hier sind es höchstens 920
  try{ const c=await caches.open(KSP), da=new Set((await c.keys()).map(r=>r.url)), alle=kacheln(), l=alle.filter(u=>/\/(berg\.js|maplibre[^/]*)$/.test(u)||!da.has(new URL(u,location.href).href)); n=alle.length; f=n-l.length; const stand=()=>sag(`${Math.floor(f/n*100)} % geladen, ${R(by/1e6)} MB neu. Lass die App offen.`); stand();
    await Promise.all(Array.from({length:8},async()=>{ while(l.length&&!halten&&!voll&&!sperr){ const u=l.pop(), g=u.includes('geo.admin.ch'); try{ if(g) await takt(); let r=await fetch(u,{signal:AbortSignal.timeout(25000)}); if(r.status==429){ slot=Date.now()+30000; await takt(); r=await fetch(u) } if(r.status==403&&g) sperr=1;
        if(r.ok){ const k=r.clone(); by+=(await r.arrayBuffer()).byteLength; try{ await c.put(u,k); f++ }catch{ voll=1; weg++ } } else if(r.status==404&&!g) f++; else weg++; }catch{ weg++ } if((f+weg)%12==0) stand(); if(weg>60&&!navigator.onLine) halten=1; } })); weg+=l.length;
  }catch{ weg=weg||1 } wach?.release?.(); laedt=0;
  if(!weg){ LS.set('karten',Date.now()); LS.set('kartenV',KARTENV); LS.set('kartenP',0); sag('Fertig. Das ganze Gebiet geht jetzt auch ohne Netz.') }
  else { LS.set('kartenP',Math.floor(f/n*100)); sag(voll?'Der Speicher des Handys reicht nicht. Mach Platz und tipp noch einmal.':sperr?'Der Kartendienst macht gerade Pause. Versuch es in einer Stunde noch einmal.':halten?`Angehalten bei ${Math.floor(f/n*100)} %. Tipp noch einmal, dann geht es weiter.`:`${weg} von ${n} Teilen fehlen. Tipp noch einmal, dann lädt der Rest.`,'Karten weiter laden') } }

// Paket 5 und 6 fehlen nur neue Vorschaubilder und die Kacheln am Julier, zusammen rund 160 Teile. Fehlt mehr, hat das Handy aufgeräumt, dann fragt der Knopf
async function nachladen(){ if(!LS.get('karten',0)||![5,6].includes(LS.get('kartenV',1))||!navigator.onLine||laedt||!('caches' in window)) return; const da=new Set((await (await caches.open(KSP)).keys()).map(r=>r.url)); if(kacheln().filter(u=>!da.has(new URL(u,location.href).href)).length<=200) await speichern(); }

/* ---------- Detailblatt ---------- */
const gross1=()=>matchMedia('(min-width:1024px)').matches; // Desktop, gleiche Grenze wie in app.css
function karte(pts){
  const z0=(lat,lon,z)=>{const n=256*2**z,s=Math.sin(lat*Math.PI/180);return [(lon+180)/360*n,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n]};
  const B=gross1()?760:Math.min(innerWidth,620),H=270; let z=16,P; for(;;z--){P=pts.map(p=>z0(p[0],p[1],z));const x=P.map(p=>p[0]),y=P.map(p=>p[1]);if(Math.max(...x)-Math.min(...x)<B-50&&Math.max(...y)-Math.min(...y)<H-50||z<=10)break}
  const x=P.map(p=>p[0]),y=P.map(p=>p[1]),ox=(Math.max(...x)+Math.min(...x))/2-B/2,oy=(Math.max(...y)+Math.min(...y))/2-H/2;const kach=(e,x)=>{let t='';for(let i=Math.floor(ox/128);i*128<ox+B;i++)for(let j=Math.floor(oy/128);j*128<oy+H;j++)t+=`<img alt="" src="https://wmts.geo.admin.ch/1.0.0/${e}/default/current/3857/${z+1}/${i}/${j}.${x}" style="left:${i*128-ox}px;top:${j*128-oy}px">`;return t};
  K2={z0,z,ox,oy,kach}; const l=P.map(p=>`${(p[0]-ox).toFixed(1)},${(p[1]-oy).toFixed(1)}`).join(' '),[sx,sy]=l.split(' ')[0].split(',');
  return `<div class="karte" role="img" aria-label="Karte mit dem Verlauf des Wegs">${kach('ch.swisstopo.pixelkarte-farbe-winter','jpeg')}<div class="lage" id="lage"></div><svg><polyline points="${l}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><polyline points="${l}" fill="none" stroke="#c4165f" stroke-width="4" stroke-linejoin="round"/><circle cx="${sx}" cy="${sy}" r="7" fill="#fff" stroke="#142a2d" stroke-width="3"/><circle id="ich" r="8" cx="-50" fill="#1f6fd0" stroke="#fff" stroke-width="3"/></svg><small>© swisstopo, BAFU</small></div><div class="wahl" style="margin:0 0 4px"><button data-lage="hang" aria-pressed="false">Hänge über 30°</button><button data-lage="wild" aria-pressed="false">Wildruhezonen</button></div><button class="knopf" data-ort>Meinen Standort zeigen</button><p class="klein leise" id="ortmsg" role="status"></p>`;
}
let K2;
// Ohne 3D: flache Karte rund um den Standort, mit denselben Wegen
async function flachOrt(){ zeig({art:'flach'},'<h1>Wo bin ich</h1><p>Suche deinen Standort.</p>'); const [n,p]=await Promise.all([fetch('karte/netz-1.json').then(r=>r.json()).catch(()=>null),new Promise(f=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>f([p.coords.latitude,p.coords.longitude]),()=>f(null),{enableHighAccuracy:true,timeout:15000}):f(null))]), o=p||LS.get('ort',null)?.p||ORTE.inn.p, k=karte([[o[0]-.006,o[1]-.009],[o[0]+.006,o[1]+.009]]);
  if(oben()?.art!='flach') return; $('#blatt .in').innerHTML=`<h1>Wo bin ich</h1><p>${p?'Der blaue Punkt bist du.':'Kein Standort. Die Karte zeigt den letzten bekannten Ort oder Innerferrera.'}</p>${k}<p class="klein leise">Grün: Winterwanderweg. Violett: Schneeschuhe, gestrichelt ohne Signalisation. Braun gestrichelt: Sommerweg, Zustand unbekannt.</p>`; $('.karte [data-ort]')?.remove();
  const s=$('#blatt .karte svg'), xy=(a,b)=>{const q=K2.z0(a,b,K2.z);return [q[0]-K2.ox,q[1]-K2.oy]}; s.querySelectorAll('polyline,circle:not(#ich)').forEach(e=>e.remove()); let t=''; for(const f of n?.features||[]) for(const l of f.geometry.type=='LineString'?[f.geometry.coordinates]:f.geometry.coordinates) if(l.some(q=>Math.abs(q[1]-o[0])<.02&&Math.abs(q[0]-o[1])<.03)) t+=`<polyline points="${l.map(q=>xy(q[1],q[0]).map(v=>v.toFixed(1)).join()).join(' ')}" fill="none" stroke="${{s:'#6a4a2c',w:'#0a7a4b'}[f.properties.a]||'#7a2fb0'}" stroke-width="3"${'sr'.includes(f.properties.a)?' stroke-dasharray="7 4"':''}/>`; s.insertAdjacentHTML('afterbegin',t); if(p){const q=xy(...p);$('#ich').setAttribute('cx',q[0]);$('#ich').setAttribute('cy',q[1])} }
const EB={hang:'ch.swisstopo.hangneigung-ueber_30',wild:'ch.bafu.wrz-wildruhezonen_portal'};
function lagen(){ $('#lage').innerHTML=[...document.querySelectorAll('[data-lage][aria-pressed=true]')].map(b=>K2.kach(EB[b.dataset.lage],'png')).join(''); }
/* Höhenprofil mit Sonne zur gewählten Uhrzeit */
const inSonne=(q,t)=>{for(let i=2;i<q.length;i+=2)if(t>=q[i]&&t<=q[i+1])return 1;return 0};
function profilW(id){ const p=TOUR[id].p,h=p.map(q=>q[1]),lo=Math.min(...h),hi=Math.max(...h);
  return `<h2>Wo scheint die Sonne?</h2><svg class="prof" id="prof" data-id="${id}" viewBox="0 0 350 118" role="img" aria-label="Höhenprofil von ${lo} bis ${hi} Metern"></svg><label class="schieb"><span id="proft"></span><input type="range" id="profz" min="480" max="970" step="10" value="630" aria-label="Uhrzeit"></label><p class="klein leise">Gelb liegt um diese Zeit in der Sonne, falls keine Wolken da sind. Berechnet für Ende Dezember.</p>`; }
function profilMal(){ const s=$('#prof'); if(!s) return; const p=TOUR[s.dataset.id].p,t=+$('#profz').value,h=p.map(q=>q[1]),lo=Math.min(...h),hi=Math.max(...h),km=p.at(-1)[0],sp=Math.max(hi-lo,150),X=q=>4+q[0]/km*342,Y=q=>92-(q[1]-lo)/sp*66; let sn='',n=0;
  p.slice(1).forEach((q,i)=>{const v=p[i],on=inSonne(v,t)&&inSonne(q,t); if(on) n+=q[0]-v[0]; sn+=`<path d="M${X(v).toFixed(1)} ${Y(v).toFixed(1)}L${X(q).toFixed(1)} ${Y(q).toFixed(1)}" stroke="${on?'#f2b632':'var(--leise)'}" stroke-width="${on?6:3}" stroke-linecap="round"/>`});
  s.innerHTML=`<path d="M4 96 ${p.map(q=>`L${X(q).toFixed(1)} ${Y(q).toFixed(1)}`).join(' ')} L346 96Z" fill="var(--stein)" opacity=".55"/>${sn}<text x="4" y="13">${hi} m</text><text x="4" y="112">0 km, tiefster Punkt ${lo} m</text><text x="346" y="112" text-anchor="end">${km.toFixed(1).replace('.',',')} km</text>`;
  $('#proft').textContent=`Um ${uhr(t)} Uhr: ${R(n/km*100)} % des Wegs in der Sonne`; }
function gpx(id){ const a=weg(id),x=`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Bergruhe" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(a.name)}</name><trkseg>${TOUR[id].w.map(q=>`<trkpt lat="${q[0]}" lon="${q[1]}"/>`).join('')}</trkseg></trk></gpx>`,f=new File([x],id+'.gpx',{type:'application/gpx+xml'});
  const lad=()=>{const l=document.createElement('a');l.href=URL.createObjectURL(f);l.download=f.name;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),5e3)};
  if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches) navigator.share({files:[f],title:a.name}).catch(e=>e.name!='AbortError'&&lad()); else lad(); }
function lagenAn(a){ if(a.frei&&$('#lage')){$('[data-lage=hang]').setAttribute('aria-pressed','true');if(a.wild)$('[data-lage=wild]').setAttribute('aria-pressed','true');lagen()} }
function unterwegs(id){ const h=(HALTE[id]||[]).map(k=>ORTE[k]).filter(o=>o.f||o.b); return h.length?`<h2>Was du unterwegs siehst</h2><div class="reihe" tabindex="0" aria-label="Orte am Weg">${h.map(o=>`<figure><img src="${o.f?`karte/fotos/${o.f}.jpg`:esc(o.b)}" alt="${esc(o.f?FOTO[o.f].t:o.n)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><figcaption><b>${o.n}</b><br>${o.f?`${esc(FOTO[o.f].t)}. ${esc(FOTO[o.f].a)}, ${esc(FOTO[o.f].l)}`:esc(o.q)}</figcaption></figure>`).join('')}</div>`:''; }

/* ---------- Atmen und Klang ---------- */
let K={art:null},A=null;
function ctx(){return K.c??=new (window.AudioContext||window.webkitAudioContext)()}
function klang(k){
  K.stop?.();K.stop=null; if(!k||K.art==k){K.art=null;return} K.art=k; const c=ctx();c.resume(); const n=c.sampleRate*6,b=c.createBuffer(2,n,c.sampleRate);
  for(let ch=0;ch<2;ch++){const x=b.getChannelData(ch);let l=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;x[i]=k=='bach'?w*.35+l*2:l*3.2;if(k=='feuer'&&Math.random()<.00022){const g=.3+Math.random()*.6;for(let j=0;j<260&&i+j<n;j++)x[i+j]+=(Math.random()*2-1)*g*Math.exp(-j/45)}}
    const f=c.sampleRate/2|0;for(let i=0;i<f;i++){const t=i/f;x[i]=x[i]*t+x[n-f+i]*(1-t)}}
  const s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=(n-(c.sampleRate/2|0))/c.sampleRate;const g=c.createGain(),f=c.createBiquadFilter(),o=c.createOscillator(),og=c.createGain();
  f.type=k=='feuer'?'lowpass':'bandpass';f.frequency.value={bach:1100,wind:420,feuer:5200}[k];f.Q.value=k=='wind'?1.4:.5;o.frequency.value=k=='wind'?.07:.19;og.gain.value={bach:260,wind:230,feuer:0}[k];o.connect(og).connect(f.frequency);
  g.gain.setValueAtTime(0,c.currentTime);g.gain.linearRampToValueAtTime({bach:.5,wind:1.3,feuer:.6}[k],c.currentTime+2.5);s.connect(f).connect(g).connect(c.destination);s.start();o.start();
  K.stop=()=>{g.gain.cancelScheduledValues(c.currentTime);g.gain.setTargetAtTime(0,c.currentTime,.4);s.stop(c.currentTime+2);o.stop(c.currentTime+2)};
}
function glocke(){try{const c=ctx();[[396,1],[793,.45],[1190,.22],[1660,.1]].forEach(([f,v],i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,c.currentTime);g.gain.linearRampToValueAtTime(v*.22,c.currentTime+.01);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+6-i);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+6)})}catch{}}
