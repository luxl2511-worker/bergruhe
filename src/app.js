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
async function hol(u,ms){for(let i=0;;i++){try{return await hol1(u,ms)}catch(e){if(i>1||!navigator.onLine)throw e;await new Promise(r=>setTimeout(r,1500*(i+1)))}}}
async function hol1(u,ms=15000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}}
async function wetter(){
  const k=Object.keys(PKT), z=i=>k.map(x=>PKT[x][i]).join(',');
  try{ const r=await hol(`https://api.open-meteo.com/v1/forecast?latitude=${z(0)}&longitude=${z(1)}&elevation=${z(2)}&hourly=temperature_2m,apparent_temperature,rain,snowfall,weather_code,cloud_cover,wind_gusts_10m,snow_depth,freezing_level_height,sunshine_duration&daily=sunrise,sunset&current=temperature_2m,weather_code&timezone=Europe%2FZurich&forecast_days=10&past_days=1`);
    W={stand:Date.now(),o:Object.fromEntries(k.map((x,i)=>[x,{h:r[i].hourly,d:r[i].daily,c:r[i].current}]))}; LS.set('wetter',W); fehler.w=0 }catch(e){fehler.w=1}
}
async function lawine(){
  try{ const r=await hol('https://aws.slf.ch/api/bulletin/caaml/de/json',25000), f=id=>r.bulletins.find(b=>b.regions.some(x=>x.regionID==id));
    const b=f('CH-5233'); if(!b) throw 0;
    const n={low:1,moderate:2,considerable:3,high:4,very_high:5}, stf=b=>Math.max(0,...(b?.dangerRatings||[]).map(x=>n[x.mainValue]||0)), st=stf(b);
    L={stand:Date.now(),reg:{av:st,sch:stf(f('CH-5222')),rh:stf(f('CH-5223')),dr:Math.max(stf(f('CH-5122')),stf(f('CH-5221'))),sb:stf(f('CH-6211'))},bis:b.validTime.endTime,stufe:st,probleme:(b.avalancheProblems||[]).map(p=>({t:p.problemType,h:p.elevation?.lowerBound,k:p.comment}))}; LS.set('lawine',L); fehler.l=0 }catch(e){fehler.l=1}
}
const stand=t=>{const m=Math.round((Date.now()-t)/6e4);return m<2?'gerade eben':m<90?`vor ${m} Minuten`:m<2880?`vor ${Math.round(m/60)} Stunden`:`vor ${Math.round(m/1440)} Tagen`};

/* ---------- Wetter je Tag und Ort ---------- */
function tagw(o,d,a=9,b=16){
  const h=W?.o?.[o]?.h; if(!h) return null; const i=h.time.map((t,i)=>[t,i]).filter(([t])=>t.startsWith(d)); if(i.length<20) return null;
  const g=i.filter(([t])=>+t.slice(11,13)>=a&&+t.slice(11,13)<=b).map(x=>x[1]), all=i.map(x=>x[1]), v=(k,ix)=>ix.map(j=>h[k][j]??0), sum=x=>x.reduce((p,q)=>p+q,0);
  return {tmin:Math.min(...v('temperature_2m',all)),tmax:Math.max(...v('temperature_2m',all)),feel:Math.min(...v('apparent_temperature',g)),gust:Math.max(...v('wind_gusts_10m',g)),
    snow:sum(v('snowfall',g)),snow24:sum(v('snowfall',all)),rain:sum(v('rain',g)),cloud:(sum(v('cloud_cover',g))/g.length+100-Math.min(100,sum(v('sunshine_duration',g.slice(1)))/36/(g.length-1)))/2,fl:sum(v('freezing_level_height',g))/g.length,depth:h.snow_depth[g[0]]};
}
const R=x=>Math.round(x), T=x=>`${R(x)}°`.replace('-0°','0°').replace('-','−');
const fenster=o=>GEL.sonne[o]?.[0];
function lage(w){ if(!w) return 'leer'; if(w.snow>=1) return 'schnee'; if(w.rain>=1) return 'regen'; return w.cloud<35?'klar':w.cloud<70?'wechsel':'grau'; }
const WORT={klar:'Klarer Himmel',wechsel:'Sonne und Wolken',grau:'Grau und still',schnee:'Es schneit',regen:'Regen im Tal',leer:'Ruhe im Tal'};

/* ---------- Lawinen je Tour ---------- */
const REG={av:'im Avers',sch:'im Schams',rh:'im Rheinwald',dr:'am Dreibündenstein',sb:'am San Bernardino'};
const lstufe=a=>L?.reg?.[a.reg||'av']??L?.stufe??0;
function ampel(a,d){
  if(a.art=='drin'||a.id=='eis') return ''; const s=lstufe(a),alt=!L||new Date(L.bis)<Date.now(),wo=REG[a.reg||'av'];
  let k,t; if(!s||alt){k='gelb';t=`<b>Kein aktuelles Lawinenbulletin</b><p>${a.frei?'Ohne Bulletin gehst du diese Route nicht.':'Lade es unter Live, bevor du gehst.'}</p>`}
  else if(a.frei) [k,t]=s>=3?['rot',`<b>Lawinenstufe ${s} ${wo}: nur mit Guide</b><p>Die Route ist nicht signalisiert. Nimm heute einen signalisierten Weg oder ruf die Bergsportschule an.</p>`]:['gelb',`<b>Lawinenstufe ${s} ${wo}: mit Erfahrung möglich</b><p>Die Route ist nicht signalisiert. Meide Hänge über 30 Grad und alles, was darunter liegt. Geh zu zweit, mit LVS, Schaufel und Sonde.</p>`];
  else [k,t]=s>=4?['rot',`<b>Lawinenstufe ${s} ${wo}: heute nicht</b><p>Auch signalisierte Wege können dann gesperrt oder gefährdet sein.</p>`]:['ok',`<b>Lawinenstufe ${s} ${wo}: signalisierter Weg</b><p>${s==3?'Bleib auf der Spur und frag vor dem Start, ob der Weg offen ist.':'Bleib auf der Spur.'}</p>`];
  const bis=L&&new Date(L.bis).toLocaleDateString('en-CA',{timeZone:'Europe/Zurich'});
  return `<div class="hinweis ${k}">${t}${L&&!alt&&d>bis?`<p class="leise">Das Bulletin gilt noch nicht für ${WTL[wtag(d)]}. Schau am Vorabend nach 17 Uhr wieder hier.</p>`:''}</div>`;
}

/* ---------- Vorschlag ---------- */
function punkte(a,d){
  const w=tagw(a.wx,d); let p={dreib:4.3,sanb:4.1,libi:4.4,avers:4.2,tanatzfrueh:4.1,rhein:3.7,panell:3.5,schams:3.4,bergalga:3.4,juf:3,tanatz:2.8,wald:2.6,bad:2.4,schlitten:2.1}[a.id]??1;
  if(a.lang&&frueh(d)==0&&PLAN[a.id+'So']) p-=.8; if(a.lang&&d=='2026-12-31') p-=.6;
  const ruhetag=[1,2].includes(wtag(d)); if(a.id=='schlitten'&&typ(d)=='wk') p-=1.2; if(a.id=='wald'&&ruhetag) p-=1; if(a.id=='bad'&&d=='2026-12-31') p-=.6;
  if(!w) return p; const s=1-w.cloud/100;
  if(a.art=='offen') p+=(a.lang?6:a.id=='bergalga'?5:4)*s-Math.max(0,w.gust-28)/(a.id=='bergalga'?4:5)-w.snow*.5-w.rain*.8-Math.max(0,-14-w.feel)*.25;
  if(a.art=='wald') p+=1.2*s+Math.min(w.snow,4)*.5-w.rain*.7-Math.max(0,w.gust-50)/6;
  if(a.art=='schnee') p+=1.5*s+Math.min(w.snow24,6)*.25-w.rain-Math.max(0,w.gust-45)/8;
  if(a.art=='drin') p+=3*(1-s)+Math.min(w.rain+w.snow,5)*.35+Math.max(0,w.gust-45)/15;
  if(lstufe(a)>=4&&a.art!='drin') p-=5;
  // Bergtouren nur bei gutem Wetter von selbst einplanen
  if(a.g=='gipfel') p-=Math.max(0,w.cloud-40)/12+Math.min(w.snow24,20)*.6;
  return p;
}
const nah=(d,n)=>TAGE[TAGE.indexOf(d)+n], weg=id=>WEGE.find(w=>w.id==id);
let vm={};
function verteile(){ const k=JSON.stringify([jetzt().tag,LS.get('pin',{}),LS.get('gemerkt',{}),W?.stand,L?.stand,auto(),LS.get('spaet',false)]); if(vm.k!=k) vm={k,r:verteile1()}; return vm.r; }
function verteile1(){
  const voll=TAGE.slice(1,6), pin={...LS.get('pin',{})}, j=jetzt().tag, H=WEGE.filter(w=>w.haupt), gemerkt=LS.get('gemerkt',{});
  voll.forEach(d=>{ if(d<=j&&gemerkt[d]&&!pin[d]) pin[d]=gemerkt[d] });
  const frei=voll.filter(d=>!pin[d]), da=new Set(Object.values(pin)), grp=new Set([...da].map(x=>weg(x)?.grp).filter(Boolean)); let best=-1e9,erg={};
  const P=Object.fromEntries(frei.map(d=>[d,Object.fromEntries(H.map(a=>[a.id,punkte(a,d)]))]));
  // je Tag nur die zehn besten durchspielen, sonst rechnet ein Handy zu lange
  const C=Object.fromEntries(frei.map(d=>[d,H.filter(a=>!da.has(a.id)&&!(a.grp&&grp.has(a.grp))).sort((a,b)=>P[d][b.id]-P[d][a.id]).slice(0,10)]));
  (function geh(i,ges,m){ if(i==frei.length){ if(ges>best){best=ges;erg={...m}} return }
    const d=frei[i],vor=m[nah(d,-1)]||pin[nah(d,-1)],nach=pin[nah(d,1)],mg=Object.values(m);
    for(const a of C[d]){ if(mg.includes(a.id)||a.grp&&mg.some(x=>weg(x).grp==a.grp)) continue;
      const v=weg(vor)?.lang, n=weg(nach)?.lang, hart=a.lang?(v?1:0)+(n?1:0)+(v&&(n||weg(m[nah(d,-2)]||pin[nah(d,-2)])?.lang)?4:0):0; m[d]=a.id; geh(i+1,ges+P[d][a.id]-hart,m); delete m[d]; } })(0,0,{});
  const r={...pin,...erg}; if(voll.includes(j)&&r[j]&&W&&!gemerkt[j]) LS.set('gemerkt',{...gemerkt,[j]:r[j]});
  return r;
}
function warum(a,d){ const w=tagw(a.wx,d); if(!w) return 'Ohne Wetterdaten ist das der ruhigste Standardplan.';
  const ort={juf:'auf 2000 m',tan:'oben',inn:'im Dorf',and:'in Andeer',mat:'am Libi-See',rhw:'im Rheinwald',drb:'am Dreibündenstein',sbe:'auf dem Pass'}[a.wx], t=[];
  t.push(w.cloud<35?`klarer Himmel ${ort}`:w.cloud<70?`${R(100-w.cloud)} % offener Himmel ${ort}`:`dichte Wolken ${ort}`);
  if(w.snow>=.5) t.push(`${R(w.snow)||1} cm Neuschnee tagsüber`); if(w.rain>=1) t.push(`${R(w.rain)} mm Regen`);
  t.push(w.gust<30?'wenig Wind':`Böen bis ${R(w.gust)} km/h`); if(a.art!='drin') t.push(`gefühlt bis ${T(w.feel)}`);
  const s=t.join(', '); return s[0].toUpperCase()+s.slice(1)+'.'; }
