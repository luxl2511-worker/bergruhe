// App-Dateien und schon gesehene Karten bleiben ohne Netz verfügbar. Live-Daten speichert die App selbst.
const V='bergruhe-33', K='bergruhe-karten-1', KERN=['./','index.html','manifest.webmanifest','icon.svg','icon-180.png','icon-512.png','karte/karte.js','karte/berg.js','karte/netz-1.json','karte/maplibre-gl.mjs','karte/maplibre-gl-worker.mjs','karte/maplibre-gl.css','karte/blick/ersatz.jpg',...['platta','dorf'].flatMap(b=>['f','n','s'].map(t=>`karte/blick/${b}-${t}.webp`)),...'steinbock gaemse adler geier amsel haeher dohle sperling'.split(' ').map(t=>`karte/fotos/t_${t}.jpg`)];
const KACHEL=['wmts.geo.admin.ch','tiles.mapterhorn.com'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(KERN)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bergruhe-')&&x!=V&&x!=K).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const lager=e=>caches.match(e.request,{ignoreSearch:new URL(e.request.url).origin==location.origin}).then(r=>r||fetch(e.request).then(n=>{if(n.ok){const k=n.clone();e.waitUntil(caches.open(K).then(c=>c.put(e.request,k)).catch(()=>{}))}return n}));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!='GET') return;
  if(KACHEL.includes(u.hostname)||u.origin==location.origin&&/\/karte\/((schnee|weit|fotos)\/|netz-|maplibre)/.test(u.pathname)) e.respondWith(lager(e));
  else if(u.origin==location.origin){ // Netz zuerst. Hängt es länger als 4 Sekunden, kommt der gespeicherte Stand, sonst wartet man im Funkloch vor einer weissen Seite
    const alt=()=>caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||caches.match(e.request,{ignoreSearch:true})).then(r=>r||(e.request.mode=='navigate'?caches.match('index.html'):undefined));
    const netz=fetch(e.request).then(n=>{if(n.ok){const k=n.clone();e.waitUntil(caches.open(V).then(c=>c.put(e.request,k)).catch(()=>{}))}return n});
    e.respondWith(Promise.race([netz.catch(()=>null),new Promise(f=>setTimeout(f,4000))]).then(n=>n||alt()).then(r=>r||netz).catch(()=>Response.error())); }
});
