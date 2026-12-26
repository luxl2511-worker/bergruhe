// App-Dateien und schon gesehene Karten bleiben ohne Netz verfügbar. Live-Daten speichert die App selbst.
const V='bergruhe-10', K='bergruhe-karten-1', KERN=['./','index.html','manifest.webmanifest','icon.svg','icon-180.png','icon-512.png','karte/berg.js','karte/blick/ersatz.jpg',...['platta','dorf'].flatMap(b=>['f','n','s'].map(t=>`karte/blick/${b}-${t}.webp`)),...'steinbock gaemse adler geier amsel haeher dohle sperling'.split(' ').map(t=>`karte/fotos/t_${t}.jpg`)];
const KACHEL=['wmts.geo.admin.ch','tiles.mapterhorn.com'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(KERN)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bergruhe-')&&x!=V&&x!=K).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const lager=e=>caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok){const k=n.clone();e.waitUntil(caches.open(K).then(c=>c.put(e.request,k)).catch(()=>{}))}return n}));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!='GET') return;
  if(KACHEL.includes(u.hostname)||u.origin==location.origin&&/\/karte\/(schnee|weit|fotos)\//.test(u.pathname)) e.respondWith(lager(e));
  else if(u.origin==location.origin) e.respondWith(fetch(e.request).then(n=>{if(n.ok){const k=n.clone();e.waitUntil(caches.open(V).then(c=>c.put(e.request,k)))}return n}).catch(()=>caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||caches.match(e.request,{ignoreSearch:true})).then(r=>r||(e.request.mode=='navigate'?caches.match('index.html'):Response.error()))));
});