const FOLGE=['and','aus','inn','cro','cre','pue','jup','juf'];
function bus(v,n,ab,d){ const r=FOLGE.indexOf(n)>FOLGE.indexOf(v)?'up':'down'; return BUS[typ(d)][r].find(t=>!t.r&&t[v]&&t[n]&&t[v]>=ab); }
// Bus zu den Tagestouren, je Reisetag abgefragt. Mit Auto gilt auch an Feiertagen der frühe Ablauf.
const ziel=(k,ab,d)=>ZIELE[d][k].find(x=>x[0]>=ab), dz=d=>auto()&&typ(d)=='so'?'2026-12-28':d, frueh=d=>LS.get('spaet',false)||typ(dz(d))=='so'?0:1;
const schritte=(id,d)=>PLAN[!frueh(d)&&PLAN[id+'So']?id+'So':id=='wald'&&[1,2].includes(wtag(d))?'waldRuhetag':id]||[];
function start(id,d){ const s=schritte(id,d)[0]; if(!s) return; const x=dz(d); return s.bus?bus(s.bus[0],s.bus[1],s.bus[2],x)?.[s.bus[0]]:s.ziel?ziel(s.ziel[0],s.ziel[1],x)?.[0]:s[0]; }
function reserve(id,d){ if(auto()) return ''; const s=schritte(id,d).at(-1); let a,b;
  if(s?.ziel){ a=ziel(s.ziel[0],s.ziel[1],d); b=a&&ziel(s.ziel[0],uhr(zuMin(a[0])+1),d) } else if(s?.bus){ const [v,n,ab]=s.bus,x=bus(v,n,ab,d),y=x&&bus(v,n,uhr(zuMin(x[v])+1),d); a=x; b=y&&[y[v],y[n]] } else return '';
  return b?`Verpasst? Danach fährt noch ein Kurs um ${b[0]}, an ${b[1]}.`:'Das ist der letzte Kurs. Plane eine halbe Stunde Reserve ein.'; }
function ablauf(id,d){
  const D=dz(d); let an='06:00',erst=1; const n=jetzt(),heut=d==n.tag,li=(z,t,k='')=>`<li${heut&&z&&zuMin(z)<n.min?' class="rum"':''}><time>${z}</time><div class="${k}">${t}</div></li>`;
  return '<ol class="ablauf">'+schritte(id,d).map(s=>{
    if(s.bus||s.ziel){ let ab,ank,von,nach;
      if(s.bus){ [von,nach]=s.bus; const b=bus(von,nach,s.bus[2]>an?s.bus[2]:an,D); if(!b) return li('',`Kein Bus mehr von ${ORT[von]} nach ${ORT[nach]}. Schau im SBB-Fahrplan.`); ab=b[von]; ank=b[nach]; }
      else { const [o,h]=s.ziel[0].split('_'); [von,nach]=h=='hin'?['inn',o]:[o,'inn']; const v=ziel(s.ziel[0],s.ziel[1]>an?s.ziel[1]:an,D); if(!v) return li('',`Kein Bus mehr von ${ORT[von]} nach ${ORT[nach]}. Schau im SBB-Fahrplan.`); [ab,ank]=v; }
      let spaeter=''; if(erst&&heut&&!auto()&&zuMin(ab)<n.min&&n.min<zuMin(ab)+90){ const x=s.bus?bus(von,nach,uhr(n.min),d):null, y=s.ziel?ziel(s.ziel[0],uhr(n.min),d):null, q=x?x[von]:y?.[0]; spaeter=q&&zuMin(q)<840?`</div></li><li><time>${q}</time><div><b>Bus verpasst?</b> Das ist der nächste. Verschieb den Rest und achte auf den letzten Bus zurück.`:'</div></li><li><time></time><div>Heute wird es dafür zu spät. Such dir unter Raus etwas ohne Fahrt.'; } erst=0;
      an=ank; const dau=s.ziel?{mat:35,suf:20,hin:35,spl:25,sbe:40,fed:60,loh:35}[s.ziel[0].slice(0,3)]:zuMin(ank)-zuMin(ab), dazu=s.dazu&&!auto()?`<br><span class="leise">${s.dazu}</span>`:'';
      if(auto()) an=uhr(zuMin(ab)+dau);
      return auto()?li(ab,`Fahren nach <b>${ORT[nach]}</b>, rund ${dau} Minuten`,'bus'):li(ab,`Postauto nach <b>${ORT[nach]}</b>, an ${ank}${s.ziel?/^fed/.test(s.ziel[0])?', mehrmals umsteigen, das letzte grosse Stück mit der Seilbahn':', einmal umsteigen':''}${dazu}${spaeter}`,'bus'); }
    const z=s[0][0]=='+'?uhr(zuMin(an)+ +s[0].slice(1)):s[0]; if(z>an) an=z; return li(z,s[1]); }).join('')+'</ol>';
}

