// App-Dateien und schon gesehene Karten bleiben ohne Netz verfügbar. Live-Daten speichert die App selbst.
const V='bergruhe-1', KERN=['./','index.html','manifest.webmanifest','icon.svg','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(KERN)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bergruhe-')&&x!=V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!='GET') return;
  if(u.hostname=='wmts.geo.admin.ch') e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{const k=n.clone();caches.open(V).then(c=>c.put(e.request,k));return n})));
  else if(u.origin==location.origin) e.respondWith(fetch(e.request).then(n=>{if(n.ok){const k=n.clone();e.waitUntil(caches.open(V).then(c=>c.put(e.request,k)))}return n}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