/* ---------- Talprofil ---------- */
function profil(d){
  const w={and:tagw('and',d),inn:tagw('inn',d),juf:tagw('juf',d)}; w.jup=w.juf; const nw=tagw('inn',d,...(jetzt().min<440?[0,7]:[18,23])), l=lage(w.inn&&(w.juf||w.inn)), n=jetzt(), nacht=d==n.tag&&(n.min<440||n.min>1025);
  const H=nacht?['#15273a','#39556a','#2b4257','#1f3348','#122331','#fff']:{klar:['#6fa6c9','#dcebf0','#9db9c9','#6f93a6','#23505a','#0f2a30'],wechsel:['#93b4c6','#e3eaea','#a3b8c2','#76929f','#28505a','#0f2a30'],schnee:['#a9bac2','#dfe6e8','#b4c2c8','#8a9fa8','#38565e','#142a2d'],regen:['#8d9fa8','#c8d1d3','#94a5ab','#6d8289','#2c4950','#10252a']}[l]||['#a4b7bd','#dde5e6','#a9bac0','#7c949c','#2f5057','#142a2d'];
  const X=i=>i/43*390, Y=a=>330-(a-800)/2650*215, pf=(a,z=0)=>'M0 330 '+a.map((v,i)=>`L${X(i).toFixed(1)} ${Y(v+z).toFixed(1)}`).join(' ')+' L390 330Z';
  const pt=o=>{const x=GEL.ort[o]*43,i=Math.min(42,x|0),f=x-i;return [X(x),Y(GEL.tal[i]*(1-f)+GEL.tal[i+1]*f)]};
  let sl=''; if(w.juf&&(w.juf.snow24>=.5||w.inn.rain>=.5)){ const g=Math.max(800,w.inn.fl-300), y=Y(g); sl=g<1000?`<text x="376" y="322" text-anchor="end" font-size="12.5">Schnee bis Andeer</text>`:g<2300?`<path d="M0 ${y}H390" stroke="#fff" stroke-dasharray="2 5"/><text x="10" y="${y-6}" font-size="12.5">Schnee ab ${R(g/100)*100} m</text>`:''; }
  const fl=l=='schnee'&&!nacht?Array.from({length:26},(_,i)=>`<circle class="flocke" cx="${(i*61)%400}" cy="0" r="${1.2+i%3*.6}" fill="#fff" style="animation-duration:${9+i%7*1.6}s;animation-delay:-${(i*2.7)%16}s"/>`).join(''):'';
  const st=nacht?Array.from({length:34},(_,i)=>`<circle cx="${(i*97)%390}" cy="${(i*53)%150}" r="${.6+i%3*.35}" fill="#fff" opacity=".8"/>`).join(''):'';
  const lab=(o,a)=>{const [x,y]=pt(o),q=w[o],xx=a=='start'?x+8:a=='end'?x-6:x; return `<circle cx="${Math.min(385,Math.max(5,x))}" cy="${y}" r="4.5" fill="#fff"/><text x="${xx}" y="${y+24}" text-anchor="${a}" font-size="14">${ORT[o]}</text><text x="${xx}" y="${y+46}" text-anchor="${a}" font-size="21" style="font-family:Grenze;font-weight:600">${q?`${T(q.tmin)} / ${T(q.tmax)}`:`${PKT[o=='jup'?'juf':o][2]} m`}</text>`};
  let b=''; if(d==n.tag) for(const r of ['up','down']) for(const t of BUS[typ(d)][r]){ if(t.r) continue; const k=FOLGE.filter(o=>t[o]&&GEL.ort[o]!=null).sort((p,q)=>t[p]<t[q]?-1:1);
    for(let i=0;i<k.length-1;i++){const p=zuMin(t[k[i]]),q=zuMin(t[k[i+1]]); if(n.min>=p&&n.min<q){const f=(n.min-p)/(q-p),P=pt(k[i]),N=pt(k[i+1]); b+=`<g transform="translate(${P[0]+(N[0]-P[0])*f},${P[1]+(N[1]-P[1])*f-8})"><title>Postauto laut Fahrplan</title><rect x="-9" y="-6" width="18" height="11" rx="2.5" fill="#ffcc00" stroke="#142a2d"/><path d="M-6-3H6" stroke="#142a2d" stroke-width="2.5"/></g>`}}}
  const a=vorschlag(d), f=fenster('inn'), satz=w.inn?({klar:`Im Dorf steht die Sonne von etwa ${uhr(f[0])} bis ${uhr(f[1])} Uhr über dem Grat.`,wechsel:`Mit Glück kommt die Sonne zwischen ${uhr(f[0])} und ${uhr(f[1])} Uhr ins Dorf.`,schnee:`Bis zum Abend fallen im Dorf rund ${R(w.inn.snow24)} cm.`,regen:'Oben im Avers kann es trotzdem schneien.',grau:'Gute Sicht nach innen.'}[l]):'Wetterdaten kommen, sobald du Netz hast.';
  const kt=H[5];
  return `<header class="kopf" style="--kt:${kt}"><svg class="tal" viewBox="0 0 390 372" role="img" aria-label="Höhenprofil des Tals von Andeer über Innerferrera bis Juppa mit den Temperaturen des Tages">
   <defs><linearGradient id="hi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${H[0]}"/><stop offset=".62" stop-color="${H[1]}"/></linearGradient></defs>
   <rect width="390" height="372" fill="url(#hi)"/>${st}<path d="${pf(GEL.ost)}" fill="${H[2]}"/><path d="${pf(GEL.west,-260)}" fill="${H[3]}"/>${fl}<path d="${pf(GEL.tal)}" fill="${H[4]}"/><rect y="329" width="390" height="43" fill="${H[4]}"/>${sl}${lab('and','start')}${lab('inn','middle')}${lab('jup','end')}${b}</svg>
   <div class="wort"><h1>${nacht&&n.min>240&&n.min<440?'Vor Sonnenaufgang':nacht?(nw?nw.snow>=.5?'Es schneit in der Nacht':nw.cloud<40?'Klare Nacht':'Stille Nacht im Tal':'Nacht im Tal'):WORT[l]}</h1><p>${nacht&&n.min>240&&n.min<440?(z=>z?`${weg(vorschlag(d))?.name||'Dein Tag'} beginnt um ${z}.`:'Der Tag hat noch Zeit.')(start(vorschlag(d),d)):nacht?(nw&&nw.cloud<40?'Geh kurz vor die Tür und schau nach oben.':'Für heute ist alles getan.'):satz}</p></div></header>`;
}
function abend(d){ const id=vorschlag(d);
  const e=weg(id)?.ess, r=TAGE.slice(1,4).includes(d);
  if(r&&e=='and'&&!auto()) return ['Abendessen schon in Andeer',`Die Beiz der Post kocht dort durchgehend von 11 bis 21 Uhr. ${d=='2026-12-30'?'Die Alpenrose schliesst heute um 18 Uhr.':'Die Alpenrose hat heute Ruhetag.'}`];
  if(r&&e=='spl') return ['Warm essen in Splügen',`${d=='2026-12-30'?'Die Alpenrose schliesst heute um 18 Uhr, kurz nach deiner Rückkehr.':'Die Alpenrose hat heute Ruhetag.'} Iss am Nachmittag in Splügen, bevor du fährst.`];
  if(d=='2026-12-30'&&(id=='bad'||id=='tanatz')) return ['Warm essen unterwegs','Die Alpenrose schliesst heute um 18 Uhr, kurz nach deiner Rückkehr. '+(id=='bad'?'Darum isst du schon in Andeer.':'Iss darum in Splügen, bevor du fährst.')];
  return ABEND[d]; }
const vorschlag=d=>d==TAGE[0]?'anreise':d==TAGE[6]?'abreise':verteile()[d];

/* ---------- Ansichten ---------- */
const tage=()=>`<div class="tage" role="group" aria-label="Reisetag">${TAGE.map(d=>`<button data-tag="${d}" aria-pressed="${d==S.tag}" aria-label="${lang(d)}"><span>${WT[wtag(d)]}</span><b>${+d.slice(8)}</b><span>${(x=>x?T(x.tmax):'')(tagw('inn',d))}</span></button>`).join('')}</div>`;
const tel=(k,t)=>`<a class="knopf" href="tel:${TEL[k]}">${t}</a>`;
const schild=(a,d,cls='')=>`<button class="schild ${cls}" data-weg="${a.id}"><b>${a.name}</b><span>${a.zeit}</span></button>`;
function mond(d){const t=(Date.parse(d+'T20:00Z')-Date.parse('2000-01-06T18:14Z'))/864e5/29.530588%1;return {p:R((1-Math.cos(2*Math.PI*t))*50),ab:t>.5}}
const schlaf=(id,d)=>PLAN[id+'So']&&typ(dz(d))=='wk'?`<div class="wahl"><button data-spaet="0" aria-pressed="${!LS.get('spaet',false)}">Früh los</button><button data-spaet="1" aria-pressed="${LS.get('spaet',false)}">Ausschlafen</button></div>`:'';
function wecker(d){ const m=nah(d,1); if(!m||m==TAGE[6]) return ''; const z=start(vorschlag(m),m); return z&&z<'08:00'?`<h3>Morgen früh raus</h3><p>${weg(vorschlag(m)).name}: ${auto()?'Abfahrt':'Bus'} um ${z}. Frag heute nach einem Frühstück zum Mitnehmen.</p>`:''; }
function heute(){
  const d=S.tag,id=vorschlag(d),a=weg(id),n=jetzt(),ab=abend(d),u=UEBUNG[ABENDUEBUNG[d]],sun=W?.o?.inn?.d,i=sun?sun.time.indexOf(d):-1;
  const off=LS.get('vorher',{}),rest=VORHER.filter(v=>!off[v[0]]).length, bis=Math.round((Date.parse(TAGE[0])-Date.parse(n.tag))/864e5);
  let o=profil(d)+tage()+'<div class="rand">';
  if(kommt()) o+=`<h2>Noch ${bis==1?'einmal':bis+' Mal'} schlafen</h2><p>${rest?`${rest} Dinge lohnen sich vor der Abreise. Am wichtigsten ist der Anruf wegen der Abendessen.`:'Alles erledigt. Du kannst loslassen.'}</p><button class="knopf voll" data-vorher>Was dir noch fehlt</button>`;
  if(L?.stufe>=4) o+=`<div class="hinweis"><b>Lawinenstufe ${L.stufe} im Avers</b><p>Bleib im Dorf oder in Andeer. Frag die Alpenrose, ob die Strasse offen ist.</p></div>`;
  if(a){ o+=`<h2>${lang(d)}</h2>${poster(a)}${schild(a)}${marken(a)}${mitSchuh(a)?`<p class="leise">${LEIHE[a.leih][0]}</p>`:''}<p>${a.kurz}</p><p class="leise">${warum(a,d)}</p>${a.achtung?`<p><b>${a.achtung}</b></p>`:''}${a.frei||lstufe(a)>=4?ampel(a,d):''}${ablauf(id,d)}${a.lang||a.frei?`<p class="leise">${reserve(id,d)}</p>`:''}${schlaf(id,d)}<div><button class="knopf" data-anders>Etwas anderes vorschlagen</button><button class="knopf" data-weg="${id}">Weg und Hinweise</button></div>`; }
  else o+=`<h2>${lang(d)}</h2><h3>${id=='anreise'?'Ankommen, sonst nichts':'Langsam wieder hinunter'}</h3>${ablauf(id,d)}${id=='anreise'&&!auto()?`<p class="leise">Von Chur fährst du über Thusis nach Innerferrera, zum Beispiel 12:08 ab, 13:15 an. Der letzte normale Kurs kommt um 19:33 Uhr an.</p>`:''}`;
  o+=`</div><section class="abend"><h3>${ab[0]}</h3><p>${ab[1]}</p>${d!=TAGE[6]?tel('alp','Alpenrose anrufen'):''}${wecker(d).replace('<h3>','<h3 style="margin-top:22px">')}<h3 style="margin-top:22px">${u[0]}</h3><p>${d==TAGE[1]||d==TAGE[3]?himmel(d):''}${u[2]}</p><button class="knopf" data-ueb="${ABENDUEBUNG[d]}">${u[1]} Minuten starten</button></section><div class="rand">`;
  o+=`<h2>Gerade in Juppa</h2>${cam(CAMS[2])}<p class="klein leise">${i>=0?`Sonnenaufgang ${sun.sunrise[i].slice(11)}, Untergang ${sun.sunset[i].slice(11)} Uhr. Hinter den Bergen wird es früher dunkel. `:''}${W?`Wetter von Open-Meteo, Stand ${stand(W.stand)}.`:'Noch kein Wetter geladen.'}${fehler.w?' Gerade keine Verbindung.':''}</p>`;
  return o+'</div>';
}
function himmel(d){const w=tagw('inn',d,20,23),m=mond(d);return w?(w.cloud<40?'Heute Nacht wird es klar. ':w.cloud<75?'Der Himmel reisst heute vielleicht auf. ':'Heute verdecken wohl Wolken die Sterne. Die Dunkelheit gibt es trotzdem. ')+`Der Mond ist zu ${m.p} % beleuchtet und geht erst spät auf. `:''}
const cam=c=>`<figure><img class="cam" loading="lazy" referrerpolicy="no-referrer" src="${c[1]}?t=${Date.now()/3e5|0}" alt="Webcam ${c[0]}" onerror="this.parentNode.innerHTML='<p class=leise>Kamera «${c[0]}» antwortet gerade nicht.</p>'"><figcaption>${c[0]}</figcaption></figure>`;
const GR={gipfel:'Gipfel und Pässe',tag:'Tagestouren',morgen:'Sonnenaufgang und Abendlicht',schnee:'Schneeschuhe und Eis',halb:'Halber Tag',drin:'Bei schlechtem Wetter'};
const FI={alle:['Alles'],gipfel:['Bergtouren'],tag:['Tagestouren'],morgen:['Sonnenaufgang'],schnee:['Mit Schneeschuhen'],ohne:['Ohne Schneeschuhe'],halb:['Halber Tag'],drin:['Schlechtes Wetter'],tuer:['Ohne Fahrt']};
const schuh='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.500C7 2 11 2 11 3.500V15l-2 6.500L7 15ZM13 3.500c0-1.500 4-1.500 4 0V15l-2 6.500L13 15ZM7 8h4M7 12h4M13 8h4M13 12h4"/></svg>';
const nurGuide=a=>a.frei&&lstufe(a)>=3&&new Date(L.bis)>Date.now();
const marken=(a,g)=>`<ul class="ger" aria-label="Ausrüstung">${a.ger.map(k=>`<li class="${GER[k][1]}">${k=='schuhe'?schuh:''}${k=='spikes'&&a.ger.length>1?'Spikes dazu':GER[k][0]}</li>`).join('')}${g&&nurGuide(a)?`<li class="warn">Bei Lawinenstufe ${lstufe(a)} nur mit Guide</li>`:''}</ul>`;
const mitSchuh=a=>a.ger.includes('schuhe'), leihTel=a=>{const k=LEIHE[a.leih][2];return tel(k,(VERLEIH.find(v=>v[1]==k)[0].split(',')[0])+' anrufen')};
const kurzN=a=>a.name.replace(/^Gipfel: /,'').split(', ')[0];
// Übersicht: welche Tour braucht was, mieten oder kaufen
function geraet(){ const l=f=>WEGE.filter(f).map(a=>`<button class="gz" data-weg="${a.id}"><b>${kurzN(a)}</b>${mitSchuh(a)?`<span>${a.ger.includes('lvs')?'Mit Lawinenset. ':''}Schneeschuhe: ${LEIHE[a.leih][1]}${a.zone?'. Erst die Wildruhezone klären':''}</span>`:''}</button>`).join(''), h=k=>a=>a.ger.includes(k), n=WEGE.filter(mitSchuh).length;
  zeig(`<h1>Was brauchst du wofür?</h1><p>Miete die Schneeschuhe und kauf Spikes. Spikes nützen dir fast jeden Tag, Schneeschuhe brauchst du nur für ${n} der ${WEGE.length} Ideen.</p>
  <h2>${schuh} Schneeschuhe nötig</h2><h3>Signalisierte Trails</h3>${l(a=>mitSchuh(a)&&!a.frei&&!h('lvs')(a))}<h3 style="margin-top:20px">Ohne Signalisation</h3><p class="leise">Schneeschuhe allein reichen hier nicht. Ab Lawinenstufe 3 gehst du nur mit Guide.</p>${l(a=>mitSchuh(a)&&(a.frei||h('lvs')(a)))}
  <h2>Spikes reichen</h2><p class="leise">Gespurte Winterwege. Ist es griffig, gehst du auch ohne.</p>${l(a=>h('spikes')(a)&&!mitSchuh(a))}
  <h2>Vorher fragen</h2><p class="leise">Sommerwege. Ob sie gespurt sind, weiss die Alpenrose. Liegt viel Neuschnee, brauchst du auch hier Schneeschuhe.</p>${l(h('frag'))}
  <h2>Schlitten, Eis und drinnen</h2><p class="leise">Schlitten mietest du vor Ort. Beim Eisklettern stellt die Schule das technische Material. Im Bad, in der Kirche und im Kino brauchst du nichts.</p>${l(a=>h('schlitten')(a)||h('eis')(a))}
  <h2>Mieten oder kaufen?</h2><table class="preis"><tr><th>Schneeschuhe</th><th>1 Tag</th><th>2 Tage</th><th>5 Tage</th></tr><tr><td>Splügen</td><td>21</td><td>40</td><td>77</td></tr><tr><td>Feldis</td><td>15</td><td>25</td><td>40</td></tr></table><p class="klein leise">In CHF, Preislisten 2026/27. Stöcke kosten in Feldis CHF 5 am Tag, in Splügen fragst du danach.</p>
  <p><b>Für ein bis drei Touren: mieten.</b> Willst du sie jeden Tag dabeihaben, nimm am Montag, 28.12., in Splügen ein Paar für fünf Tage. Frag gleich, ob du es am Neujahrstag zurückgeben kannst.</p>
  <p><b>Kaufen lohnt sich, wenn du sie nach der Reise weiter nutzt.</b> Einfache Modelle kosten bei Decathlon ungefähr CHF 80 bis 90. Sie passen für die signalisierten Trails. Für die Routen ohne Signalisation brauchst du ein Bergmodell mit Zacken aus Metall und Steighilfe, das kostet deutlich mehr.</p>
  <p>Die Grösse hängt vom Gewicht mit Rucksack ab, nicht von der Schuhgrösse. Als Faustregel: bis 70 kg Grösse 22, bis 100 kg Grösse 25, darüber Grösse 30.</p>
  <h3 style="margin-top:20px">Wo du kaufen kannst</h3><ul class="punkte"><li>Sonntag, 27.12.: Decathlon Chur und Banzer in Thusis haben zu. Splügen Sport hat bis 17 Uhr offen, Dettli-Sport bis 17 Uhr. Dettli-Sport verkauft Spikes. Frag am Telefon, ob es Schneeschuhe zu kaufen gibt.</li><li>Ab Montag: Decathlon Chur, Wiesentalstrasse 98, 9 bis 19 Uhr. Intersport Banzer in Thusis, 8.30 bis 12 und 13.30 bis 18.30 Uhr. Ruf bei Banzer vorher an, ob es Schneeschuhe gibt.</li></ul>${tel('splsport','Splügen Sport')}${tel('dettli','Dettli-Sport')}${tel('banzer','Banzer')}<a class="knopf" href="https://spluegensport.ch/winter/skimiete/" target="_blank" rel="noopener">Miete online reservieren</a>
  <p class="klein leise">Stand 26.12.2026.</p>`); }
const karteW=a=>`<article class="weg">${poster(a)}${schild(a,S.tag,a.art=='drin'?'ruhig':a.frei?'frei':'')}${marken(a,1)}<p>${a.kurz}</p><p class="marke">${[a.wo||ORT[a.ort],a.km&&a.km.toString().replace('.',',')+' km',a.hm&&a.hm+' m hinauf',a.nr&&'Weg '+a.nr,a.wt&&a.frei&&'SAC '+a.wt,a.frei&&'nicht signalisiert'].filter(Boolean).join(', ')}</p></article>`;
function licht(){
  const d=S.tag,so=typ(d)=='so'&&!auto();
  return `<p>Die Berge ringsum leuchten schon ab etwa 8 Uhr. Die Zeiten hier sagen, wann die Sonne dich selbst trifft.</p>${LICHT.map(l=>{const w=tagw(l.wx,d,l.von,l.von+2),c=w?.cloud;return `<article class="licht"><time>${l.zeit}</time><div><h3>${l.name}</h3><p>${so?l.so:auto()?l.wk.replace(/Bus 07:03, erste/,'Erste').replace(/^Bus 07:03\. /,'').replace(/Bus 07:20 ab Innerferrera, dann/,'Ab Pürt').replace(/ Bus 17:40 ab Mathon\./,''):l.wk}</p><p class="leise">${c==null?'Noch keine Prognose.':(c<35?'Die Chancen stehen gut':c<70?'Halb Wolken, halb Himmel':'Eher bedeckt')+`, ${R(c)} % Wolken, gefühlt ${T(w.feel)}`}</p>${l.weg?marken(weg(l.weg))+`<button class="knopf" data-weg="${l.weg}">Weg ansehen</button>`:''}</div></article>`}).join('')}<p class="klein leise">Berechnet aus zwei Höhenmodellen für Ende Dezember, auf etwa 5 bis 10 Minuten genau. Bäume und Häuser sind nicht dabei.</p>`;
}
// Welche Bergtour bei welcher Lawinenstufe in Frage kommt
function bergRat(){ const alt=!L||new Date(L.bis)<Date.now(), z=WEGE.filter(a=>a.g=='gipfel').map(a=>{const s=lstufe(a); return [a,!s||alt?0:s>=4?3:a.frei&&s>=3?2:a.zone?4:1]}), n=k=>z.filter(x=>x[1]==k).map(x=>x[0].name.replace('Gipfel: ','').replace('Zum ','').replace('Zu den ','').split(',')[0]).join(', ');
  return z.some(x=>x[1])?`<div class="hinweis ${n(1)?'ok':'gelb'}"><b>Bergtouren beim Lawinenstand von heute</b>${n(1)?`<p>Möglich: ${n(1)}. Bei signalisierten Trails muss der Weg offen gemeldet sein, bei allen anderen urteilst du selbst.</p>`:''}${n(4)?`<p>Erst die Wildruhezone klären: ${n(4)}.</p>`:''}${n(2)?`<p>Nur mit Guide: ${n(2)}.</p>`:''}${n(3)?`<p>Heute nicht: ${n(3)}.</p>`:''}<p class="leise">Das Bulletin kommt um 8 und um 17 Uhr neu. Wetter und Bahn prüfst du zusätzlich.</p></div>`:'<div class="hinweis gelb"><b>Kein aktuelles Lawinenbulletin</b><p>Lade es unter Live, bevor du eine Bergtour planst.</p></div>'; }
function raus(){
  const sort=f=>WEGE.filter(f).map(a=>[a,punkte(a,S.tag)-(a.frei&&lstufe(a)>=3?9:0)]).sort((x,y)=>y[1]-x[1]).map(x=>karteW(x[0])).join(''), g=k=>k=='morgen'?licht():(k=='gipfel'?bergRat():'')+sort(a=>a.g==k);
  const l=S.filter=='tuer'?sort(a=>a.ort=='inn'):S.filter=='schnee'?bergRat()+sort(mitSchuh):S.filter=='ohne'?sort(a=>!mitSchuh(a)&&a.art!='drin'):S.filter=='alle'?Object.entries(GR).map(([k,v])=>`<h2>${v}</h2>${g(k)}`).join(''):g(S.filter);
  return `<div class="seite"><h1>Raus in den Schnee</h1><p>Alles ohne Ski, Langlauf und Schlittschuhe. Oben steht, was am ${WTL[wtag(S.tag)]} am besten zum Wetter passt.</p></div>${kann3d()?`<button class="poster gross" data-berg="alle"><img src="karte/vorschau/alle.jpg" alt="Das Gebiet von oben mit allen Touren" onerror="this.remove()"><span>Alle Touren in 3D</span></button><div class="rand" style="padding-bottom:16px"><button class="knopf" data-speichern>${LS.get('karten',0)?LS.get('kartenV',1)<2?'Neue Karten laden':'Karten neu prüfen':'Karten aufs Handy laden'}</button><p class="klein leise" id="ladmsg" role="status">${LS.get('karten',0)&&LS.get('kartenV',1)<2?'Neue Bergtouren sind dazugekommen. Lade die Karten noch einmal, dann gehen auch sie ohne Netz.':LS.get('karten',0)?'Die 3D-Karten sind gespeichert und gehen ohne Netz.':'Rund 77 MB, am besten im WLAN. Danach gehen die 3D-Karten auch im Funkloch, nur die Sommerbilder nicht.'}</p></div>`:''}${tage()}<div class="rand"><button class="knopf" data-geraet style="margin-top:16px">Was brauchst du wofür?</button><div class="wahl">${Object.entries(FI).map(([k,v])=>`<button data-fi="${k}" aria-pressed="${k==S.filter}">${v[0]}</button>`).join('')}</div>
  ${l}
  <h2>Ausrüstung holen</h2>${VERLEIH.map(v=>`<div class="ess"><h3>${v[0]}</h3><p>${v[2]}</p>${tel(v[1],'Anrufen')}</div>`).join('')}
  <h2>Sind die Wege offen?</h2><p>Splügen meldet jeden Morgen ab 8 Uhr, welche Winterwege, Trails und Schlittelbahnen offen sind.</p><a class="knopf" href="https://www.spluegen.ch/bergbahnen/status/" target="_blank" rel="noopener">Bericht Splügen</a><a class="knopf" href="https://viamala.ch/informieren/aktuelles/wintersportberichte/avers.html" target="_blank" rel="noopener">Bericht Avers</a><a class="knopf" href="https://viamala.ch/informieren/aktuelles/wintersportberichte/schams.html" target="_blank" rel="noopener">Bericht Schams</a>
  <h2>Im Winter geschlossen</h2><ul class="punkte">${ZU.map(z=>`<li>${z}</li>`).join('')}</ul>
  <h2>Sicher unterwegs</h2><p>Sag im Haus, wohin du gehst und wann du zurück bist. Um 16:45 Uhr wird es dunkel.</p><a class="knopf voll" href="tel:1414">Rega 1414</a><a class="knopf" href="tel:112">Notruf 112</a><p class="klein leise">Rega ist die Luftrettung in der Schweiz. Ohne Schweizer Netz: +41 333 333 333.</p>${nachweis()}</div>`;
}
function offen(e,d){ if(e.extra?.[d]) return ['offen','ab 19 Uhr']; if(e.auf=='tag') return ['offen','offen']; if(e.auf=='?') return ['','erfragen']; const x=e.auf[wtag(d)]; if(!x) return ['zu','Ruhetag']; if(x=='?') return ['','erfragen']; const z=v=>String(v).replace('.5','.30'); return ['offen',`${z(x[0])} bis ${z(x[1])} Uhr`]; }
function essen(){
  const d=S.tag,ab=abend(d);
  return `<div class="seite"><h1>Gut essen</h1><p>Das letzte Postauto aus dem Avers fährt kurz nach 18 Uhr. Darum isst du oben mittags warm und unten abends.</p></div>${tage()}
  <section class="abend" style="margin:0"><h3>${ab[0]}</h3><p>${ab[1]}</p>${tel('alp','Alpenrose anrufen')}</section><div class="rand"><h2>Am ${WTL[wtag(d)]}</h2>${kann3d()?'<button class="knopf voll" data-berg="essen:" style="margin-bottom:18px">Alle auf der 3D-Karte</button>':''}
  ${ESSEN.map(e=>{const [c,t]=offen(e,d);return `<article class="ess">${esBild(e)}<header><h3>${e.name}</h3><span class="${c}">${t}</span></header><p class="leise">${e.ort}${e.zeit?', '+e.zeit:''}</p><p>${e.extra?.[d]||e.iss}</p><p class="leise">${e.gut} ${e.satz||''}</p>${e.tel?tel(e.tel,'Anrufen'):''}<a class="knopf" href="${e.url}" target="_blank" rel="noopener">Website</a><a class="knopf" href="${route(e.p)}" target="_blank" rel="noopener">Route</a>${kann3d()?`<button class="knopf" data-berg="essen:${e.id}">In 3D</button>`:''}</article>`}).join('')}
  <h2>Einkaufen am ${WTL[wtag(d)]}</h2>${LADEN.map(l=>{const z=d=='2027-01-01'?l.f:l.auf[wtag(d)];return `<article class="ess"><header><h3>${l.name}</h3><span class="${z?'offen':'zu'}">${z?z+' Uhr':'zu'}</span></header><p>${l.t}</p><a class="knopf" href="${route(l.p)}" target="_blank" rel="noopener">Route</a></article>`}).join('')}<p class="klein leise">Zeiten aus OpenStreetMap. An Silvester schliessen Läden oft früher.</p>
  <h2>Picknick für Ruhetage</h2><p>Brot aus der Mini-Bäckerei der Alpenrose, Bündner Bergkäse, Geiss-Salsiz aus Ausserferrera und eine Kanne Tee. Kauf am Sonntag vor 17 Uhr für Montag und Dienstag ein.</p>
  <p class="klein leise">Zeiten von Gasthäusern und Graubünden Ferien, Stand 25.12.2026. Über die Festtage kann etwas abweichen, ein Anruf schadet nie.</p></div>`;
}
const KL={bach:'Bergbach',wind:'Wind am Grat',feuer:'Ofenfeuer'};
function ruhe(){
  const d=S.tag,t=LS.get('buch',{});
  return `<div class="seite"><h1>Ruhe</h1><p>Der Nebel steigt beim Einatmen und sinkt beim Ausatmen. Handy hinlegen geht auch: Am Ende klingt ein Ton. Stell dafür den Stummschalter aus.</p>
  <div class="wahl" style="margin-bottom:0">${[3,5,10,20].map(m=>`<button data-atem="${m}">${m} Minuten atmen</button>`).join('')}</div>
  <h2>Klang</h2><div class="wahl" style="margin:0">${Object.entries(KL).map(([k,v])=>`<button data-klang="${k}" aria-pressed="${K.art==k}">${v}</button>`).join('')}</div>
  <h2>Übungen für draussen</h2>${Object.entries(UEBUNG).map(([k,u])=>`<button class="uebung" data-ueb="${k}"><b>${u[0]}</b><span class="leise">${u[1]} min</span><p>${u[3]}</p></button>`).join('')}
  <h2>Tagebuch</h2></div>${tage()}<div class="rand" style="padding-top:16px"><label for="buch"><h3>${FRAGE[d]}</h3></label><textarea id="buch" style="margin-top:10px" placeholder="Ein Satz reicht.">${esc(t[d]||'')}</textarea><p class="klein leise">Bleibt nur auf diesem Gerät.</p>${Object.values(t).some(Boolean)?'<button class="knopf" data-teilen>Alle Einträge teilen</button>':''}</div>`;
}
function ico(c,n){const k=c==0||c==1?'k':c==2?'t':c==3||c==45||c==48?'w':(c>=71&&c<=77)||c==85||c==86?'s':'r', wo='<path d="M8 20a5 5 0 0 1 1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8Z" fill="var(--stein)" stroke="var(--leise)"/>';
  const so=n?'<path d="M19 17A8 8 0 0 1 12 6a8 8 0 1 0 7 11Z" fill="none" stroke="var(--leise)" stroke-width="1.6"/>':'<circle cx="15" cy="14" r="6" fill="#f2b632"/>';
  return `<svg viewBox="0 0 30 30" aria-hidden="true">${k=='k'?so:k=='t'?(n?'':'<circle cx="19" cy="9" r="5" fill="#f2b632"/>')+wo:wo}${k=='s'?'<g fill="var(--tinte)"><circle cx="10" cy="25" r="1.5"/><circle cx="15" cy="27" r="1.5"/><circle cx="20" cy="25" r="1.5"/></g>':k=='r'?'<path d="M11 23l-1 4M16 23l-1 4M21 23l-1 4" stroke="#3b7ea6" stroke-width="1.8"/>':''}</svg>`}
const LW=['','gering','mässig','erheblich','gross','sehr gross'];
let taf={};
function live(){
  const d=S.tag,ws=['inn','juf','and'].map(o=>tagw(o,d)),h=W?.o?.[S.ww||'inn']?.h,z=(n,f)=>`<div>${n}</div>${ws.map(w=>`<div>${w?f(w):'–'}</div>`).join('')}`;
  let st=''; if(h){const n=jetzt(),ab=d==n.tag?n.min/60|0:7; h.time.forEach((t,i)=>{const s=+t.slice(11,13); if(t.startsWith(d)&&s>=ab) st+=`<div>${s} Uhr${ico(h.weather_code[i],s<8||s>16)}<b>${T(h.temperature_2m[i])}</b>${h.snowfall[i]>=.1?h.snowfall[i].toFixed(1).replace('.',',')+' cm':h.rain[i]>=.1?h.rain[i].toFixed(1).replace('.',',')+' mm':'&nbsp;'}<br><span class="leise">${R(h.wind_gusts_10m[i])}</span></div>`})}
  return `<div class="seite"><h1>Live im Tal</h1><p>${W?`Wetter Stand ${stand(W.stand)}.`:'Noch kein Wetter geladen.'}${fehler.w?' Gerade keine Verbindung, du siehst den letzten Stand.':''}</p><button class="knopf" data-neu>Neu laden</button></div>${tage()}<div class="rand">
  <h2>${lang(d)}</h2><div class="werte"><div class="h"></div><div class="h">Dorf<br><span class="klein leise">1475 m</span></div><div class="h">Juppa<br><span class="klein leise">2020 m</span></div><div class="h">Andeer<br><span class="klein leise">985 m</span></div>
  ${z('Tiefst',w=>T(w.tmin))}${z('Höchst',w=>T(w.tmax))}${z('Gefühlt',w=>T(w.feel))}${z('Neuschnee',w=>w.snow24<.5?'keiner':R(w.snow24)+' cm')}${z('Regen',w=>w.rain<.5?'keiner':R(w.rain)+' mm')}${z('Böen',w=>R(w.gust)+' km/h')}${z('Wolken',w=>R(w.cloud)+' %')}
  <div>Sonne über Grat</div>${['inn','jup','and'].map(o=>`<div>${uhr(fenster(o)[0])}<br>${uhr(fenster(o)[1])}</div>`).join('')}</div>
  <p class="klein leise">«Gefühlt», Böen und Wolken gelten für 9 bis 16 Uhr. Die Sonnenzeiten sind aus dem Geländemodell von swisstopo berechnet, rund 15 Minuten genau, ohne Bäume und Häuser.</p>
  <h2>Stunde für Stunde</h2><div class="wahl" style="margin-top:0">${[['inn','Dorf'],['juf','Juppa'],['and','Andeer'],['tan','Tanatzhöhi'],['mat','Libi-See'],['rhw','Splügen'],['drb','Dreibündenstein'],['sbe','San-Bernardino-Pass']].map(([k,v])=>`<button data-ww="${k}" aria-pressed="${k==(S.ww||'inn')}">${v}</button>`).join('')}</div><div class="stunden" tabindex="0" aria-label="Stundenwerte">${st||'Keine Daten'}</div><p class="klein leise">Unterste Zahl: Böen in km/h.</p>
  <h2>Lawinen im Avers</h2>${L?`${L.reg?`<p>Im Schams gilt Stufe ${L.reg.sch||'?'}, im Rheinwald Stufe ${L.reg.rh||'?'}.</p>`:''}<h3>Stufe ${L.stufe||'?'} von 5${L.stufe?', '+LW[L.stufe]:''}</h3><p class="leise">Gilt bis ${new Date(L.bis).toLocaleString('de-CH',{weekday:'long',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Zurich'})} Uhr${new Date(L.bis)<Date.now()?'. Abgelaufen, bitte neu laden':''}.</p><p>${L.stufe>=3?'Neben den gespurten Wegen hast du nichts verloren. Auch von flachem Gelände aus kannst du Lawinen am Hang auslösen.':'Signalisierte Winterwege sind der richtige Ort. Abseits davon brauchst du Wissen und Ausrüstung.'}</p>${L.probleme.filter(p=>p.k).slice(0,2).map(p=>`<details><summary>${({persistent_weak_layers:'Altschnee',wind_slab:'Triebschnee',new_snow:'Neuschnee',wet_snow:'Nassschnee',gliding_snow:'Gleitschnee'})[p.t]||'Einschätzung'}${p.h?` über ${esc(p.h)} m`:''}: was das SLF schreibt</summary><p>${esc(p.k.replace(/<[^>]*>/g,' '))}</p></details>`).join('')}`:'<p>Noch kein Bulletin geladen.</p>'}<a class="knopf" href="https://whiterisk.ch/de/conditions" target="_blank" rel="noopener">Ganzes Bulletin beim SLF</a>
  <h2>Nächste Postautos</h2><div class="wahl" style="margin-top:0">${['inn','jup','juf','and'].map(k=>`<button data-halt="${k}" aria-pressed="${k==S.halt}">${ORT[k]}</button>`).join('')}</div><div id="tafel">${taf[S.halt]||'<p class="leise">Lade Abfahrten.</p>'}</div>
  <p class="klein leise">Mit dem Via Mia Pass fährst du gratis. Nach etwa 20 Uhr kommt nur noch der Rufbus, den du vorher anmeldest.</p><a class="knopf" href="https://www.sbb.ch/de" target="_blank" rel="noopener">SBB-Fahrplan</a>
  <div class="wahl"><button data-auto="0" aria-pressed="${!auto()}">Ich nehme das Postauto</button><button data-auto="1" aria-pressed="${auto()}">Ich habe ein Auto</button></div>
  <h2>Sind die Wege gespurt?</h2><p>Viamala Tourismus meldet offene Winterwege, Schlittelbahn und Lifte. Der Bericht lässt sich nur dort ansehen.</p><a class="knopf voll" href="https://viamala.ch/informieren/aktuelles/wintersportberichte/avers.html" target="_blank" rel="noopener">Bericht Avers</a><a class="knopf" href="https://www.spluegen.ch/bergbahnen/status/" target="_blank" rel="noopener">Bericht Splügen</a>
  <h2>Webcams</h2>${CAMS.map(cam).join('')}<button class="knopf" data-vorher>Vorbereitung und Packliste</button></div>`;
}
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
const vorBild=a=>{ const o=!a.gpx&&(HALTE[a.id]||[]).map(k=>ORTE[k]).find(o=>o.f||o.b); return o?(o.f?`karte/fotos/${o.f}.jpg`:esc(o.b)):`karte/vorschau/${a.id}.jpg`; };
const poster=a=>hat3d(a.id)?`<button class="poster" ${kann3d()?`data-berg="tour:${a.id}"`:`data-weg="${a.id}"`} aria-label="${a.name}${kann3d()?' in 3D ansehen':''}"><img src="${vorBild(a)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='karte/vorschau/${a.id}.jpg'">${kann3d()?'<span>In 3D ansehen</span>':''}</button>`:'';
const route=p=>`https://www.google.com/maps/dir/?api=1&destination=${p[0]},${p[1]}`;
const esBild=e=>e.bild?`<img class="esb" src="${e.bild}" alt="${e.name}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:e.f?`<img class="esb" src="karte/fotos/${e.f}.jpg" alt="${esc(FOTO[e.f].t)}" loading="lazy" onerror="this.remove()">`:'';
const nachweis=()=>`<details><summary>Bilder und Karten: wer sie gemacht hat</summary><p class="klein">Schneebild vom 16.12.2026: enthält veränderte Copernicus-Sentinel-Daten 2026. Gelände: Mapterhorn, swisstopo. Karten: swisstopo, BAFU. Orte: © OpenStreetMap-Mitwirkende. Bilder der Gasthäuser kommen direkt von deren Websites. 3D-Karte: MapLibre.</p><ul class="punkte klein">${Object.values(FOTO).map(f=>`<li><a href="${esc(f.q)}" target="_blank" rel="noopener">${esc(f.t)}</a>: ${esc(f.a)}, ${f.lu?`<a href="${esc(f.lu)}" target="_blank" rel="noopener">${esc(f.l)}</a>`:esc(f.l)}, verkleinert</li>`).join('')}</ul></details>`;
async function berg(was){ if($('#berg').open&&!window.bergKarte) return; try{ (await import('./karte/berg.js')).oeffne(was) }catch(e){ console.warn(e); $('#berg').open&&$('#berg').close(); const id=was.split(':')[1]; if(was.startsWith('tour')&&weg(id)?.gpx){ if(!$('#blatt').open||S.blatt!=id) wegblatt(id); const p=$('#blatt .poster'); if(p){p.outerHTML='<p class="leise">Die 3D-Karte lädt gerade nicht. Hier ist die flache Karte.</p>'+karte(TOUR[weg(id).gpx]?.w||GPX[weg(id).gpx]);lagenAn(weg(id))} } else zeig('<h1>Kein Netz für die 3D-Karte</h1><p>Lade die Karten im WLAN einmal aufs Handy, der Knopf steht unter Raus. Dann gehen sie auch ohne Netz.</p>') } }
/* Kacheln rund um die Spuren in den Speicher legen, den auch sw.js liest */
const KSP='bergruhe-karten-1';
function kacheln(){ const u=new Set(['karte/berg.js','karte/maplibre-gl.mjs','karte/maplibre-gl-worker.mjs','karte/maplibre-gl.css']), xy=(a,o,z)=>{const n=2**z,r=a*Math.PI/180;return [Math.floor((o+180)/360*n),Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n)]};
  for(let z=10;z<=13;z++){const [a,b]=xy(46.84,9.16,z),[c,d]=xy(46.38,9.66,z);for(let i=a;i<=c;i++)for(let j=b;j<=d;j++)u.add(`karte/schnee/${z}/${i}/${j}.jpg`)}
  for(const z of [10,11]){const [a,b]=xy(46.90,9.05,z),[c,d]=xy(46.15,10,z);for(let i=a;i<=c;i++)for(let j=b;j<=d;j++)u.add(`karte/weit/${z}/${i}/${j}.jpg`)}
  Object.keys(FOTO).forEach(k=>u.add(`karte/fotos/${k}.jpg`)); WEGE.filter(a=>hat3d(a.id)).forEach(a=>u.add(`karte/vorschau/${a.id}.jpg`));
  const D='https://tiles.mapterhorn.com/',G='https://wmts.geo.admin.ch/1.0.0/'; for(let z=5;z<=12;z++){const [a,b]=xy(z<12?47.05:46.93,z<12?8.8:9.1,z),[c,d]=xy(z<12?46.05:46.32,z<12?10.2:9.74,z);for(let i=a;i<=c;i++)for(let j=b;j<=d;j++)u.add(`${D}${z}/${i}/${j}.webp`)}
  WEGE.filter(a=>a.gpx).forEach(a=>(TOUR[a.gpx]?.w||GPX[a.gpx]).forEach(([p,q])=>{ for(const e of a.id=='dreib'?[-.028,-.014,0,.014,.028,.042,.056]:[-.028,-.014,0,.014,.028]) for(const f of [-.04,-.02,0,.02,.04]) u.add(`${D}13/${xy(p+e,q+f,13).join('/')}.webp`);
    if(a.frei||a.wild) for(const z of [11,12,13,14]) for(const e of [-.03,-.015,0,.015,.03]) for(const f of [-.045,-.03,-.015,0,.015,.03,.045]){const k=xy(p+e,q+f,z).join('/'); // breit, damit neben der Route kein Hang harmlos aussieht
      if(a.frei)u.add(`${G}ch.swisstopo.hangneigung-ueber_30/default/current/3857/${z}/${k}.png`); if(a.wild)u.add(`${G}ch.bafu.wrz-wildruhezonen_portal/default/current/3857/${z}/${k}.png`)}
    for(const z of [13,14,15]) for(const [e,f] of [[0,0],[.004,0],[-.004,0],[0,.006],[0,-.006]]){const k=xy(p+e,q+f,z).join('/');u.add(`${G}ch.swisstopo.pixelkarte-farbe-winter/default/current/3857/${z}/${k}.jpeg`);} }));
  return [...u]; }
let laedt=0;
async function speichern(b){ if(laedt||!('caches' in window)) return; laedt=1; b.disabled=true; const m=$('#ladmsg'), sag=t=>{const x=$('#ladmsg');if(x)x.textContent=t}; navigator.storage?.persist?.(); const c=await caches.open(KSP), l=kacheln(), n=l.length; let f=0,weg=0,by=0;
  await Promise.all(Array.from({length:8},async()=>{ while(l.length){ const u=l.pop(); try{ if(/\/(berg\.js|maplibre[^/]*)$/.test(u)||!await c.match(u)){ const r=await fetch(u); if(r.ok){ const k=r.clone(); by+=(await r.arrayBuffer()).byteLength; await c.put(u,k) } else if(r.status!=404) weg++; } }catch{weg++} f++; if(f%15==0) sag(`${R(f/n*100)} % geladen, ${R(by/1e6)} MB`); } }));
  laedt=0; b.disabled=false; if(!weg){ LS.set('karten',Date.now()); LS.set('kartenV',2) } sag(weg?`${weg} von ${n} Teilen fehlen. Tipp noch einmal, dann lädt der Rest.`:'Fertig. Die 3D-Karten gehen jetzt auch ohne Netz.'); }

/* ---------- Detailblatt ---------- */
function karte(pts){
  const z0=(lat,lon,z)=>{const n=256*2**z,s=Math.sin(lat*Math.PI/180);return [(lon+180)/360*n,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n]};
  const B=Math.min(innerWidth,620),H=270; let z=16,P; for(;;z--){P=pts.map(p=>z0(p[0],p[1],z));const x=P.map(p=>p[0]),y=P.map(p=>p[1]);if(Math.max(...x)-Math.min(...x)<B-50&&Math.max(...y)-Math.min(...y)<H-50||z<=10)break}
  const x=P.map(p=>p[0]),y=P.map(p=>p[1]),ox=(Math.max(...x)+Math.min(...x))/2-B/2,oy=(Math.max(...y)+Math.min(...y))/2-H/2;const kach=(e,x)=>{let t='';for(let i=Math.floor(ox/128);i*128<ox+B;i++)for(let j=Math.floor(oy/128);j*128<oy+H;j++)t+=`<img alt="" src="https://wmts.geo.admin.ch/1.0.0/${e}/default/current/3857/${z+1}/${i}/${j}.${x}" style="left:${i*128-ox}px;top:${j*128-oy}px">`;return t};
  K2={z0,z,ox,oy,kach}; const l=P.map(p=>`${(p[0]-ox).toFixed(1)},${(p[1]-oy).toFixed(1)}`).join(' '),[sx,sy]=l.split(' ')[0].split(',');
  return `<div class="karte" role="img" aria-label="Karte mit dem Verlauf des Wegs">${kach('ch.swisstopo.pixelkarte-farbe-winter','jpeg')}<div class="lage" id="lage"></div><svg><polyline points="${l}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><polyline points="${l}" fill="none" stroke="#c4165f" stroke-width="4" stroke-linejoin="round"/><circle cx="${sx}" cy="${sy}" r="7" fill="#fff" stroke="#142a2d" stroke-width="3"/><circle id="ich" r="8" cx="-50" fill="#1f6fd0" stroke="#fff" stroke-width="3"/></svg><small>© swisstopo, BAFU</small></div><div class="wahl" style="margin:0 0 4px"><button data-lage="hang" aria-pressed="false">Hänge über 30°</button><button data-lage="wild" aria-pressed="false">Wildruhezonen</button></div><button class="knopf" data-ort>Meinen Standort zeigen</button><p class="klein leise" id="ortmsg" role="status"></p>`;
}
let K2;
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
function zeig(h){const b=$('#blatt');b.innerHTML=`<div class="in"><button class="zuk" data-zu aria-label="Schliessen">×</button>${h}</div>`;if(!b.open)b.showModal();b.scrollTop=0}
function wegblatt(id){
  const a=weg(id),d=S.tag,f=a.sonne&&fenster(a.sonne),w=tagw(a.wx,d);
  zeig(`<h1>${a.name}</h1><p class="leise">${[a.zeit,a.km&&a.km.toString().replace('.',',')+' km',a.hm&&a.hm+' m hinauf',a.nr&&'Weg '+a.nr].filter(Boolean).join(', ')}</p>${marken(a)}<p>${a.text}</p>${ampel(a,d)}${kann3d()&&hat3d(id)?poster(a):a.gpx?karte(TOUR[a.gpx]?.w||GPX[a.gpx]):''}${unterwegs(id)}${TOUR[id]?`<button class="knopf" data-gpx="${id}">Spur als GPX</button>`:''}
  <h2>Am ${WTL[wtag(d)]}</h2><p>${w?warum(a,d):'Noch keine Wetterdaten für diesen Tag.'}</p>${f?`<p>Über dem Grat steht die Sonne in ${ORT[a.sonne]} etwa von ${uhr(f[0])} bis ${uhr(f[1])} Uhr.</p>`:''}${PLAN[id]?ablauf(id,d)+`<p class="leise">${reserve(id,d)}</p>`+schlaf(id,d):''}${TOUR[id]?profilW(id):''}${mitSchuh(a)?`<h2>Schneeschuhe holen</h2><p>${LEIHE[a.leih][0]}</p>${leihTel(a)}<button class="knopf" data-geraet>Mieten oder kaufen?</button>`:''}${a.mit?`<h2>Mitnehmen</h2><ul class="punkte">${a.mit.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
  <h2>Gut zu wissen</h2><ul class="punkte">${a.wissen.map(x=>`<li>${x}</li>`).join('')}</ul>
  <button class="knopf voll" data-ueb="${a.ruhe}">Übung: ${UEBUNG[a.ruhe][0]}</button>${a.tel?tel(a.tel[1],a.tel[0]+' anrufen'):''}${a.link?`<a class="knopf" href="${a.link[1]}" target="_blank" rel="noopener">${a.link[0]}</a>`:''}${(a.haupt||PLAN[id])&&TAGE.indexOf(d)%6?`<button class="knopf" data-pin="${id}">Für ${WTL[wtag(d)]} einplanen</button>`:''}`);
  S.blatt=id; lagenAn(a); profilMal();
}
function lagenAn(a){ if(a.frei&&$('#lage')){$('[data-lage=hang]').setAttribute('aria-pressed','true');if(a.wild)$('[data-lage=wild]').setAttribute('aria-pressed','true');lagen()} }
function unterwegs(id){ const h=(HALTE[id]||[]).map(k=>ORTE[k]).filter(o=>o.f||o.b); return h.length?`<h2>Was du unterwegs siehst</h2><div class="reihe" tabindex="0" aria-label="Orte am Weg">${h.map(o=>`<figure><img src="${o.f?`karte/fotos/${o.f}.jpg`:esc(o.b)}" alt="${esc(o.f?FOTO[o.f].t:o.n)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><figcaption><b>${o.n}</b><br>${o.f?`${esc(FOTO[o.f].t)}. ${esc(FOTO[o.f].a)}, ${esc(FOTO[o.f].l)}`:esc(o.q)}</figcaption></figure>`).join('')}</div>`:''; }
function vorher(){const o=LS.get('vorher',{});zeig(`<h1>Was dir noch fehlt</h1><p class="leise">Oben steht das Dringendste. Danach darf das Handy in der Tasche bleiben.</p>${VORHER.map(v=>`<label class="check"><input type="checkbox" data-ck="${v[0]}" ${o[v[0]]?'checked':''}><span><b>${v[1]}</b><br><span class="leise">${v[2]}</span></span></label>${v[0]=='geraet'?'<button class="knopf" data-geraet>Was brauchst du wofür?</button>':''}${v[3]?tel(v[3],'Anrufen'):''}${v[4]?`<a class="knopf" href="${v[4][1]}" target="_blank" rel="noopener">${v[4][0]}</a>`:''}`).join('')}
  <h2>Das steckt im Via Mia Pass</h2><p>Ab der ersten Nacht fährst du Bus und Bahn in der Region gratis. Ab zwei Nächten kommt je einmal dazu:</p><ul class="punkte"><li>zwei Stunden Mineralbad Andeer</li><li>Gondel zur Tanatzhöhi und zurück</li><li>Museum Rheinwald in Splügen</li><li>ein Film im Kino Rätia in Thusis</li></ul>`)}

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
function atmen(min,u){
  $('#blatt').open&&$('#blatt').close(); const c=ctx();c.resume(); const X=i=>i/43*390,Y=(a,z)=>z-(a-900)/2600*300,pf=(a,z)=>'M0 844 '+a.map((v,i)=>`L${X(i).toFixed(1)} ${Y(v,z).toFixed(1)}`).join(' ')+' L390 844Z';
  $('#atem').innerHTML=`<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="nb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfeaec" stop-opacity="0"/><stop offset=".3" stop-color="#dfeaec" stop-opacity=".62"/><stop offset="1" stop-color="#dfeaec" stop-opacity=".9"/></linearGradient></defs><path d="${pf(GEL.ost,690)}" fill="#2f5560"/><path d="${pf(GEL.west,760)}" fill="#234650"/><g id="nebel" style="transform:translateY(330px)"><rect y="330" width="390" height="900" fill="url(#nb)"/></g><path d="${pf(GEL.tal,820)}" fill="#10262d"/></svg><div class="t" aria-live="off"><b id="aw">${u?u[0]:'Komm an'}</b><p id="at">${u?u[2]:'Schultern sinken lassen. Der Nebel gibt den Takt vor.'}</p></div><div class="u"><button class="knopf" data-ende>Beenden</button></div>`;
  $('#atem').showModal(); glocke(); const start=Date.now()+(u?14000:5000),ende=start+min*6e4; navigator.wakeLock?.request('screen').then(w=>A?A.w=w:w.release()).catch(()=>{});
  A={i:setInterval(()=>{const n=Date.now();if(n<start)return;if(n>=ende){glocke();const x=$('#aw');x.textContent='Fertig';$('#at').textContent='Bleib noch einen Moment, bevor du aufstehst.';$('[data-ende]').textContent='Schliessen';clearInterval(A.i);return}
    const t=(n-start)%1e4,ein=t<4000;if(A.p!==ein){A.p=ein;$('#aw').textContent=ein?'Ein':'Aus';if(!u)$('#at').textContent='';const g=$('#nebel');g.style.transitionDuration=ein?'4s':'6s';g.style.transform=`translateY(${ein?20:330}px)`}},100)};
}
function atemEnde(){if(!A)return;clearInterval(A.i);A.w?.release?.();A=null;$('#atem').open&&$('#atem').close()}

/* ---------- Steuerung ---------- */
const TAB={heute:['Heute','<path d="M2 20 9 8l4 6 3-4 6 10Z"/><circle cx="18" cy="5" r="2"/>',heute],raus:['Raus','<path d="M12 22V3M12 5h7l3 3-3 3h-7M12 13H6l-3 2.5L6 18h6"/>',raus],essen:['Essen','<path d="M3 12h18a9 9 0 0 1-18 0ZM8 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4"/>',essen],ruhe:['Ruhe','<path d="M3 8c3-3 6 3 9 0s6-1 9 0M3 14c3-3 6 3 9 0s6-1 9 0M7 20c2-2 4 1 6 0s3-1 4 0"/>',ruhe],live:['Live','<path d="M12 13v8M8 21h8M8.5 16.500a5 5 0 1 1 7 0M5.500 19a9 9 0 1 1 13 0"/><circle cx="12" cy="13" r="1"/>',live]};
function mal(oben){ if(!TAB[S.tab]) S.tab='heute'; const y=scrollY; $('#app').innerHTML=TAB[S.tab][2](); $('#tabs').innerHTML=Object.entries(TAB).map(([k,v])=>`<button data-tab="${k}" ${k==S.tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${v[1]}</svg>${v[0]}</button>`).join(''); scrollTo(0,oben?0:y); if(S.tab=='live') tafel(); }
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a'); if(e.target.id=='blatt') return e.target.close(); if(!b) return; const x=b.dataset;
  if(x.tab){S.tab=x.tab;history.replaceState(null,'','#'+x.tab);mal(1)} else if(x.tag){const t=$('#buch');t&&buch(t);S.tag=x.tag;mal()} else if(x.weg) wegblatt(x.weg); else if(x.berg) berg(x.berg); else if('speichern' in x) speichern(b); else if('zu' in x) $('#blatt').close(); else if(x.fi){S.filter=x.fi;mal()}
  else if('vorher' in x) vorher(); else if('geraet' in x) geraet(); else if(x.ueb) atmen(UEBUNG[x.ueb][1],UEBUNG[x.ueb]); else if(x.atem) atmen(+x.atem); else if('ende' in x) atemEnde();
  else if(x.klang){klang(x.klang);mal()} else if(x.halt){S.halt=x.halt;mal()} else if(x.ww){S.ww=x.ww;mal()} else if(x.auto){LS.set('auto',x.auto=='1');mal()}
  else if('neu' in x){b.textContent='Lade';Promise.all([wetter(),lawine()]).then(()=>mal())}
  else if(x.gpx) gpx(x.gpx); else if(x.lage){b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!='true');lagen()}
  else if(x.spaet){LS.set('spaet',x.spaet=='1');$('#blatt').open?wegblatt(S.blatt):mal()}
  else if(x.pin){setz(S.tag,x.pin);$('#blatt').close();S.tab='heute';mal(1)}
  else if('anders' in x){const H=WEGE.filter(w=>w.haupt).map(w=>[w.id,punkte(w,S.tag)]).sort((p,q)=>q[1]-p[1]).map(p=>p[0]),c=vorschlag(S.tag);setz(S.tag,H[(H.indexOf(c)+1)%H.length]);mal()}
  else if('teilen' in x){const t=LS.get('buch',{}),s=TAGE.filter(d=>t[d]).map(d=>`${lang(d)}\n${FRAGE[d]}\n${t[d]}`).join('\n\n');navigator.share?navigator.share({text:s}).catch(()=>{}):navigator.clipboard?.writeText(s).then(()=>b.textContent='Kopiert')}
  else if('ort' in x){const m=$('#ortmsg');m.textContent='Suche deinen Standort.';navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{const [X,Y]=K2.z0(p.coords.latitude,p.coords.longitude,K2.z),u=X-K2.ox,v=Y-K2.oy,r=$('.karte').getBoundingClientRect();if(u<0||v<0||u>r.width||v>r.height){m.textContent='Du bist ausserhalb dieses Kartenausschnitts.'}else{$('#ich').setAttribute('cx',u);$('#ich').setAttribute('cy',v);m.textContent=`Blau bist du, auf etwa ${R(p.coords.accuracy)} m genau.`}},()=>m.textContent='Kein Standort. Erlaube den Zugriff in den Einstellungen.',{enableHighAccuracy:true,timeout:15000}):m.textContent='Dieses Gerät gibt keinen Standort her.'}
});
function setz(d,id){const p=LS.get('pin',{});const v=verteile()[d];for(const k in p)if(p[k]==id&&k!=d)p[k]=v;p[d]=id;LS.set('pin',p)}
function buch(t){const b=LS.get('buch',{});b[S.tag]=t.value;LS.set('buch',b)}
document.addEventListener('input',e=>{if(e.target.id=='profz')profilMal();if(e.target.id=='buch')buch(e.target)});
document.addEventListener('change',e=>{const k=e.target.dataset?.ck;if(k){const o=LS.get('vorher',{});o[k]=e.target.checked;LS.set('vorher',o)}});
$('#blatt').addEventListener('close',()=>S.tab=='heute'&&mal()); $('#atem').addEventListener('close',atemEnde);
let tagAlt=jetzt().tag;
async function frisch(){ const t=jetzt().tag; if(t!=tagAlt){tagAlt=t;if(TAGE.includes(t))S.tag=t} if(!W||!W.o.drb||Date.now()-W.stand>18e5||fehler.w) await wetter(); ruhig(); if(!L||L.reg?.sb==null||Date.now()-L.stand>36e5||new Date(L.bis)<Date.now()){await lawine();ruhig()} }
const ruhig=()=>{if(document.activeElement?.id!='buch'&&!$('dialog[open]'))mal()};
document.addEventListener('visibilitychange',()=>!document.hidden&&frisch()); addEventListener('online',frisch); setInterval(()=>!document.hidden&&frisch(),6e5);
mal(1); frisch();
if('serviceWorker' in navigator&&location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(()=>{});
